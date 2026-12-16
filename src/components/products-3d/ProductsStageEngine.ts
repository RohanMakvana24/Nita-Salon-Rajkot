import { detectSoftwareWebGL } from '../../lib/graphics';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BIG_SPHERE_SPEC,
  DEFAULT_PRODUCT_INDEX,
  FLOOR_BALLS_SPEC,
  STUDIO_PRODUCTS,
  StudioProductSpec,
} from './productCatalog';
import {
  computeFrameLayout,
  EASE_DESCENT_S,
  EASE_DESCENT_Y,
  EASE_PAN_BACK,
  FRAME_H,
  FRAME_W,
  FrameLayout,
  SpringState,
  stepCriticallyDampedSpring,
} from './easing';
import {
  createContactShadowTexture,
  createCurvedLabelMesh,
  createPlasterBumpTexture,
  createSalonVessel,
} from './sceneBuilders';

export type SceneMode = 'scene1' | 'entering2' | 'scene2' | 'panning1';

export interface HotspotFrameState {
  visible: boolean;
  x: number;
  y: number;
  productIndex: number;
}

export interface SnapshotCapture {
  canvas: HTMLCanvasElement;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface EngineCallbacks {
  onReady: () => void;
  /** Fired once, when the section has scrolled into view and the products start fading in */
  onReveal: () => void;
  onLayoutChange: (layout: FrameLayout) => void;
  onCurrentProductChange: (index: number) => void;
  onModeChange: (mode: SceneMode) => void;
  onHotspotFrame: (state: HotspotFrameState) => void;
  onEditWorldOffset: (offsetPx: number, layout: FrameLayout) => void;
  onScene2ProductClick: (index: number) => void;
  onCursorChange: (cursor: 'default' | 'pointer' | 'grab' | 'grabbing') => void;
}

interface ProductEntity {
  index: number;
  spec: StudioProductSpec;
  pivot: THREE.Group;
  visualGroup: THREE.Group;
  hitTarget: THREE.Mesh;
  contactShadow: THREE.Mesh;
  contactShadowMat: THREE.MeshBasicMaterial;
  fadeMaterials: THREE.Material[];
  restLocalPos: THREE.Vector3; // relative to cluster pivot
  worldRestPos: THREE.Vector3;
  radius: number;
  height: number;
  spring: SpringState;
  spinDir: number;
}

interface BallEntity {
  id: 'left' | 'right' | 'small';
  mesh: THREE.Mesh;
  inCluster: boolean;
  restPos: THREE.Vector3;
  radius: number;
}

const BASE_CAM_POS = new THREE.Vector3(0, 3.1, 42);
const BASE_CAM_TARGET = new THREE.Vector3(0, 2.15, 0);
const BASE_FOV = 13;
const MAX_COL_PX = 0.37 * FRAME_W - 30; // ~502.8px
const FLOOR_SHADOW_OPACITY = 0.24;

// Scroll-in reveal: products fade in and settle onto the floor, center first
const REVEAL_VISIBLE_RATIO = 0.35;
const REVEAL_DELAY = 0.15;
const REVEAL_STAGGER = 0.19;
const REVEAL_DURATION = 1.1;
const REVEAL_DROP = 0.55;

/** Lineup scroll (frame px) that puts a product in the middle of the view. */
function scrollForProduct(index: number): number {
  const [left, right] = STUDIO_PRODUCTS[index].box;
  return (left + right) * 0.5 - FRAME_W * 0.5;
}

// Pre-allocated math helpers (zero GC in render loop)
const _v3a = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _box3 = new THREE.Box3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function pixelsPerUnitAtZ(z: number): number {
  const dist = BASE_CAM_POS.distanceTo(_v3a.set(0, 1.5, z));
  return FRAME_H / (2 * dist * Math.tan(THREE.MathUtils.degToRad(BASE_FOV * 0.5)));
}

export class ProductsStageEngine {
  private container: HTMLElement;
  private glCanvas: HTMLCanvasElement;
  private ghostCanvas: HTMLCanvasElement;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private reducedMotion = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private calibCamera!: THREE.PerspectiveCamera;
  private pmremEnvMap: THREE.Texture | null = null;

  private world!: THREE.Group;
  private cluster!: THREE.Group;
  private clusterRestPos = new THREE.Vector3();
  private floorMesh!: THREE.Mesh;
  private contactShadowGroup!: THREE.Group;
  private bigSphereMesh!: THREE.Mesh;
  private bigSphereRestPos = new THREE.Vector3();

  private products: ProductEntity[] = [];
  private hitTargets: THREE.Mesh[] = [];
  private balls: BallEntity[] = [];
  private lineupZ = 0;
  private lineupPpu = 120;

  private layout: FrameLayout;
  private mode: SceneMode = 'scene1';
  private currentIndex = DEFAULT_PRODUCT_INDEX;
  private hoveredIndex = -1;
  private lastPointerX = 0;
  private lastPointerDx = 1;
  private pointerNormX = 0;
  private pointerNormY = 0;
  private pointerInside = false;
  private parX = 0;
  private parY = 0;

  // Transition state
  private transitionElapsed = 0;
  private queuedAction: 'to2' | 'to1' | null = null;
  private colT = 0;
  private colC = 0;
  private panStartColC = 0;
  private panStartTruckPx = 0;
  private panStartSphereExtraPx = 0;

  // Horizontal lineup scroll (scene 1)
  private scrollT = 0;
  private scrollC = 0;
  private dragStartIndex = DEFAULT_PRODUCT_INDEX;

  // Scroll-in reveal
  private assetsReady = false;
  private revealRequested = false;
  private revealElapsed = -1; // seconds of rendered time, so a slow frame cannot skip the fade
  private revealDone = false;

  // Frames are only rendered while something on stage is moving
  private needsRender = true;
  private hotspotIndex = -1;
  private hotspotX = 0;
  private hotspotY = 0;

  // Drag / pointer state
  private isDragging = false;
  private dragMoved = false;
  private dragPointerId = -1;
  private dragLastX = 0;
  private dragStartX = 0;
  private dragStartY = 0;

  // Wheel gesture lock
  private wheelGestureActive = false;
  private wheelGestureConsumedScene = false;
  private wheelQuietTimer: number | null = null;

  // Lifecycle & loop
  private disposed = false;
  private isVisibleInViewport = true;
  private rafId = 0;
  private timeoutId = 0;
  private lastTime = 0;
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private disposableTextures: THREE.Texture[] = [];
  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];

  constructor(
    container: HTMLElement,
    glCanvas: HTMLCanvasElement,
    ghostCanvas: HTMLCanvasElement,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.glCanvas = glCanvas;
    this.ghostCanvas = ghostCanvas;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rect = container.getBoundingClientRect();
    this.layout = computeFrameLayout(rect.width || window.innerWidth, rect.height || window.innerHeight);

    this.initThree();
    this.bindEvents();
    void this.buildSceneAssets();
  }

  private initThree(): void {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.glCanvas,
      antialias: !this.isSoftwareGl && !this.layout.isCompact,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio || 1, this.layout.isCompact ? 1.25 : 1.75));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = this.isSoftwareGl ? THREE.PCFSoftShadowMap : THREE.VSMShadowMap;

    this.scene = new THREE.Scene();

    // Software renderers can stall the whole page while baking a reflection map.
    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const room = new RoomEnvironment();
      this.pmremEnvMap = pmrem.fromScene(room, 0.04).texture;
      this.scene.environment = this.pmremEnvMap;
      this.scene.environmentIntensity = 0.3;
      room.dispose();
      pmrem.dispose();
    }

    // Cameras
    this.calibCamera = new THREE.PerspectiveCamera(BASE_FOV, FRAME_W / FRAME_H, 1, 200);
    this.calibCamera.position.copy(BASE_CAM_POS);
    this.calibCamera.lookAt(BASE_CAM_TARGET);
    this.calibCamera.updateMatrixWorld(true);
    this.calibCamera.updateProjectionMatrix();

    this.camera = new THREE.PerspectiveCamera(BASE_FOV, FRAME_W / FRAME_H, 1, 200);
    this.camera.position.copy(BASE_CAM_POS);
    this.camera.lookAt(BASE_CAM_TARGET);

    // 4-light studio rig matching specification
    const hemi = new THREE.HemisphereLight(0xfff0d6, 0x8a6f45, 0.55);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffeed2, 2.25);
    key.position.set(-15, 12, 5);
    key.castShadow = true;
    const shadowSize = this.layout.isCompact ? 512 : 1024;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -16;
    key.shadow.camera.right = 16;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -8;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 60;
    key.shadow.radius = this.isSoftwareGl ? 6 : 9;
    key.shadow.blurSamples = this.isSoftwareGl ? 10 : 16;
    key.shadow.bias = -0.0004;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffe9c4, 0.5);
    rim.position.set(10, 6, -6);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xf3e2c4, 0.32);
    fill.position.set(12, 3, 14);
    this.scene.add(fill);

    // Hierarchy
    this.world = new THREE.Group();
    this.cluster = new THREE.Group();
    this.contactShadowGroup = new THREE.Group();
    this.world.add(this.cluster);
    this.world.add(this.contactShadowGroup);
    this.scene.add(this.world);

    // Shadow-only floor plane (CSS stage provides the clean white studio backdrop & floor)
    const floorGeom = new THREE.PlaneGeometry(200, 120);
    floorGeom.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShadowMaterial({ color: 0x1e1d1a, opacity: 0 });
    this.floorMesh = new THREE.Mesh(floorGeom, floorMat);
    this.floorMesh.position.y = 0;
    this.floorMesh.receiveShadow = true;
    this.floorMesh.renderOrder = -2;
    this.world.add(this.floorMesh);
    this.disposableGeometries.push(floorGeom);
    this.disposableMaterials.push(floorMat);

    this.applyResize();
  }

  private framePxToFloor(fx: number, fy: number): THREE.Vector3 {
    _ndc.set((fx / FRAME_W) * 2 - 1, 1 - (fy / FRAME_H) * 2);
    _raycaster.setFromCamera(_ndc, this.calibCamera);
    const out = new THREE.Vector3();
    _raycaster.ray.intersectPlane(_floorPlane, out);
    return out;
  }

  private projectCalibY(worldPt: THREE.Vector3): number {
    _v3b.copy(worldPt).project(this.calibCamera);
    return (1 - _v3b.y) * 0.5 * FRAME_H;
  }

  private solveHeightForTopPx(cx: number, cz: number, targetTopPx: number): number {
    let lo = 0.2;
    let hi = 12;
    for (let i = 0; i < 28; i++) {
      const mid = 0.5 * (lo + hi);
      const py = this.projectCalibY(_v3a.set(cx, mid, cz));
      if (py > targetTopPx) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  private solveSpherePlacement(
    cxPx: number,
    cyPx: number,
    rPx: number,
    pushBackMultiplier = 0
  ): { pos: THREE.Vector3; radius: number } {
    const floorHit = this.framePxToFloor(cxPx, cyPx + rPx);
    let lo = 0.05;
    let hi = 6;
    const targetTopPx = cyPx - rPx;
    for (let i = 0; i < 28; i++) {
      const mid = 0.5 * (lo + hi);
      const z = floorHit.z - pushBackMultiplier * mid;
      const py = this.projectCalibY(_v3a.set(floorHit.x, mid * 2, z));
      if (py > targetTopPx) lo = mid;
      else hi = mid;
    }
    const radius = 0.5 * (lo + hi);
    return {
      pos: new THREE.Vector3(floorHit.x, radius, floorHit.z - pushBackMultiplier * radius),
      radius,
    };
  }

  private async waitFonts(): Promise<void> {
    if (typeof document === 'undefined' || !document.fonts) return;
    try {
      await Promise.race([
        Promise.all([
          document.fonts.load('400 24px "Lora"'),
          document.fonts.load('500 24px "Lora"'),
          document.fonts.load('500 18px "Plus Jakarta Sans"'),
          document.fonts.load('600 18px "Plus Jakarta Sans"'),
        ]),
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ]);
    } catch {
      // Proceed cleanly with available fonts
    }
  }

  private async buildSceneAssets(): Promise<void> {
    await this.waitFonts();

    if (this.disposed) return;

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const plasterBump = createPlasterBumpTexture();
    const contactShadowTex = createContactShadowTexture();
    this.disposableTextures.push(plasterBump, contactShadowTex);

    // 1. Calibrate every product
    const calibrated = STUDIO_PRODUCTS.map((spec) => {
      const [left, right, top, bottom] = spec.box;
      const hit = this.framePxToFloor((left + right) * 0.5, bottom);
      const ppu = pixelsPerUnitAtZ(hit.z);
      const radius = ((right - left) * 0.5) / ppu;
      const cx = hit.x;
      const cz = hit.z - 0.55 * radius;
      const height = this.solveHeightForTopPx(cx, cz, top);
      return { spec, cx, cz, radius, height };
    });

    // Compute cluster pivot at products' average base with y = 1.2
    const avgX = calibrated.reduce((sum, item) => sum + item.cx, 0) / calibrated.length;
    const avgZ = calibrated.reduce((sum, item) => sum + item.cz, 0) / calibrated.length;
    this.lineupZ = avgZ;
    this.lineupPpu = pixelsPerUnitAtZ(avgZ);
    this.clusterRestPos.set(avgX, 1.2, avgZ);
    this.cluster.position.copy(this.clusterRestPos);

    // 2. Build each product entity
    for (const [index, item] of calibrated.entries()) {
      // Yield between vessels so label generation cannot monopolize a scroll frame.
      await new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()));
      if (this.disposed) return;
      const { spec, cx, cz, radius, height } = item;
      const vessel = createSalonVessel(spec.key, radius, height);
      vessel.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        this.disposableGeometries.push(object.geometry);
        this.disposableMaterials.push(object.material);
      });

      // Build curved matte gold label fitted by raycast onto vessel front surface
      const labelBottomY = height * spec.labelBottomFrac;
      const labelHeight = height * spec.labelHeightFrac;
      const labelMesh = createCurvedLabelMesh(
        vessel,
        radius,
        labelBottomY,
        labelHeight,
        spec.labelLine1,
        spec.labelLine2,
        maxAnisotropy,
        this.layout.isCompact || this.isSoftwareGl ? 256 : 512
      );

      this.disposableGeometries.push(labelMesh.geometry);
      this.disposableMaterials.push(labelMesh.material);
      if (labelMesh.material.map) this.disposableTextures.push(labelMesh.material.map);

      const visualGroup = new THREE.Group();
      visualGroup.add(vessel);
      visualGroup.add(labelMesh);

      // Simplified invisible cylinder hit-proxy for fast, crisp raycasting
      const hitGeom = new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, height * 1.03, 18);
      hitGeom.translate(0, height * 0.515, 0);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitTarget = new THREE.Mesh(hitGeom, hitMat);
      hitTarget.userData.productIndex = index;
      visualGroup.add(hitTarget);
      this.hitTargets.push(hitTarget);
      this.disposableGeometries.push(hitGeom);
      this.disposableMaterials.push(hitMat);

      // Transparent from the start so the fade-in never triggers a shader recompile
      const fadeMaterials: THREE.Material[] = [];
      [vessel, labelMesh].forEach((root) =>
        root.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const material = object.material as THREE.Material;
          material.transparent = true;
          material.opacity = 0;
          object.renderOrder = root === labelMesh ? 2 : 1;
          fadeMaterials.push(material);
        })
      );

      const pivot = new THREE.Group();
      pivot.add(visualGroup);
      const restLocalPos = new THREE.Vector3(
        cx - this.clusterRestPos.x,
        0 - this.clusterRestPos.y,
        cz - this.clusterRestPos.z
      );
      pivot.position.copy(restLocalPos);
      this.cluster.add(pivot);

      // Contact shadow plane on floor y = 0.004
      const shadowGeom = new THREE.PlaneGeometry(3.5 * radius, 2.6 * radius);
      shadowGeom.rotateX(-Math.PI / 2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
      shadowMesh.position.set(cx, 0.004, cz);
      shadowMesh.renderOrder = -1;
      this.contactShadowGroup.add(shadowMesh);
      this.disposableGeometries.push(shadowGeom);
      this.disposableMaterials.push(shadowMat);

      this.products.push({
        index,
        spec,
        pivot,
        visualGroup,
        hitTarget,
        contactShadow: shadowMesh,
        contactShadowMat: shadowMat,
        fadeMaterials,
        restLocalPos,
        worldRestPos: new THREE.Vector3(cx, 0, cz),
        radius,
        height,
        spring: { value: 0, velocity: 0 },
        spinDir: 1,
      });
    }

    // 3. Big matte plaster sphere behind the center product
    const bigSolved = this.solveSpherePlacement(
      BIG_SPHERE_SPEC.cx,
      BIG_SPHERE_SPEC.cy,
      BIG_SPHERE_SPEC.rPx,
      1.35
    );
    const bigSphereGeom = new THREE.SphereGeometry(bigSolved.radius, 64, 48);
    const bigSphereMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xdad5cc),
      roughness: 0.94,
      metalness: 0.0,
      sheen: 0.3,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color(0xf6f4ef),
      bumpMap: plasterBump,
      bumpScale: 0.018,
      envMapIntensity: 0.25,
    });
    this.bigSphereMesh = new THREE.Mesh(bigSphereGeom, bigSphereMat);
    // Sit neatly behind the products without intersecting them
    bigSolved.pos.z = Math.min(bigSolved.pos.z, this.lineupZ - bigSolved.radius - 0.65);
    this.bigSphereRestPos.copy(bigSolved.pos);
    this.bigSphereMesh.position.copy(this.bigSphereRestPos);
    this.bigSphereMesh.castShadow = true;
    this.bigSphereMesh.receiveShadow = true;
    this.world.add(this.bigSphereMesh);
    this.disposableGeometries.push(bigSphereGeom);
    this.disposableMaterials.push(bigSphereMat);

    // 4. Three matte plaster floor balls
    FLOOR_BALLS_SPEC.forEach((ballSpec) => {
      const solved = this.solveSpherePlacement(ballSpec.cx, ballSpec.cy, ballSpec.rPx, 0.35);
      const geom = new THREE.SphereGeometry(solved.radius, 40, 32);
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xdcd7ce),
        roughness: 0.62,
        clearcoat: 0.18,
        clearcoatRoughness: 0.55,
        bumpMap: plasterBump,
        bumpScale: 0.009,
        envMapIntensity: 0.35,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (ballSpec.inCluster) {
        const localPos = solved.pos.clone().sub(this.clusterRestPos);
        mesh.position.copy(localPos);
        this.cluster.add(mesh);
        this.balls.push({
          id: ballSpec.id,
          mesh,
          inCluster: true,
          restPos: localPos,
          radius: solved.radius,
        });
      } else {
        mesh.position.copy(solved.pos);
        this.world.add(mesh);
        this.balls.push({
          id: ballSpec.id,
          mesh,
          inCluster: false,
          restPos: solved.pos.clone(),
          radius: solved.radius,
        });
      }
      this.disposableGeometries.push(geom);
      this.disposableMaterials.push(mat);
    });

    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;

    // Draw once while still hidden so shaders and textures are ready before the fade-in
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);

    this.assetsReady = true;
    this.callbacks.onReady();
    this.tryStartReveal();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private getTruckWorldDist(): number {
    return (0.37 * FRAME_W + this.layout.sideBandFramePx) / this.lineupPpu;
  }

  private getSphereExtraWorldDist(): number {
    return (0.46 * FRAME_W + this.layout.sideBandFramePx) / this.lineupPpu;
  }

  /** Starts the one-time product fade-in once assets are built and the section is on screen. */
  private tryStartReveal(): void {
    if (!this.assetsReady || !this.revealRequested || this.revealElapsed >= 0) return;
    this.revealElapsed = 0;
    this.needsRender = true;
    this.callbacks.onReveal();
  }

  /** Eased 0..1 fade-in progress of one product. */
  private getReveal(index: number): number {
    if (this.revealDone) return 1;
    if (this.revealElapsed < 0) return 0;
    if (this.reducedMotion) return 1;
    const delay = REVEAL_DELAY + Math.abs(index - DEFAULT_PRODUCT_INDEX) * REVEAL_STAGGER;
    const t = THREE.MathUtils.clamp((this.revealElapsed - delay) / REVEAL_DURATION, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  /** The whole lineup fits on wide layouts; compact layouts swipe from product to product. */
  private canScroll(): boolean {
    return this.layout.isCompact;
  }

  private clampScroll(px: number): number {
    return THREE.MathUtils.clamp(px, scrollForProduct(0), scrollForProduct(STUDIO_PRODUCTS.length - 1));
  }

  private nearestProductToScroll(): number {
    let nearest = 0;
    for (let i = 1; i < STUDIO_PRODUCTS.length; i++) {
      if (
        Math.abs(scrollForProduct(i) - this.scrollT) <
        Math.abs(scrollForProduct(nearest) - this.scrollT)
      ) {
        nearest = i;
      }
    }
    return nearest;
  }

  private setScroll(px: number): void {
    this.scrollT = this.clampScroll(px);
    this.setCurrent(this.nearestProductToScroll());
  }

  private snapToProduct(index: number): void {
    const next = THREE.MathUtils.clamp(index, 0, STUDIO_PRODUCTS.length - 1);
    if (this.canScroll()) this.scrollT = scrollForProduct(next);
    this.setCurrent(next);
  }

  private setCurrent(index: number): void {
    if (index === this.currentIndex) return;
    this.currentIndex = index;
    this.callbacks.onCurrentProductChange(index);
  }

  private applyResize = (): void => {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const vw = Math.max(1, Math.round(rect.width || window.innerWidth));
    const vh = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.layout = computeFrameLayout(vw, vh);
    this.scrollT = this.canScroll() ? scrollForProduct(this.currentIndex) : 0;
    this.scrollC = this.scrollT;
    this.hotspotIndex = -1;

    this.renderer.setSize(vw, vh, false);
    this.camera.aspect = FRAME_W / FRAME_H;
    this.camera.setViewOffset(
      this.layout.frameW,
      this.layout.frameH,
      -this.layout.frameX,
      -this.layout.frameY,
      vw,
      vh
    );
    this.camera.updateProjectionMatrix();

    // Sync ghost canvas backing store
    const dpr = this.renderer.getPixelRatio();
    this.ghostCanvas.width = Math.round(vw * dpr);
    this.ghostCanvas.height = Math.round(vh * dpr);

    this.callbacks.onLayoutChange(this.layout);

    // Resizing clears the canvas, so redraw on the next frame
    this.needsRender = true;
  };

  private bindEvents(): void {
    this.resizeObserver = new ResizeObserver(() => this.applyResize());
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisibleInViewport = entry ? entry.isIntersecting : true;
        this.needsRender = true;
        if (entry && entry.intersectionRatio >= REVEAL_VISIBLE_RATIO) {
          this.revealRequested = true;
          this.tryStartReveal();
        }
        if (this.assetsReady && this.isVisibleInViewport && !this.disposed && !this.rafId && !this.timeoutId) {
          this.lastTime = performance.now();
          this.scheduleNextFrame();
        }
      },
      { threshold: [0.02, REVEAL_VISIBLE_RATIO] }
    );
    this.intersectionObserver.observe(this.container);

    this.glCanvas.addEventListener('pointermove', this.onPointerMove);
    this.glCanvas.addEventListener('pointerleave', this.onPointerLeave);
    this.glCanvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.glCanvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
  }

  private raycastProductAtClient(clientX: number, clientY: number): number {
    const rect = this.glCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return -1;
    _ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1)
    );
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObjects(this.hitTargets, false);
    if (hits.length === 0) return -1;
    const idx = hits[0].object.userData.productIndex;
    return typeof idx === 'number' ? idx : -1;
  }

  private updateHoverAtClient(clientX: number, clientY: number): void {
    if (this.mode === 'panning1' || this.isDragging) {
      this.hoveredIndex = -1;
      return;
    }

    const dx = clientX - this.lastPointerX;
    if (Math.abs(dx) > 0.5) {
      this.lastPointerDx = dx > 0 ? 1 : -1;
    }
    this.lastPointerX = clientX;

    const hitIndex = this.raycastProductAtClient(clientX, clientY);
    if (hitIndex !== this.hoveredIndex) {
      this.hoveredIndex = hitIndex;
      if (hitIndex >= 0) {
        const entity = this.products[hitIndex];
        if (entity) {
          entity.spinDir = this.lastPointerDx;
        }
        if (this.mode === 'scene1' && hitIndex !== this.currentIndex) {
          this.currentIndex = hitIndex;
          this.callbacks.onCurrentProductChange(hitIndex);
        }
      }
    }

    if (hitIndex >= 0) {
      this.callbacks.onCursorChange('pointer');
    } else if (this.mode === 'scene2' || this.mode === 'entering2') {
      this.callbacks.onCursorChange('grab');
    } else {
      this.callbacks.onCursorChange('default');
    }
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.glCanvas.getBoundingClientRect();
    this.pointerInside = true;
    this.pointerNormX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    this.pointerNormY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

    if (this.isDragging && e.pointerId === this.dragPointerId) {
      const dx = e.clientX - this.dragLastX;
      this.dragLastX = e.clientX;
      if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 6) {
        this.dragMoved = true;
      }

      if (this.mode === 'scene2' || this.mode === 'entering2') {
        const nextCol = this.colT - (dx / Math.max(0.2, this.layout.s)) * 1.15;
        if (nextCol < -42 && this.colC < 20) {
          // Dragging strongly past start returns to line-up
          this.isDragging = false;
          this.returnToScene1();
          return;
        }
        this.colT = Math.max(0, Math.min(MAX_COL_PX, nextCol));
      } else if (this.mode === 'scene1') {
        if (this.canScroll()) {
          this.setScroll(this.scrollT - dx / Math.max(0.2, this.layout.s));
          if (this.dragMoved) this.callbacks.onCursorChange('grabbing');
        }
      }
      return;
    }

    this.updateHoverAtClient(e.clientX, e.clientY);
  };

  private onPointerLeave = (): void => {
    this.pointerInside = false;
    this.hoveredIndex = -1;
    if (!this.isDragging) {
      this.callbacks.onCursorChange(
        this.mode === 'scene2' || this.mode === 'entering2' ? 'grab' : 'default'
      );
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.dragPointerId = e.pointerId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragLastX = e.clientX;
    this.dragStartIndex = this.currentIndex;
    try {
      this.glCanvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }

    if (this.mode === 'scene2' || this.mode === 'entering2') {
      this.callbacks.onCursorChange('grabbing');
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isDragging || e.pointerId !== this.dragPointerId) return;
    this.isDragging = false;
    try {
      this.glCanvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    // A cancelled pointer means the browser took over for page scroll, so it is never a tap
    if (!this.dragMoved && e.type !== 'pointercancel') {
      const hitIndex = this.raycastProductAtClient(e.clientX, e.clientY);
      if (hitIndex >= 0) {
        const wasAlreadyCurrent = hitIndex === this.currentIndex;
        this.snapToProduct(hitIndex);
        // Mouse click or tapping an already-selected product on touch flies it directly to the bag
        if (e.pointerType !== 'touch' || wasAlreadyCurrent) {
          this.callbacks.onScene2ProductClick(hitIndex);
        }
      }
    }

    if (this.mode === 'scene1' && this.canScroll()) {
      // Settle on a product; a short flick is enough to move to the next one
      const draggedPx = this.dragStartX - e.clientX;
      const flicked = this.currentIndex === this.dragStartIndex && Math.abs(draggedPx) > 36;
      this.snapToProduct(this.currentIndex + (this.dragMoved && flicked ? Math.sign(draggedPx) : 0));
      if (this.dragMoved) {
        this.callbacks.onCursorChange('grab');
        return;
      }
    }

    this.updateHoverAtClient(e.clientX, e.clientY);
  };

  /**
   * Embedded-section-safe wheel handler:
   * - In Scene 1: lets normal vertical page scroll pass through naturally so visitors are never trapped!
   * - In Scene 2: horizontal scroll (trackpad swipe / Shift+wheel) scrubs smoothly sideways through the products,
   *   and scrolling backwards at the start returns smoothly to Scene 1!
   */
  private onWheel = (e: WheelEvent): void => {
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    // Only intercept horizontal trackpad gestures or explicit shift-wheel so vertical page scroll stays smooth
    const isHorizontalGesture = absX > absY * 0.9 || e.shiftKey;
    if (!isHorizontalGesture) return;

    if (this.mode === 'scene1') {
      if (!this.canScroll()) return;
      e.preventDefault();
      const rawDelta = absX >= absY ? e.deltaX : e.deltaY;
      const scaled = e.deltaMode === 1 ? rawDelta * 40 : rawDelta * 0.9;
      this.setScroll(this.scrollT + scaled / Math.max(0.2, this.layout.s));
      if (this.wheelQuietTimer !== null) window.clearTimeout(this.wheelQuietTimer);
      this.wheelQuietTimer = window.setTimeout(() => this.snapToProduct(this.currentIndex), 140);
      return;
    }

    if (this.mode !== 'scene2' && this.mode !== 'entering2') return;

    e.preventDefault();

    if (this.wheelQuietTimer !== null) {
      window.clearTimeout(this.wheelQuietTimer);
    }
    this.wheelQuietTimer = window.setTimeout(() => {
      this.wheelGestureActive = false;
      this.wheelGestureConsumedScene = false;
    }, 300);

    if (!this.wheelGestureActive) {
      this.wheelGestureActive = true;
      this.wheelGestureConsumedScene = false;
    }
    if (this.wheelGestureConsumedScene) return;

    const rawDelta = absX >= absY ? e.deltaX : e.deltaY;
    const scaled = e.deltaMode === 1 ? rawDelta * 40 : rawDelta * 0.9;

    if (scaled < -4 && this.colT <= 0.5 && this.colC < 30) {
      this.wheelGestureConsumedScene = true;
      this.returnToScene1();
      return;
    }

    this.colT = Math.max(0, Math.min(MAX_COL_PX, this.colT + scaled));
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isVisibleInViewport) return;
    if (this.mode === 'scene1') {
      if (!this.canScroll()) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.snapToProduct(this.currentIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.snapToProduct(this.currentIndex - 1);
      }
    }
    if (this.mode === 'scene2' || this.mode === 'entering2') {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.colT = Math.min(MAX_COL_PX, this.colT + 180);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (this.colT <= 0.5 && this.colC < 30) {
          this.returnToScene1();
        } else {
          this.colT = Math.max(0, this.colT - 180);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.returnToScene1();
      }
    }
  };

  private copyFrameToGhostAndDissolve(): void {
    if (this.reducedMotion) return;
    this.renderer.render(this.scene, this.camera);
    const ctx = this.ghostCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.ghostCanvas.width, this.ghostCanvas.height);
    ctx.drawImage(this.glCanvas, 0, 0, this.ghostCanvas.width, this.ghostCanvas.height);
    this.ghostCanvas.style.opacity = '1';
    this.ghostCanvas.getAnimations().forEach((a) => a.cancel());
    const anim = this.ghostCanvas.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 420,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    anim.onfinish = () => {
      this.ghostCanvas.style.opacity = '0';
    };
  }

  public selectProduct(index: number): void {
    if (index < 0 || index >= this.products.length) return;
    this.snapToProduct(index);
  }

  public enterScene2(clickedIndex?: number): void {
    if (typeof clickedIndex === 'number' && clickedIndex >= 0 && clickedIndex < this.products.length) {
      if (clickedIndex !== this.currentIndex) {
        this.currentIndex = clickedIndex;
        this.callbacks.onCurrentProductChange(clickedIndex);
      }
    }

    if (this.mode === 'entering2' || this.mode === 'scene2') return;
    if (this.mode === 'panning1') {
      this.queuedAction = 'to2';
      return;
    }

    this.copyFrameToGhostAndDissolve();
    this.colT = 0;
    this.colC = 0;
    this.hoveredIndex = -1;
    this.parX = 0;
    this.parY = 0;

    // Hide right ball in Scene 2
    const rightBall = this.balls.find((b) => b.id === 'right');
    if (rightBall) rightBall.mesh.visible = false;

    if (this.reducedMotion) {
      this.mode = 'scene2';
      this.transitionElapsed = 3.4;
      this.applyScene2Pose(1, 1);
      this.callbacks.onModeChange('scene2');
      this.callbacks.onCursorChange('grab');
      return;
    }

    this.mode = 'entering2';
    this.transitionElapsed = 0;
    this.applyScene2Pose(0, 0);
    this.callbacks.onModeChange('entering2');
    this.callbacks.onCursorChange('grab');
  }

  public returnToScene1(): void {
    if (this.mode === 'scene1' || this.mode === 'panning1') return;
    if (this.mode === 'entering2' && this.transitionElapsed < 0.35) {
      this.queuedAction = 'to1';
      return;
    }

    this.hoveredIndex = -1;
    const rightBall = this.balls.find((b) => b.id === 'right');
    if (rightBall) rightBall.mesh.visible = true;

    if (this.reducedMotion) {
      this.colT = 0;
      this.colC = 0;
      this.mode = 'scene1';
      this.resetLineupPose();
      this.callbacks.onModeChange('scene1');
      this.callbacks.onCursorChange('default');
      return;
    }

    this.panStartColC = this.colC;
    this.panStartTruckPx = 0.37 * FRAME_W + this.layout.sideBandFramePx;
    this.panStartSphereExtraPx = 0.46 * FRAME_W + this.layout.sideBandFramePx;
    this.mode = 'panning1';
    this.transitionElapsed = 0;
    this.callbacks.onModeChange('panning1');
    this.callbacks.onCursorChange('default');
  }

  public nudgeScene2Scroll(deltaFramePx: number): void {
    if (this.mode !== 'scene2' && this.mode !== 'entering2') return;
    this.colT = Math.max(0, Math.min(MAX_COL_PX, this.colT + deltaFramePx));
  }

  /**
   * Captures an isolated, front-facing transparent PNG snapshot of a single product
   * for the Add-to-Bag arced flight animation (Section 10).
   */
  public captureProductSnapshot(productIndex: number): SnapshotCapture | null {
    const entity = this.products[productIndex];
    if (!entity || this.disposed) return null;

    // Save visibility and hover transform
    const savedVisibility: Array<{ obj: THREE.Object3D; vis: boolean }> = [];
    const hideObj = (obj: THREE.Object3D) => {
      savedVisibility.push({ obj, vis: obj.visible });
      obj.visible = false;
    };

    this.products.forEach((p, idx) => {
      if (idx !== productIndex) hideObj(p.pivot);
    });
    this.balls.forEach((b) => hideObj(b.mesh));
    hideObj(this.bigSphereMesh);
    hideObj(this.floorMesh);
    hideObj(this.contactShadowGroup);

    const savedVisY = entity.visualGroup.position.y;
    const savedVisRotY = entity.visualGroup.rotation.y;
    entity.visualGroup.position.y = 0;
    entity.visualGroup.rotation.y = 0;
    entity.pivot.updateMatrixWorld(true);

    // Render isolated front-facing product
    this.renderer.render(this.scene, this.camera);

    // Project 3D bounding box to viewport rectangle
    _box3.setFromObject(entity.visualGroup);
    const corners = [
      new THREE.Vector3(_box3.min.x, _box3.min.y, _box3.min.z),
      new THREE.Vector3(_box3.min.x, _box3.min.y, _box3.max.z),
      new THREE.Vector3(_box3.min.x, _box3.max.y, _box3.min.z),
      new THREE.Vector3(_box3.min.x, _box3.max.y, _box3.max.z),
      new THREE.Vector3(_box3.max.x, _box3.min.y, _box3.min.z),
      new THREE.Vector3(_box3.max.x, _box3.min.y, _box3.max.z),
      new THREE.Vector3(_box3.max.x, _box3.max.y, _box3.min.z),
      new THREE.Vector3(_box3.max.x, _box3.max.y, _box3.max.z),
    ];

    const glRect = this.glCanvas.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    corners.forEach((pt) => {
      pt.project(this.camera);
      const sx = (pt.x * 0.5 + 0.5) * glRect.width;
      const sy = (1 - (pt.y * 0.5 + 0.5)) * glRect.height;
      if (sx < minX) minX = sx;
      if (sy < minY) minY = sy;
      if (sx > maxX) maxX = sx;
      if (sy > maxY) maxY = sy;
    });

    const pad = 8;
    const sx = Math.max(0, Math.floor(minX - pad));
    const sy = Math.max(0, Math.floor(minY - pad));
    const sw = Math.min(glRect.width - sx, Math.ceil(maxX - minX + pad * 2));
    const sh = Math.min(glRect.height - sy, Math.ceil(maxY - minY + pad * 2));

    let capture: SnapshotCapture | null = null;
    if (sw > 8 && sh > 8) {
      const dpr = this.renderer.getPixelRatio();
      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = Math.max(1, Math.round(sw * dpr));
      snapCanvas.height = Math.max(1, Math.round(sh * dpr));
      const ctx = snapCanvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(
          this.glCanvas,
          Math.round(sx * dpr),
          Math.round(sy * dpr),
          Math.round(sw * dpr),
          Math.round(sh * dpr),
          0,
          0,
          snapCanvas.width,
          snapCanvas.height
        );
        capture = {
          canvas: snapCanvas,
          left: glRect.left + sx,
          top: glRect.top + sy,
          width: sw,
          height: sh,
        };
      }
    }

    // Restore everything and re-render immediately
    entity.visualGroup.position.y = savedVisY;
    entity.visualGroup.rotation.y = savedVisRotY;
    savedVisibility.forEach(({ obj, vis }) => {
      obj.visible = vis;
    });
    this.renderer.render(this.scene, this.camera);

    return capture;
  }

  private resetLineupPose(): void {
    this.cluster.scale.setScalar(1);
    this.cluster.position.set(
      this.clusterRestPos.x - this.scrollC / this.lineupPpu,
      this.clusterRestPos.y,
      this.clusterRestPos.z
    );
    this.products.forEach((p) => {
      p.pivot.position.copy(p.restLocalPos);
      p.pivot.rotation.set(0, 0, 0);
    });
    const leftBall = this.balls.find((b) => b.id === 'left');
    if (leftBall) leftBall.mesh.position.copy(leftBall.restPos);
    this.bigSphereMesh.position.copy(this.bigSphereRestPos);
    this.camera.position.copy(BASE_CAM_POS);
    this.camera.lookAt(BASE_CAM_TARGET);
  }

  private applyScene2Pose(yVal: number, sVal: number): void {
    const invY = 1 - yVal;
    const invS = 1 - sVal;

    const clusterScale = 0.5 + 0.5 * sVal;
    const spread = 0.78 + 0.22 * sVal;
    const liftWorld = (0.36 * FRAME_H) / this.lineupPpu;
    const shiftLeftWorld = (0.1 * FRAME_W) / this.lineupPpu;

    this.cluster.scale.setScalar(clusterScale);
    this.cluster.position.set(
      this.clusterRestPos.x - shiftLeftWorld * invS,
      this.clusterRestPos.y + liftWorld * invY,
      this.clusterRestPos.z
    );

    this.products.forEach((p) => {
      const cp = p.spec.cutPose;
      p.pivot.position.set(
        p.restLocalPos.x * spread + cp.dx * invY,
        p.restLocalPos.y + cp.dy * invY,
        p.restLocalPos.z + cp.dz * invY
      );
      p.pivot.rotation.set(cp.rx * invY, cp.ry * invY, cp.rz * invY);
    });

    const leftBall = this.balls.find((b) => b.id === 'left');
    if (leftBall) {
      leftBall.mesh.position.set(
        leftBall.restPos.x,
        leftBall.restPos.y + 0.4 * invY,
        leftBall.restPos.z
      );
    }

    const truckWorld = this.getTruckWorldDist();
    const sphereExtraWorld = this.getSphereExtraWorldDist();
    const colWorld = this.colC / this.lineupPpu;

    this.camera.position.set(BASE_CAM_POS.x - truckWorld + colWorld, BASE_CAM_POS.y, BASE_CAM_POS.z);
    this.camera.lookAt(
      BASE_CAM_TARGET.x - truckWorld + colWorld,
      BASE_CAM_TARGET.y,
      BASE_CAM_TARGET.z
    );

    this.bigSphereMesh.position.set(
      this.bigSphereRestPos.x + sphereExtraWorld + colWorld,
      this.bigSphereRestPos.y,
      this.bigSphereRestPos.z
    );
  }

  private tick = (now: number): void => {
    this.rafId = 0;
    if (this.disposed || !this.isVisibleInViewport) return;

    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.05);
    this.lastTime = now;

    // 1. Update hover lift + spin critically damped springs
    const hoverLiftWorld = (0.03 * FRAME_H) / this.lineupPpu;
    const hoverSpinRad = THREE.MathUtils.degToRad(16);

    // `stageMoving` also refreshes the shadow map; `cameraMoving` only needs a redraw
    if (this.revealElapsed >= 0 && !this.revealDone) this.revealElapsed += dt;
    let stageMoving = this.needsRender || this.mode !== 'scene1' || !this.revealDone;
    let cameraMoving = false;
    this.needsRender = false;
    let lowestReveal = 1;

    for (let i = 0; i < this.products.length; i++) {
      const p = this.products[i];
      const activeHover =
        !this.isDragging &&
        this.mode !== 'panning1' &&
        this.hoveredIndex === i &&
        !this.reducedMotion;
      const target = activeHover ? 1 : 0;
      const omega = target > 0.5 ? 16 : 8.5;
      stepCriticallyDampedSpring(p.spring, target, omega, dt);

      const s = p.spring.value;
      if (Math.abs(target - s) > 0.0005 || Math.abs(p.spring.velocity) > 0.0005) stageMoving = true;

      const reveal = this.getReveal(i);
      lowestReveal = Math.min(lowestReveal, reveal);
      if (!this.revealDone) p.fadeMaterials.forEach((m) => (m.opacity = reveal));

      p.visualGroup.position.y = hoverLiftWorld * s + REVEAL_DROP * (1 - reveal);
      p.visualGroup.rotation.y = p.spinDir * hoverSpinRad * s;
    }

    if (!this.revealDone) {
      (this.floorMesh.material as THREE.ShadowMaterial).opacity = FLOOR_SHADOW_OPACITY * lowestReveal;
      if (lowestReveal >= 1) this.revealDone = true;
    }

    // 2. Mode kinematics
    if (this.mode === 'scene1') {
      const targetParX = this.pointerInside && !this.reducedMotion ? this.pointerNormX : 0;
      const targetParY = this.pointerInside && !this.reducedMotion ? this.pointerNormY : 0;
      const k = 1 - Math.exp(-3.2 * dt);
      this.parX += (targetParX - this.parX) * k;
      this.parY += (targetParY - this.parY) * k;
      if (Math.abs(targetParX - this.parX) + Math.abs(targetParY - this.parY) > 0.001) cameraMoving = true;

      const parWorldX = (this.parX * 0.014 * FRAME_W) / this.lineupPpu;
      const parWorldY = (-this.parY * 0.012 * FRAME_H) / this.lineupPpu;

      this.camera.position.set(
        BASE_CAM_POS.x + parWorldX,
        BASE_CAM_POS.y + parWorldY,
        BASE_CAM_POS.z
      );
      this.camera.lookAt(BASE_CAM_TARGET);

      // Horizontal lineup scroll (compact layouts)
      const scrollGap = this.scrollT - this.scrollC;
      if (Math.abs(scrollGap) > 0.1) {
        this.scrollC += this.reducedMotion ? scrollGap : scrollGap * (1 - Math.exp(-9 * dt));
        stageMoving = true;
      }
      this.cluster.position.x = this.clusterRestPos.x - this.scrollC / this.lineupPpu;
    } else if (this.mode === 'entering2') {
      this.transitionElapsed += dt;
      const colLerp = 1 - Math.exp(-5.5 * dt);
      this.colC += (this.colT - this.colC) * colLerp;

      const yVal = EASE_DESCENT_Y(Math.min(1, this.transitionElapsed / 3.4));
      const sVal = EASE_DESCENT_S(Math.min(1, this.transitionElapsed / 1.5));
      this.applyScene2Pose(yVal, sVal);
      this.callbacks.onEditWorldOffset(this.colC * this.layout.s, this.layout);

      if (this.transitionElapsed >= 3.4) {
        this.mode = 'scene2';
        this.callbacks.onModeChange('scene2');
        if (this.queuedAction === 'to1') {
          this.queuedAction = null;
          this.returnToScene1();
        }
      }
    } else if (this.mode === 'scene2') {
      const colLerp = 1 - Math.exp(-5.5 * dt);
      this.colC += (this.colT - this.colC) * colLerp;
      this.applyScene2Pose(1, 1);
      this.callbacks.onEditWorldOffset(this.colC * this.layout.s, this.layout);
    } else if (this.mode === 'panning1') {
      this.transitionElapsed += dt;
      const p = EASE_PAN_BACK(Math.min(1, this.transitionElapsed / 2.7));
      const invP = 1 - p;

      const truckPx = this.panStartTruckPx * invP;
      const curColPx = this.panStartColC * invP;
      const sphereExtraPx = this.panStartSphereExtraPx * invP;

      const truckWorld = truckPx / this.lineupPpu;
      const colWorld = curColPx / this.lineupPpu;
      const sphereExtraWorld = sphereExtraPx / this.lineupPpu;

      this.camera.position.set(
        BASE_CAM_POS.x - truckWorld + colWorld,
        BASE_CAM_POS.y,
        BASE_CAM_POS.z
      );
      this.camera.lookAt(
        BASE_CAM_TARGET.x - truckWorld + colWorld,
        BASE_CAM_TARGET.y,
        BASE_CAM_TARGET.z
      );

      this.bigSphereMesh.position.set(
        this.bigSphereRestPos.x + sphereExtraWorld + colWorld,
        this.bigSphereRestPos.y,
        this.bigSphereRestPos.z
      );

      // Text block slides out past the left edge with the world
      const worldShiftPx = (this.panStartTruckPx - truckPx + curColPx) * this.layout.s;
      this.callbacks.onEditWorldOffset(worldShiftPx, this.layout);

      if (this.transitionElapsed >= 2.7) {
        this.colT = 0;
        this.colC = 0;
        this.mode = 'scene1';
        this.resetLineupPose();
        this.callbacks.onModeChange('scene1');
        if (this.queuedAction === 'to2') {
          this.queuedAction = null;
          this.enterScene2();
        }
      }
    }

    const hotspotTarget = this.hoveredIndex >= 0 ? this.hoveredIndex : this.currentIndex;
    if (!stageMoving && !cameraMoving && this.hotspotIndex === hotspotTarget) {
      this.scheduleNextFrame();
      return;
    }

    // 3. Update dynamic contact shadows based on each product's live world position & height
    this.world.updateMatrixWorld(true);
    for (let i = 0; i < this.products.length; i++) {
      const p = this.products[i];
      _v3a.set(0, 0, 0).applyMatrix4(p.visualGroup.matrixWorld);
      const h = Math.max(0, _v3a.y);
      const scaleFactor = 1 + (0.6 * h) / Math.max(0.05, p.radius);
      const f = Math.max(0, 1 - h / Math.max(0.05, 0.9 * p.radius));
      p.contactShadow.position.set(_v3a.x, 0.004, _v3a.z);
      p.contactShadow.scale.set(scaleFactor * this.cluster.scale.x, 1, scaleFactor * this.cluster.scale.z);
      p.contactShadowMat.opacity = 0.38 * f * f * this.getReveal(i);
    }

    // 4. Render frame
    this.camera.updateMatrixWorld(true);
    if (stageMoving) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);

    // 5. Project hotspot onto active/hovered product front anchor
    let hotspotIdx = -1;
    if (this.mode === 'scene1') {
      hotspotIdx = this.hoveredIndex >= 0 ? this.hoveredIndex : this.currentIndex;
    } else if (this.mode === 'scene2' || this.mode === 'entering2') {
      hotspotIdx = this.hoveredIndex;
    }

    if (hotspotIdx >= 0 && this.products[hotspotIdx]) {
      const p = this.products[hotspotIdx];
      _v3a
        .set(0, p.height * p.spec.hotspotHeightFrac, p.radius * 0.98)
        .applyMatrix4(p.visualGroup.matrixWorld)
        .project(this.camera);

      const sx = (_v3a.x * 0.5 + 0.5) * this.layout.vw;
      const sy = (1 - (_v3a.y * 0.5 + 0.5)) * this.layout.vh;

      // Glide between products, then stay locked to the active one
      if (this.hotspotIndex < 0 || this.reducedMotion) {
        this.hotspotX = sx;
        this.hotspotY = sy;
      } else {
        const follow = 1 - Math.exp(-14 * dt);
        this.hotspotX += (sx - this.hotspotX) * follow;
        this.hotspotY += (sy - this.hotspotY) * follow;
      }
      const settled = Math.abs(sx - this.hotspotX) + Math.abs(sy - this.hotspotY) < 0.3;
      this.hotspotIndex = settled || this.hotspotIndex < 0 ? hotspotIdx : this.products.length;

      this.callbacks.onHotspotFrame({
        visible: this.revealDone && _v3a.z < 1 && sx > -40 && sx < this.layout.vw + 40,
        x: this.hotspotX,
        y: this.hotspotY,
        productIndex: hotspotIdx,
      });
    } else {
      this.callbacks.onHotspotFrame({ visible: false, x: 0, y: 0, productIndex: -1 });
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed || !this.isVisibleInViewport) return;
    if (this.isSoftwareGl) {
      this.afterSoftwareDraw(() => {
        this.timeoutId = 0; // Lets the loop restart after the section leaves the viewport
        if (!this.disposed && this.isVisibleInViewport) {
          this.tick(performance.now());
        }
      });
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private afterSoftwareDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(cb, 16);
        }
      };
      this.timeoutId = window.setTimeout(poll, 5);
    } else {
      this.timeoutId = window.setTimeout(cb, 90);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.timeoutId) window.clearTimeout(this.timeoutId);
    if (this.wheelQuietTimer !== null) window.clearTimeout(this.wheelQuietTimer);

    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();

    this.glCanvas.removeEventListener('pointermove', this.onPointerMove);
    this.glCanvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.glCanvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.glCanvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);

    this.pmremEnvMap?.dispose();
    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
