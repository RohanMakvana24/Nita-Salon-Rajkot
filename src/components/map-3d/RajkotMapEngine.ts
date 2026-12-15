import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type MapLandmarkId =
  | 'nitas'
  | 'kotecha-circle'
  | 'bhalodiya-college'
  | 'honest-plaza';

export interface MapLandmarkInfo {
  id: MapLandmarkId;
  name: string;
  subtitle: string;
  distanceNote: string;
  target: [number, number, number];
  cameraOffset: [number, number, number];
}

// ============================================================================
// EXACT KOTECHA CHOWK 5-WAY RADIAL COORDINATE SYSTEM (from Rajkot Google Map)
// +X = East, -X = West, -Z = North, +Z = South
// ============================================================================
const CX = -3.2; // Kotecha Chowk Roundabout center X
const CZ = 2.6;  // Kotecha Chowk Roundabout center Z
const ROUNDABOUT_OUTER_R = 3.45;
const ROUNDABOUT_INNER_R = 1.72;

// Exact unit direction vectors of the 5 major roads radiating from Kotecha Chowk:
// 1. Kalawad Rd (NE — Dual Carriageway past Nita's Salon & JH Bhalodiya College)
const DIR_KALAWAD_NE: [number, number] = [0.875, -0.485]; // ~ -29 deg
// 2. Kalawad Rd (SW — SH 23 Dual Carriageway past Honest Restaurant & Titan World)
const DIR_KALAWAD_SW: [number, number] = [-0.829, 0.559]; // ~ +146 deg
// 3. Nirmala Convent Rd (NNW past M.V.M. College)
const DIR_NIRMALA_NNW: [number, number] = [-0.276, -0.961]; // ~ -106 deg
// 4. Pandit Dindayal Upadhyay Rd (SSE toward Amin Marg)
const DIR_PDU_SSE: [number, number] = [0.276, 0.961]; // ~ +74 deg
// 5. University Rd (WSW past Jalaram-1 Street No. 1)
const DIR_UNIV_WSW: [number, number] = [-0.956, 0.292]; // ~ +163 deg

// Perpendicular NW vector for Kalawad Rd NE (left of SW->NE direction = North-West side)
const KNE_NWX = -0.485;
const KNE_NWZ = -0.875;
// Building Y-rotation so local +Z front facade faces directly onto Kalawad Rd NE
const KNE_ROT_Y = Math.atan2(0.485, 0.875); // ~0.506 rad
// Building Y-rotation aligned with Kalawad Rd SW
const KSW_ROT_Y = Math.atan2(0.559, 0.829);

function rayPoint(dir: [number, number], dist: number, perpLeft = 0): [number, number] {
  // perpLeft is 90deg counter-clockwise in screen space (x,z) -> (dir[1], -dir[0])
  const px = dir[1];
  const pz = -dir[0];
  return [
    CX + dir[0] * dist + px * perpLeft,
    CZ + dir[1] * dist + pz * perpLeft,
  ];
}

function kalawadNEPoint(along: number, offsetNW: number): [number, number] {
  return [
    CX + along * DIR_KALAWAD_NE[0] + offsetNW * KNE_NWX,
    CZ + along * DIR_KALAWAD_NE[1] + offsetNW * KNE_NWZ,
  ];
}

// Key Rajkot landmark coordinates (strictly set back behind sidewalks, zero road overlap)
const NITAS_POS = kalawadNEPoint(7.4, 4.95); // NW side of Kalawad Rd NE, between Nirmala Convent Rd & Bhalodiya College
const COLLEGE_POS = kalawadNEPoint(12.2, 8.8); // JH Bhalodiya Mahila Arts & Commerce College
const MVM_POS = rayPoint(DIR_NIRMALA_NNW, 13.8, -4.6); // M.V.M. College east of Nirmala Convent Rd
const HONEST_POS = rayPoint(DIR_KALAWAD_SW, 9.8, 4.8); // South side of Kalawad Rd SW (Honest Restaurant & Titan World)
const HOME_TARGET = kalawadNEPoint(3.4, 1.8); // Balanced framing of Kotecha Chowk circle + Nita's Building

export const RAJKOT_LANDMARKS: Record<MapLandmarkId, MapLandmarkInfo> = {
  nitas: {
    id: 'nitas',
    name: 'Nita’s Salon · Nita’s Building',
    subtitle: 'Kotecha Cir, nr. hotel KK international, Kailash Nagar 360007',
    distanceNote: 'Destination · Mon–Sun 10 AM – 8 PM',
    target: [HOME_TARGET[0], 1.0, HOME_TARGET[1]],
    cameraOffset: [13.0, 21.0, 22.5],
  },
  'kotecha-circle': {
    id: 'kotecha-circle',
    name: 'Kotecha Chowk Circle',
    subtitle: '5-Way Fighter Jet Circle · Kalawad Rd, University Rd & Nirmala Rd',
    distanceNote: '60 m from Nita’s Building',
    target: [CX, 1.0, CZ],
    cameraOffset: [8.5, 11.5, 14.5],
  },
  'bhalodiya-college': {
    id: 'bhalodiya-college',
    name: 'JH Bhalodiya & M.V.M. College',
    subtitle: 'Near Limbudiwadi Main Rd & Nirmala Convent Rd',
    distanceNote: '2 min walk from Nita’s Salon',
    target: [COLLEGE_POS[0], 1.2, COLLEGE_POS[1]],
    cameraOffset: [11.5, 16.5, 18.0],
  },
  'honest-plaza': {
    id: 'honest-plaza',
    name: 'Honest Restaurant & Titan World',
    subtitle: 'Kalawad Rd (SH 23) · West of Pandit Dindayal Upadhyay Rd',
    distanceNote: '2 mins across Kotecha Chowk',
    target: [HONEST_POS[0], 1.0, HONEST_POS[1]],
    cameraOffset: [11.0, 15.5, 17.5],
  },
};

interface MovingVehicle {
  group: THREE.Group;
  mode: 'curve' | 'orbit';
  curve?: THREE.CatmullRomCurve3;
  t: number;
  speed: number;
  laneOffset: number;
  orbitRadius?: number;
}

interface LabelEntry {
  sprite: THREE.Sprite;
  text: string;
  subtext?: string;
  variant: 'hero' | 'landmark' | 'road';
  baseY: number;
}

interface RoadExclusionSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
}

interface ThemePalette {
  bg: number;
  fog: number;
  ground: number;
  majorRoad: number;
  majorRoadEdge: string;
  majorRoadStripe: string;
  median: number;
  localRoad: number;
  localRoadEdge: number;
  sidewalk: number;
  park: number;
  buildingRes: number;
  buildingComm: number;
  buildingRoof: number;
  heroStone: number;
  heroAccent: number;
  heroPin: number;
  heroWindow: number;
  heroWindowEmissive: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
}

// Crisp Google-Maps-inspired architectural maquette light palette
const LIGHT_PALETTE: ThemePalette = {
  bg: 0xf2f4f7,
  fog: 0xf2f4f7,
  ground: 0xebeff3,
  majorRoad: 0xd5e0ec, // Clean Google Maps arterial blue-grey
  majorRoadEdge: 'rgba(138, 160, 184, 0.72)',
  majorRoadStripe: 'rgba(255, 255, 255, 0.85)',
  median: 0xb7c8d9,
  localRoad: 0xfbfcfd, // Crisp white streets
  localRoadEdge: 0xcbd5e0,
  sidewalk: 0xf6f7f9,
  park: 0xb8d4aa,
  buildingRes: 0xe3e7ec, // Clean light slate-grey residential footprints
  buildingComm: 0xf6edd6, // Warm cream commercial footprints (matches Google Map!)
  buildingRoof: 0xd7dde5,
  heroStone: 0xfdfbf6,
  heroAccent: 0x344233,
  heroPin: 0xd93829, // Unmistakable Google-style crimson pin on Nita's Salon
  heroWindow: 0xffe2a3,
  heroWindowEmissive: 0xd69f44,
  sunColor: 0xfff8ec,
  sunIntensity: 1.5,
  hemiSky: 0xe2eefc,
  hemiGround: 0xbcc5ce,
  hemiIntensity: 0.82,
  rimColor: 0xc5daf2,
};

// Refined midnight architectural dark palette
const DARK_PALETTE: ThemePalette = {
  bg: 0x131a16,
  fog: 0x131a16,
  ground: 0x18211b,
  majorRoad: 0x354642,
  majorRoadEdge: 'rgba(130, 162, 150, 0.45)',
  majorRoadStripe: 'rgba(220, 232, 224, 0.45)',
  median: 0x26342f,
  localRoad: 0x26312a,
  localRoadEdge: 0x334239,
  sidewalk: 0x222c26,
  park: 0x243b2a,
  buildingRes: 0x27322b,
  buildingComm: 0x37382b,
  buildingRoof: 0x303c34,
  heroStone: 0x414f43,
  heroAccent: 0xc9b174,
  heroPin: 0xe04838,
  heroWindow: 0xffe59d,
  heroWindowEmissive: 0xe6b55d,
  sunColor: 0xffdfad,
  sunIntensity: 1.38,
  hemiSky: 0x627c98,
  hemiGround: 0x19211b,
  hemiIntensity: 0.72,
  rimColor: 0x7da0c4,
};

// Reusable module-scope math objects (zero GC in render loop)
const _vPos = new THREE.Vector3();
const _vTan = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vDesiredCam = new THREE.Vector3();
const _vDesiredTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function pointToSegmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function createRoadRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number,
  yHeight: number
): THREE.BufferGeometry {
  const halfW = width * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(_vUp, tan).normalize();

    const lx = pt.x - side.x * halfW;
    const lz = pt.z - side.z * halfW;
    const rx = pt.x + side.x * halfW;
    const rz = pt.z + side.z * halfW;

    positions.push(lx, yHeight, lz, rx, yHeight, rz);
    uvs.push(0, t * 9, 1, t * 9);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createMajorRoadTexture(
  roadHex: number,
  stripeColor: string,
  edgeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(roadHex);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.fillRect(0, 0, 256, 512);

    // Crisp outer curb lines (Google Maps road casing)
    ctx.fillStyle = edgeColor;
    ctx.fillRect(0, 0, 14, 512);
    ctx.fillRect(242, 0, 14, 512);

    // Dashed centerline
    ctx.fillStyle = stripeColor;
    for (let y = 24; y < 512; y += 84) {
      ctx.fillRect(124, y, 8, 36);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRoundaboutTexture(
  roadHex: number,
  stripeColor: string,
  edgeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(roadHex);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.fillRect(0, 0, 512, 512);

    // Outer circular road border
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, Math.PI * 2);
    ctx.stroke();

    // Circular dashed rotary lane divider
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 6;
    ctx.setLineDash([22, 22]);
    ctx.beginPath();
    ctx.arc(256, 256, 188, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner island edge stroke
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 128, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSalonSignTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isLight ? '#2B362A' : '#181F18';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#C9B174';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#F7F5EE';
    ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("NITA'S SALON", 256, 54);

    ctx.fillStyle = '#D5BC7E';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('FOR LADIES · KOTECHA CIR', 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloatingLabelTexture(
  text: string,
  subtext: string | undefined,
  variant: 'hero' | 'landmark' | 'road',
  isLight: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 144);
    const isHero = variant === 'hero';
    const isRoad = variant === 'road';
    const padX = isHero ? 24 : isRoad ? 76 : 40;
    const padY = isHero ? 16 : isRoad ? 38 : 26;
    const w = 512 - padX * 2;
    const h = 144 - padY * 2;
    const r = h / 2;

    ctx.save();
    ctx.shadowColor = isLight ? 'rgba(30, 42, 56, 0.2)' : 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = isRoad ? 10 : 16;
    ctx.shadowOffsetY = isRoad ? 3 : 5;
    ctx.beginPath();
    ctx.roundRect(padX, padY, w, h, r);
    ctx.fillStyle = isHero
      ? isLight
        ? '#2F3B2E'
        : '#C9B174'
      : isRoad
        ? isLight
          ? 'rgba(255, 255, 255, 0.92)'
          : 'rgba(26, 36, 31, 0.92)'
        : isLight
          ? 'rgba(255, 253, 248, 0.96)'
          : 'rgba(28, 36, 29, 0.95)';
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(padX, padY, w, h, r);
    ctx.lineWidth = isHero ? 3 : 2;
    ctx.strokeStyle = isHero
      ? isLight
        ? '#C9B174'
        : '#F7F5EE'
      : isRoad
        ? isLight
          ? 'rgba(110, 132, 156, 0.45)'
          : 'rgba(163, 172, 150, 0.35)'
        : isLight
          ? 'rgba(57, 70, 56, 0.24)'
          : 'rgba(185, 163, 106, 0.42)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isHero
      ? isLight
        ? '#F7F5EE'
        : '#181F18'
      : isRoad
        ? isLight
          ? '#34475B'
          : '#D6E0D9'
        : isLight
          ? '#222420'
          : '#F7F5EE';
    ctx.font = isHero
      ? '700 32px "Plus Jakarta Sans", system-ui, sans-serif'
      : isRoad
        ? '700 22px "Plus Jakarta Sans", system-ui, sans-serif'
        : '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(text, 256, subtext ? 58 : 72);

    if (subtext) {
      ctx.fillStyle = isHero
        ? isLight
          ? '#D9C38C'
          : '#2C342B'
        : isLight
          ? '#596A7A'
          : '#B9A36A';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(subtext, 256, 94);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(20, 28, 36, 0.38)');
    grad.addColorStop(0.55, 'rgba(20, 28, 36, 0.16)');
    grad.addColorStop(1, 'rgba(20, 28, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RajkotMapEngine {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private isLight: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: MapControls;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  private frameId = 0;
  private disposed = false;
  private isCameraTransitioning = false;
  private desiredCameraPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();

  // Dynamic themed refs
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private groundMat!: THREE.MeshStandardMaterial;
  private sidewalkMat!: THREE.MeshStandardMaterial;
  private majorRoadMat!: THREE.MeshStandardMaterial;
  private roundaboutMat!: THREE.MeshStandardMaterial;
  private medianMat!: THREE.MeshStandardMaterial;
  private localRoadMat!: THREE.MeshStandardMaterial;
  private localRoadEdgeMat!: THREE.MeshStandardMaterial;
  private parkMat!: THREE.MeshStandardMaterial;
  private buildingResMat!: THREE.MeshStandardMaterial;
  private buildingCommMat!: THREE.MeshStandardMaterial;
  private buildingRoofMat!: THREE.MeshStandardMaterial;
  private heroStoneMat!: THREE.MeshStandardMaterial;
  private heroAccentMat!: THREE.MeshStandardMaterial;
  private heroPinMat!: THREE.MeshStandardMaterial;
  private heroWindowMat!: THREE.MeshStandardMaterial;
  private salonSignMat!: THREE.MeshStandardMaterial;

  // Spatial exclusion & traffic curves
  private roadExclusions: RoadExclusionSegment[] = [];
  private trafficCurves: THREE.CatmullRomCurve3[] = [];

  // Animated hero elements & traffic
  private floatingPinGroup!: THREE.Group;
  private beaconFrameMesh!: THREE.Mesh;
  private vehicles: MovingVehicle[] = [];
  private labels: LabelEntry[] = [];
  private clickables: THREE.Object3D[] = [];
  private maxAnisotropy = 1;

  private onSelectLandmark: (id: MapLandmarkId) => void;
  private resizeObserver: ResizeObserver | null = null;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(
    container: HTMLElement,
    initialIsLight: boolean,
    onSelectLandmark: (id: MapLandmarkId) => void
  ) {
    this.container = container;
    this.isLight = initialIsLight;
    this.onSelectLandmark = onSelectLandmark;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const palette = initialIsLight ? LIGHT_PALETTE : DARK_PALETTE;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Fog & Studio RoomEnvironment
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.bg);
    this.scene.fog = new THREE.FogExp2(palette.fog, 0.0115);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    pmrem.dispose();

    // 3. Camera & MapControls
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 190);
    const home = RAJKOT_LANDMARKS.nitas;
    this.camera.position.set(
      home.target[0] + home.cameraOffset[0],
      home.target[1] + home.cameraOffset[1],
      home.target[2] + home.cameraOffset[2]
    );
    this.desiredCameraPos.copy(this.camera.position);
    this.desiredTarget.set(...home.target);

    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...home.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 48;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.addEventListener('start', () => {
      this.isCameraTransitioning = false;
    });

    // 4. Lighting, Materials & Exact Rajkot 5-Way World
    this.setupLighting(palette);
    this.initSharedMaterials(palette);
    this.buildFiveWayRoadNetwork();
    this.buildKotechaRoundabout();
    this.buildNitasHeroBuilding();
    this.buildCollegesCampus();
    this.buildHonestAndTitanPlaza();
    this.buildUrbanNeighborhoodBlocks();
    this.buildInstancedTrees();
    this.buildMovingTraffic();
    this.buildFloatingLabels();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 5. Interaction & Resize
    this.onPointerDownBound = (e: PointerEvent) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };
    this.onPointerUpBound = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist > 6) return;
      this.handleClickPick(e);
    };
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.clock.start();
    this.tick();
  }

  private registerRoadExclusion(curve: THREE.CatmullRomCurve3, halfWidth: number, samples = 24) {
    let prev = curve.getPointAt(0);
    for (let i = 1; i <= samples; i++) {
      const curr = curve.getPointAt(i / samples);
      this.roadExclusions.push({
        ax: prev.x,
        az: prev.z,
        bx: curr.x,
        bz: curr.z,
        halfWidth,
      });
      prev = curr;
    }
  }

  private isClearOfRoadsAndLandmarks(x: number, z: number, radius: number): boolean {
    if (Math.hypot(x - CX, z - CZ) < ROUNDABOUT_OUTER_R + 0.8 + radius) {
      return false;
    }
    const landmarkZones: [number, number, number][] = [
      [NITAS_POS[0], NITAS_POS[1], 3.4],
      [COLLEGE_POS[0], COLLEGE_POS[1], 4.2],
      [MVM_POS[0], MVM_POS[1], 3.4],
      [HONEST_POS[0], HONEST_POS[1], 3.8],
    ];
    for (const [lx, lz, lr] of landmarkZones) {
      if (Math.hypot(x - lx, z - lz) < lr + radius) {
        return false;
      }
    }
    for (const seg of this.roadExclusions) {
      if (pointToSegmentDistance(x, z, seg.ax, seg.az, seg.bx, seg.bz) < seg.halfWidth + radius) {
        return false;
      }
    }
    return true;
  }

  private setupLighting(p: ThemePalette) {
    this.hemiLight = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
    this.hemiLight.position.set(0, 44, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(p.sunColor, p.sunIntensity);
    this.keyLight.position.set(24, 38, 20);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    const d = 34;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 96;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(p.rimColor, 0.42);
    this.rimLight.position.set(-26, 18, -22);
    this.scene.add(this.rimLight);
  }

  private initSharedMaterials(p: ThemePalette) {
    const majorTex = createMajorRoadTexture(p.majorRoad, p.majorRoadStripe, p.majorRoadEdge);
    majorTex.anisotropy = this.maxAnisotropy;

    const rotaryTex = createRoundaboutTexture(p.majorRoad, p.majorRoadStripe, p.majorRoadEdge);
    rotaryTex.anisotropy = this.maxAnisotropy;

    this.groundMat = new THREE.MeshStandardMaterial({
      color: p.ground,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      color: p.sidewalk,
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.majorRoadMat = new THREE.MeshStandardMaterial({
      map: majorTex,
      roughness: 0.78,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.roundaboutMat = new THREE.MeshStandardMaterial({
      map: rotaryTex,
      roughness: 0.76,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.medianMat = new THREE.MeshStandardMaterial({
      color: p.median,
      roughness: 0.74,
      metalness: 0.05,
    });
    this.localRoadMat = new THREE.MeshStandardMaterial({
      color: p.localRoad,
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.localRoadEdgeMat = new THREE.MeshStandardMaterial({
      color: p.localRoadEdge,
      roughness: 0.9,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.parkMat = new THREE.MeshStandardMaterial({
      color: p.park,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.buildingResMat = new THREE.MeshStandardMaterial({
      color: p.buildingRes,
      roughness: 0.8,
      metalness: 0.04,
    });
    this.buildingCommMat = new THREE.MeshStandardMaterial({
      color: p.buildingComm,
      roughness: 0.76,
      metalness: 0.05,
    });
    this.buildingRoofMat = new THREE.MeshStandardMaterial({
      color: p.buildingRoof,
      roughness: 0.78,
      metalness: 0.06,
    });
    this.heroStoneMat = new THREE.MeshStandardMaterial({
      color: p.heroStone,
      roughness: 0.5,
      metalness: 0.08,
    });
    this.heroAccentMat = new THREE.MeshStandardMaterial({
      color: p.heroAccent,
      roughness: 0.34,
      metalness: 0.34,
    });
    this.heroPinMat = new THREE.MeshStandardMaterial({
      color: p.heroPin,
      roughness: 0.28,
      metalness: 0.2,
    });
    this.heroWindowMat = new THREE.MeshStandardMaterial({
      color: p.heroWindow,
      emissive: new THREE.Color(p.heroWindowEmissive),
      emissiveIntensity: this.isLight ? 0.52 : 1.15,
      roughness: 0.16,
      metalness: 0.25,
    });

    const signTex = createSalonSignTexture(this.isLight);
    signTex.anisotropy = this.maxAnisotropy;
    this.salonSignMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.32,
      metalness: 0.22,
    });
  }

  private addDividedArterial(
    dir: [number, number],
    startDist: number,
    endDist: number,
    totalWidth: number,
    withMedian: boolean
  ) {
    const pStart = rayPoint(dir, startDist);
    const pMid = rayPoint(dir, (startDist + endDist) * 0.5);
    const pEnd = rayPoint(dir, endDist);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pStart[0], 0, pStart[1]),
      new THREE.Vector3(pMid[0], 0, pMid[1]),
      new THREE.Vector3(pEnd[0], 0, pEnd[1]),
    ]);

    // Raised sidewalk apron beneath the arterial
    const sidewalk = new THREE.Mesh(
      createRoadRibbonGeometry(curve, totalWidth + 1.5, 36, 0.04),
      this.sidewalkMat
    );
    sidewalk.receiveShadow = true;
    this.scene.add(sidewalk);

    if (withMedian) {
      // Authentic divided dual carriageway (two clean lanes + raised median divider)
      const laneW = (totalWidth - 0.38) * 0.5;
      const laneOffset = laneW * 0.5 + 0.19;
      for (const side of [-1, 1]) {
        const s0 = rayPoint(dir, startDist, side * laneOffset);
        const s1 = rayPoint(dir, (startDist + endDist) * 0.5, side * laneOffset);
        const s2 = rayPoint(dir, endDist, side * laneOffset);
        const laneCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s0[0], 0, s0[1]),
          new THREE.Vector3(s1[0], 0, s1[1]),
          new THREE.Vector3(s2[0], 0, s2[1]),
        ]);
        const laneMesh = new THREE.Mesh(
          createRoadRibbonGeometry(laneCurve, laneW, 36, 0.085),
          this.majorRoadMat
        );
        laneMesh.receiveShadow = true;
        this.scene.add(laneMesh);
      }

      // Raised center median strip starting slightly outside the rotary flare
      const mStart = rayPoint(dir, startDist + 1.0);
      const mEnd = rayPoint(dir, endDist);
      const medLen = Math.hypot(mEnd[0] - mStart[0], mEnd[1] - mStart[1]);
      const median = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, medLen), this.medianMat);
      median.position.set((mStart[0] + mEnd[0]) * 0.5, 0.09, (mStart[1] + mEnd[1]) * 0.5);
      median.rotation.y = Math.atan2(dir[0], dir[1]);
      median.castShadow = !this.isSoftwareGl;
      median.receiveShadow = true;
      this.scene.add(median);
    } else {
      const roadMesh = new THREE.Mesh(
        createRoadRibbonGeometry(curve, totalWidth, 36, 0.08),
        this.majorRoadMat
      );
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);
    }

    this.registerRoadExclusion(curve, totalWidth * 0.5 + 1.1, 24);
    return curve;
  }

  private addLocalStreet(points: [number, number][], width = 1.05) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, z]) => new THREE.Vector3(x, 0, z))
    );
    // Clean Google-Maps-style cool-grey casing border underneath crisp white road
    const casing = new THREE.Mesh(
      createRoadRibbonGeometry(curve, width + 0.24, 24, 0.05),
      this.localRoadEdgeMat
    );
    casing.receiveShadow = true;
    this.scene.add(casing);

    const surface = new THREE.Mesh(
      createRoadRibbonGeometry(curve, width, 24, 0.065),
      this.localRoadMat
    );
    surface.receiveShadow = true;
    this.scene.add(surface);

    this.registerRoadExclusion(curve, width * 0.5 + 0.65, 16);
  }

  private buildFiveWayRoadNetwork() {
    // Extended ground plane blending seamlessly into horizon fog
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // ========================================================================
    // 5 MAJOR ROADS RADIATING CLEANLY FROM THE OUTER EDGE OF KOTECHA CHOWK!
    // Starting at r = 3.1 so ZERO roads ever cut across the circular island.
    // ========================================================================
    const kalawadNE = this.addDividedArterial(DIR_KALAWAD_NE, 3.05, 44, 3.4, true);
    const kalawadSW = this.addDividedArterial(DIR_KALAWAD_SW, 3.05, 42, 3.4, true);
    const nirmalaRd = this.addDividedArterial(DIR_NIRMALA_NNW, 3.05, 36, 2.0, false);
    const pduRd = this.addDividedArterial(DIR_PDU_SSE, 3.05, 36, 2.0, false);
    const universityRd = this.addDividedArterial(DIR_UNIV_WSW, 3.05, 38, 2.1, false);

    this.trafficCurves.push(kalawadNE, kalawadSW, nirmalaRd, pduRd, universityRd);

    // ========================================================================
    // EXACT SECONDARY STREET GRID FROM THE GOOGLE MAPS REFERENCE
    // ========================================================================

    // 1. Limbudiwadi Main Rd (branches NNW off Kalawad Rd NE after JH Bhalodiya College)
    const [limStartX, limStartZ] = kalawadNEPoint(16.2, 1.5);
    this.addLocalStreet(
      [
        [limStartX, limStartZ],
        [limStartX - 6.8, limStartZ - 11.5],
        [limStartX - 13.0, limStartZ - 22.0],
      ],
      1.35
    );

    // 2. Kailash Nagar inner cross lane behind Nita's Salon (between Nirmala Rd & Limbudiwadi Rd)
    const [knW_X, knW_Z] = rayPoint(DIR_NIRMALA_NNW, 10.2, 0);
    const [knE_X, knE_Z] = kalawadNEPoint(12.2, 10.6);
    this.addLocalStreet(
      [
        [knW_X, knW_Z],
        [(knW_X + knE_X) * 0.5, (knW_Z + knE_Z) * 0.5],
        [knE_X, knE_Z],
      ],
      1.0
    );

    // 3. Street Number 1 (NW running WSW across Nirmala Convent Rd above M.V.M. College)
    const [sn1C_X, sn1C_Z] = rayPoint(DIR_NIRMALA_NNW, 17.5, 0);
    this.addLocalStreet(
      [
        [sn1C_X - 24, sn1C_Z + 6.5],
        [sn1C_X, sn1C_Z],
        [sn1C_X + 14, sn1C_Z - 3.8],
      ],
      1.15
    );

    // 4. Jalaram-1 Street Number-1 (west of Nirmala Convent Rd crossing University Rd)
    const [jalS_X, jalS_Z] = rayPoint(DIR_UNIV_WSW, 12.2, 0);
    this.addLocalStreet(
      [
        [jalS_X + 2.8, jalS_Z + 8.5],
        [jalS_X, jalS_Z],
        [jalS_X - 4.8, jalS_Z - 16.0],
      ],
      1.05
    );

    // 5. SE Grid off Kalawad Rd NE: Street No. 3, Street No. 2, Street No. 1, Akshar Marg
    for (const [along, w] of [
      [14.2, 1.05], // Street Number 3
      [20.2, 1.0],  // Street Number 2
      [24.4, 1.0],  // Street Number 1
      [28.6, 1.25], // Akshar Marg
    ] as [number, number][]) {
      const [sx, sz] = kalawadNEPoint(along, -1.5);
      this.addLocalStreet(
        [
          [sx, sz],
          [sx + 6.4, sz + 11.2],
          [sx + 13.0, sz + 22.8],
        ],
        w
      );
    }

    // 6. Amin Marg (Diagonal SE arterial crossing Akshar Chowk & Patel Bhel Chowk)
    const aminCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.5, 0, 27.5),
      new THREE.Vector3(16.8, 0, 19.6),
      new THREE.Vector3(27.5, 0, 11.8),
      new THREE.Vector3(38.5, 0, 3.8),
    ]);
    const aminSidewalk = new THREE.Mesh(
      createRoadRibbonGeometry(aminCurve, 3.0, 36, 0.04),
      this.sidewalkMat
    );
    aminSidewalk.receiveShadow = true;
    this.scene.add(aminSidewalk);

    const aminRoad = new THREE.Mesh(
      createRoadRibbonGeometry(aminCurve, 2.0, 36, 0.08),
      this.majorRoadMat
    );
    aminRoad.receiveShadow = true;
    this.scene.add(aminRoad);
    this.registerRoadExclusion(aminCurve, 1.7, 22);

    // 7. Street Number 4 & Street No. 5 (connecting Kalawad SW -> Pandit Dindayal Rd -> SE grid)
    const [st4W_X, st4W_Z] = rayPoint(DIR_KALAWAD_SW, 16.5, 6.2);
    const [st4M_X, st4M_Z] = rayPoint(DIR_PDU_SSE, 12.2, 0);
    const [st4E_X, st4E_Z] = [14.5, 13.2];
    this.addLocalStreet(
      [
        [st4W_X, st4W_Z],
        [st4M_X, st4M_Z],
        [st4E_X, st4E_Z],
      ],
      1.1
    );

    // Mid connector parallel to Kalawad NE on SE side (south of Nita's opposite commercial block)
    const [se1X, se1Z] = rayPoint(DIR_PDU_SSE, 7.6, 0);
    const [se2X, se2Z] = kalawadNEPoint(24.0, -7.8);
    this.addLocalStreet(
      [
        [se1X, se1Z],
        [(se1X + se2X) * 0.5, (se1Z + se2Z) * 0.5],
        [se2X, se2Z],
      ],
      1.0
    );
  }

  private buildKotechaRoundabout() {
    // PROPER PERFECTLY CIRCULAR ("GOR") 5-WAY KOTECHA CHOWK ROUNDABOUT + IAF FIGHTER JET
    const group = new THREE.Group();
    group.position.set(CX, 0, CZ);

    // 1. Wide outer circular sidewalk rim framing the rotary
    const outerCurb = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_OUTER_R + 0.35, ROUNDABOUT_OUTER_R + 0.42, 0.09, 56),
      this.sidewalkMat
    );
    outerCurb.position.y = 0.045;
    outerCurb.receiveShadow = true;
    group.add(outerCurb);

    // 2. Crisp circular paved rotary carriageway with circular dashed lane texture
    const rotaryDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_OUTER_R, ROUNDABOUT_OUTER_R, 0.12, 64),
      this.roundaboutMat
    );
    rotaryDisk.position.y = 0.06;
    rotaryDisk.receiveShadow = true;
    group.add(rotaryDisk);

    // 3. Raised white travertine circular island curb (crisp "gor" ring)
    const islandCurb = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_INNER_R, ROUNDABOUT_INNER_R + 0.1, 0.28, 48),
      this.heroStoneMat
    );
    islandCurb.position.y = 0.16;
    islandCurb.castShadow = true;
    islandCurb.receiveShadow = true;
    group.add(islandCurb);

    // 4. Manicured circular green garden island
    const islandLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_INNER_R - 0.16, ROUNDABOUT_INNER_R - 0.12, 0.31, 44),
      this.parkMat
    );
    islandLawn.position.y = 0.18;
    islandLawn.receiveShadow = true;
    group.add(islandLawn);

    // Decorative circular brass/stone inner path ring + 8 trimmed garden shrubs
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc9b174,
      roughness: 0.24,
      metalness: 0.86,
    });
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(ROUNDABOUT_INNER_R - 0.34, 0.035, 10, 48),
      brassMat
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.345;
    group.add(innerRing);

    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x5c7d48, roughness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), shrubMat);
      shrub.position.set(Math.cos(a) * 1.18, 0.4, Math.sin(a) * 1.18);
      shrub.scale.set(1.1, 0.72, 1.1);
      group.add(shrub);
    }

    // 5. Stepped Stone Monument Pedestal + Steel Pylon + Real IAF Fighter Jet Airplane
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x3b423c,
      roughness: 0.42,
      metalness: 0.65,
    });
    const jetBodyMat = new THREE.MeshStandardMaterial({
      color: 0x6f7a6c,
      roughness: 0.34,
      metalness: 0.56,
    });
    const jetTrimMat = new THREE.MeshStandardMaterial({
      color: 0x4b5449,
      roughness: 0.44,
      metalness: 0.48,
    });
    const nozzleMat = new THREE.MeshStandardMaterial({
      color: 0x262926,
      roughness: 0.32,
      metalness: 0.78,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x1c2c38,
      roughness: 0.12,
      metalness: 0.84,
    });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xff9933, roughness: 0.42 });
    const whiteMarkMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.42 });
    const greenMarkMat = new THREE.MeshStandardMaterial({ color: 0x138808, roughness: 0.42 });

    const baseStep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.68, 0.2, 28),
      this.heroStoneMat
    );
    baseStep.position.y = 0.4;
    baseStep.castShadow = true;
    baseStep.receiveShadow = true;
    group.add(baseStep);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 0.62, 22),
      this.heroStoneMat
    );
    plinth.position.y = 0.78;
    plinth.castShadow = true;
    group.add(plinth);

    const plaqueBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.38, 0.1, 22),
      brassMat
    );
    plaqueBand.position.y = 0.76;
    group.add(plaqueBand);

    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.22), pylonMat);
    pylon.position.set(0.06, 1.28, -0.04);
    pylon.rotation.z = -0.18;
    pylon.castShadow = true;
    group.add(pylon);

    // Multi-part IAF Fighter Jet (nose pointing +Z locally)
    const jet = new THREE.Group();
    jet.position.set(0.08, 1.72, -0.05);
    jet.rotation.order = 'YXZ';
    jet.rotation.y = KNE_ROT_Y + Math.PI / 2;
    jet.rotation.x = -0.35; // Pitched nose-up in dramatic climb
    jet.rotation.z = -0.14; // Subtle banking roll
    jet.scale.setScalar(1.12);

    const fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.155, 1.48, 18),
      jetBodyMat
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.castShadow = true;
    jet.add(fuselage);

    const nose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.125, 0.44, 18),
      jetBodyMat
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.96;
    nose.castShadow = true;
    jet.add(nose);

    const intakeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.074, 0.014, 10, 18),
      nozzleMat
    );
    intakeRing.position.z = 1.18;
    jet.add(intakeRing);

    const radomeSpike = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.26, 14),
      jetTrimMat
    );
    radomeSpike.rotation.x = Math.PI / 2;
    radomeSpike.position.z = 1.28;
    jet.add(radomeSpike);

    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.105, 0.24, 16),
      nozzleMat
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.z = -0.85;
    jet.add(exhaust);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), canopyMat);
    canopy.scale.set(0.84, 0.72, 2.4);
    canopy.position.set(0, 0.125, 0.44);
    jet.add(canopy);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.82), jetTrimMat);
    spine.position.set(0, 0.125, -0.18);
    jet.add(spine);

    // Swept Delta Main Wings (explicit positive-winding right & left shapes)
    const rightWingShape = new THREE.Shape();
    rightWingShape.moveTo(0.11, 0.34);
    rightWingShape.lineTo(0.94, -0.26);
    rightWingShape.lineTo(0.94, -0.44);
    rightWingShape.lineTo(0.11, -0.48);
    rightWingShape.closePath();

    const leftWingShape = new THREE.Shape();
    leftWingShape.moveTo(-0.11, 0.34);
    leftWingShape.lineTo(-0.11, -0.48);
    leftWingShape.lineTo(-0.94, -0.44);
    leftWingShape.lineTo(-0.94, -0.26);
    leftWingShape.closePath();

    const wingExtrudeOpts = {
      depth: 0.042,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    };

    const rightWingGeo = new THREE.ExtrudeGeometry(rightWingShape, wingExtrudeOpts);
    rightWingGeo.rotateX(Math.PI / 2);
    const rightWing = new THREE.Mesh(rightWingGeo, jetBodyMat);
    rightWing.position.y = 0.02;
    rightWing.castShadow = true;
    jet.add(rightWing);

    const leftWingGeo = new THREE.ExtrudeGeometry(leftWingShape, wingExtrudeOpts);
    leftWingGeo.rotateX(Math.PI / 2);
    const leftWing = new THREE.Mesh(leftWingGeo, jetBodyMat);
    leftWing.position.y = 0.02;
    leftWing.castShadow = true;
    jet.add(leftWing);

    // Indian Air Force Tricolor Roundels on both upper wings
    for (const side of [-1, 1]) {
      const rx = side * 0.56;
      const rz = -0.24;
      const outerDisc = new THREE.Mesh(new THREE.CircleGeometry(0.105, 20), saffronMat);
      outerDisc.rotation.x = -Math.PI / 2;
      outerDisc.position.set(rx, 0.036, rz);

      const midDisc = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), whiteMarkMat);
      midDisc.rotation.x = -Math.PI / 2;
      midDisc.position.set(rx, 0.039, rz);

      const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), greenMarkMat);
      innerDisc.rotation.x = -Math.PI / 2;
      innerDisc.position.set(rx, 0.042, rz);

      jet.add(outerDisc, midDisc, innerDisc);
    }

    // Swept Rear Horizontal Tailplanes
    const rightTailShape = new THREE.Shape();
    rightTailShape.moveTo(0.09, -0.56);
    rightTailShape.lineTo(0.46, -0.82);
    rightTailShape.lineTo(0.46, -0.92);
    rightTailShape.lineTo(0.09, -0.86);
    rightTailShape.closePath();

    const leftTailShape = new THREE.Shape();
    leftTailShape.moveTo(-0.09, -0.56);
    leftTailShape.lineTo(-0.09, -0.86);
    leftTailShape.lineTo(-0.46, -0.92);
    leftTailShape.lineTo(-0.46, -0.82);
    leftTailShape.closePath();

    const tailOpts = { depth: 0.028, bevelEnabled: false };
    const rTailGeo = new THREE.ExtrudeGeometry(rightTailShape, tailOpts);
    rTailGeo.rotateX(Math.PI / 2);
    const rightTail = new THREE.Mesh(rTailGeo, jetTrimMat);
    rightTail.position.y = 0.02;
    jet.add(rightTail);

    const lTailGeo = new THREE.ExtrudeGeometry(leftTailShape, tailOpts);
    lTailGeo.rotateX(Math.PI / 2);
    const leftTail = new THREE.Mesh(lTailGeo, jetTrimMat);
    leftTail.position.y = 0.02;
    jet.add(leftTail);

    // Tall Swept Vertical Tail Fin + Tricolor Fin Flash at rear (-Z)
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.34, 0.08);
    finShape.lineTo(-0.76, 0.62);
    finShape.lineTo(-0.92, 0.62);
    finShape.lineTo(-0.84, 0.08);
    finShape.closePath();

    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 1,
    });
    finGeo.translate(0, 0, -0.019);
    finGeo.rotateY(-Math.PI / 2);

    const tailFin = new THREE.Mesh(finGeo, jetBodyMat);
    tailFin.castShadow = true;
    jet.add(tailFin);

    const finStripes: [THREE.Material, number][] = [
      [saffronMat, -0.7],
      [whiteMarkMat, -0.75],
      [greenMarkMat, -0.8],
    ];
    for (const [mat, zOff] of finStripes) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.14, 0.045), mat);
      stripe.position.set(0, 0.36, zOff);
      jet.add(stripe);
    }

    // Twin under-wing pods
    for (const side of [-1, 1]) {
      const podGroup = new THREE.Group();
      podGroup.position.set(side * 0.44, -0.06, -0.18);
      const podBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.56, 10),
        jetTrimMat
      );
      podBody.rotation.x = Math.PI / 2;
      podGroup.add(podBody);
      const podTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 10), nozzleMat);
      podTip.rotation.x = Math.PI / 2;
      podTip.position.z = 0.33;
      podGroup.add(podTip);
      jet.add(podGroup);
    }

    group.add(jet);

    // Click proxy
    const hitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_OUTER_R, ROUNDABOUT_OUTER_R, 2.6, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 1.3;
    hitProxy.userData.landmarkId = 'kotecha-circle' as MapLandmarkId;
    group.add(hitProxy);
    this.clickables.push(hitProxy);

    this.scene.add(group);
  }

  private buildNitasHeroBuilding() {
    // HERO SUBJECT: Nita's Building — NW side of Kalawad Rd NE, right near Kotecha Chowk
    const group = new THREE.Group();
    group.position.set(NITAS_POS[0], 0, NITAS_POS[1]);
    group.rotation.y = KNE_ROT_Y;

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc9b174,
      roughness: 0.22,
      metalness: 0.9,
    });

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 4.3),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.03;
    group.add(shadowPlane);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 3.0), this.heroStoneMat);
    plinth.position.y = 0.13;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const frontStep = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.48), this.heroStoneMat);
    frontStep.position.set(0, 0.07, 1.68);
    frontStep.receiveShadow = true;
    group.add(frontStep);

    const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.5, 2.68), this.heroStoneMat);
    groundFloor.position.y = 1.01;
    groundFloor.castShadow = true;
    groundFloor.receiveShadow = true;
    group.add(groundFloor);

    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.28, 2.46), this.heroStoneMat);
    upperFloor.position.y = 2.4;
    upperFloor.castShadow = true;
    upperFloor.receiveShadow = true;
    group.add(upperFloor);

    const midCornice = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.14, 2.9), brassMat);
    midCornice.position.y = 1.76;
    midCornice.castShadow = true;
    group.add(midCornice);

    const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.22, 2.66), this.heroAccentMat);
    roofParapet.position.y = 3.14;
    roofParapet.castShadow = true;
    group.add(roofParapet);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.08, 2.74), brassMat);
    roofCap.position.y = 3.28;
    group.add(roofCap);

    for (const x of [-1.12, 0, 1.12]) {
      const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.06, 0.1), this.heroWindowMat);
      lowerWin.position.set(x, 0.88, 1.34);
      group.add(lowerWin);

      const upperWin = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.8, 0.1), this.heroWindowMat);
      upperWin.position.set(x, 2.4, 1.23);
      group.add(upperWin);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.16), brassMat);
      frame.position.set(x, 1.44, 1.35);
      group.add(frame);
    }

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.66), this.heroAccentMat);
    canopy.position.set(0, 1.6, 1.6);
    canopy.castShadow = true;
    group.add(canopy);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.54, 0.12), this.salonSignMat);
    signBoard.position.set(0, 2.06, 1.36);
    group.add(signBoard);

    for (const x of [-1.2, 1.2]) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), this.parkMat);
      bush.position.set(x, 3.44, 0.82);
      bush.scale.set(1.12, 0.78, 1.0);
      group.add(bush);
    }

    // Parcel highlight border (stays cleanly inside Nita's Building plot)
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-2.3, -1.7);
    frameShape.lineTo(2.3, -1.7);
    frameShape.lineTo(2.3, 1.7);
    frameShape.lineTo(-2.3, 1.7);
    frameShape.closePath();

    const holePath = new THREE.Path();
    holePath.moveTo(-2.14, -1.54);
    holePath.lineTo(-2.14, 1.54);
    holePath.lineTo(2.14, 1.54);
    holePath.lineTo(2.14, -1.54);
    holePath.closePath();
    frameShape.holes.push(holePath);

    this.beaconFrameMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(frameShape),
      new THREE.MeshBasicMaterial({
        color: 0xd93829,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    this.beaconFrameMesh.rotation.x = -Math.PI / 2;
    this.beaconFrameMesh.position.y = 0.08;
    group.add(this.beaconFrameMesh);

    // Sculpted 3D Google-inspired Crimson Location Pin above Nita's Building
    this.floatingPinGroup = new THREE.Group();
    this.floatingPinGroup.position.set(0, 4.65, 0);

    const pinOuter = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 24), this.heroPinMat);
    pinOuter.scale.set(1, 1, 0.45);
    pinOuter.castShadow = true;
    this.floatingPinGroup.add(pinOuter);

    const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.82, 20), this.heroPinMat);
    pinTip.rotation.x = Math.PI;
    pinTip.position.y = -0.74;
    pinTip.scale.set(1, 1, 0.5);
    this.floatingPinGroup.add(pinTip);

    const pinCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.66, 20),
      this.heroStoneMat
    );
    pinCore.rotation.x = Math.PI / 2;
    this.floatingPinGroup.add(pinCore);

    group.add(this.floatingPinGroup);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 5.8, 3.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 2.9;
    hitProxy.userData.landmarkId = 'nitas' as MapLandmarkId;
    group.add(hitProxy);
    this.clickables.push(hitProxy);

    this.scene.add(group);
  }

  private buildCollegesCampus() {
    // 1. JH Bhalodiya Mahila Arts & Commerce College (NE behind Nita's Salon, with iconic octagonal hall)
    const bGroup = new THREE.Group();
    bGroup.position.set(COLLEGE_POS[0], 0, COLLEGE_POS[1]);
    bGroup.rotation.y = KNE_ROT_Y;

    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.3, 2.4), this.buildingCommMat);
    mainWing.position.y = 1.15;
    mainWing.castShadow = true;
    mainWing.receiveShadow = true;
    bGroup.add(mainWing);

    const sideWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.9, 3.4), this.buildingResMat);
    sideWing.position.set(1.6, 0.95, -2.0);
    sideWing.castShadow = true;
    sideWing.receiveShadow = true;
    bGroup.add(sideWing);

    // Distinctive octagonal hall visible right behind JH Bhalodiya College in Google Maps!
    const octaHall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.5, 2.6, 8),
      this.buildingResMat
    );
    octaHall.position.set(-1.6, 1.3, -3.2);
    octaHall.castShadow = true;
    octaHall.receiveShadow = true;
    bGroup.add(octaHall);

    const octaCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.45, 0.35, 8),
      this.buildingRoofMat
    );
    octaCap.position.set(-1.6, 2.75, -3.2);
    bGroup.add(octaCap);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 3.4, 6.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, 1.7, -1.4);
    hitProxy.userData.landmarkId = 'bhalodiya-college' as MapLandmarkId;
    bGroup.add(hitProxy);
    this.clickables.push(hitProxy);

    this.scene.add(bGroup);

    // 2. M. V. M. College (east of Nirmala Convent Rd)
    const mGroup = new THREE.Group();
    mGroup.position.set(MVM_POS[0], 0, MVM_POS[1]);
    mGroup.rotation.y = Math.atan2(DIR_NIRMALA_NNW[0], DIR_NIRMALA_NNW[1]);

    const mMain = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 2.4), this.buildingResMat);
    mMain.position.y = 1.1;
    mMain.castShadow = true;
    mMain.receiveShadow = true;
    mGroup.add(mMain);

    const mRoof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 2.1), this.buildingRoofMat);
    mRoof.position.y = 2.3;
    mGroup.add(mRoof);
    this.scene.add(mGroup);
  }

  private buildHonestAndTitanPlaza() {
    // Honest Restaurant & Titan World commercial frontage on SE side of Kalawad Rd SW (SH 23)
    const group = new THREE.Group();
    group.position.set(HONEST_POS[0], 0, HONEST_POS[1]);
    group.rotation.y = KSW_ROT_Y;

    const honestBlock = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.1, 2.4), this.buildingCommMat);
    honestBlock.position.set(0.9, 1.05, 0);
    honestBlock.castShadow = true;
    honestBlock.receiveShadow = true;
    group.add(honestBlock);

    const titanBlock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.85, 2.2), this.buildingResMat);
    titanBlock.position.set(-2.6, 0.925, 0.2);
    titanBlock.castShadow = true;
    titanBlock.receiveShadow = true;
    group.add(titanBlock);

    // Subtle warm terracotta hospitality awning on Honest Restaurant
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.14, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xd97336, roughness: 0.45 })
    );
    awning.position.set(0.9, 1.38, -1.35);
    group.add(awning);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 2.8, 3.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(-0.6, 1.4, 0);
    hitProxy.userData.landmarkId = 'honest-plaza' as MapLandmarkId;
    group.add(hitProxy);
    this.clickables.push(hitProxy);

    this.scene.add(group);
  }

  private buildUrbanNeighborhoodBlocks() {
    // Dense, crisp Rajkot urban footprints matching the Google Maps blocks (both residential grey & cream commercial)
    type BlockDef = { x: number; z: number; w: number; h: number; d: number; rot: number; comm?: boolean };
    const candidates: BlockDef[] = [];

    // Helper to add aligned block rows cleanly
    const pushKalawadNE = (along: number, offNW: number, w: number, h: number, d: number, comm = false) => {
      const [x, z] = kalawadNEPoint(along, offNW);
      candidates.push({ x, z, w, h, d, rot: KNE_ROT_Y, comm });
    };

    // 1. Commercial row along Kalawad Rd NE (adjacent to Nita's Salon & across the road!)
    pushKalawadNE(12.2, 4.6, 3.2, 2.8, 2.4, true); // Hotel KK / Commercial block adjacent to Nita's
    pushKalawadNE(19.6, 4.6, 3.4, 2.2, 2.5, true);
    pushKalawadNE(24.8, 4.6, 3.1, 2.0, 2.4, false);
    pushKalawadNE(30.0, 4.6, 3.2, 2.4, 2.5, false);

    // Prominent large cream commercial blocks directly across Kalawad Rd SE from Kotecha Chowk & Nita's Salon!
    pushKalawadNE(5.8, -5.2, 4.2, 2.3, 3.4, true);
    pushKalawadNE(10.8, -4.8, 3.0, 2.0, 2.6, true);
    pushKalawadNE(17.4, -5.0, 3.6, 2.5, 2.8, true);
    pushKalawadNE(22.4, -4.9, 2.8, 1.9, 2.4, true);
    pushKalawadNE(26.6, -4.9, 2.8, 2.2, 2.4, false);
    pushKalawadNE(32.5, -5.0, 3.2, 2.0, 2.5, true);

    // 2. SE Residential grid between Street No. 3, 2, 1, Akshar Marg & Amin Marg
    for (const [along, off, w, h, d, comm] of [
      [10.2, -11.4, 3.2, 2.1, 2.6, false],
      [14.8, -11.4, 3.0, 1.9, 2.5, false],
      [19.2, -11.2, 2.8, 2.3, 2.4, true],
      [23.6, -11.2, 2.8, 1.8, 2.3, false],
      [28.0, -11.2, 2.9, 2.0, 2.4, false],
      [13.0, -17.2, 3.1, 2.2, 2.5, true],
      [17.8, -17.2, 3.0, 1.9, 2.4, false],
      [22.4, -17.0, 3.2, 2.1, 2.5, false],
      [27.2, -16.8, 2.9, 2.4, 2.4, true],
    ] as [number, number, number, number, number, boolean][]) {
      pushKalawadNE(along, off, w, h, d, comm);
    }

    // 3. NW Sector between Nirmala Convent Rd & University Rd (west of Kotecha Chowk)
    const nirmalaRot = Math.atan2(DIR_NIRMALA_NNW[0], DIR_NIRMALA_NNW[1]);
    for (const [d, p, w, h, dep, comm] of [
      [6.2, 4.4, 3.0, 1.9, 2.4, true],
      [10.8, 4.6, 2.8, 2.2, 2.3, false],
      [14.8, 4.8, 3.0, 1.8, 2.4, false],
      [6.8, 9.6, 2.8, 2.0, 2.3, false],
      [11.4, 9.8, 2.9, 2.3, 2.4, false],
      [15.4, 10.2, 3.0, 1.7, 2.4, false],
      [7.2, 15.8, 3.1, 2.1, 2.5, true],
      [12.2, 16.2, 2.8, 1.9, 2.3, false],
    ] as [number, number, number, number, number, boolean][]) {
      const [x, z] = rayPoint(DIR_NIRMALA_NNW, d, p);
      candidates.push({ x, z, w, h, d: dep, rot: nirmalaRot, comm });
    }

    // 4. SW Sector between University Rd & Kalawad Rd SW + south of Kalawad SW
    for (const [d, p, w, h, dep, comm] of [
      [10.8, -3.6, 2.8, 1.9, 2.2, true],
      [15.8, -3.8, 3.0, 2.1, 2.3, false],
      [20.8, -4.0, 2.9, 1.8, 2.2, false],
      [14.8, 4.8, 3.1, 2.2, 2.4, true],
      [19.8, 4.8, 2.9, 1.9, 2.3, false],
      [10.5, 10.6, 3.0, 2.0, 2.4, false],
      [15.5, 10.8, 2.8, 2.3, 2.2, false],
    ] as [number, number, number, number, number, boolean][]) {
      const [x, z] = rayPoint(DIR_KALAWAD_SW, d, p);
      candidates.push({ x, z, w, h, d: dep, rot: KSW_ROT_Y, comm });
    }

    // 5. South Sector flanking Pandit Dindayal Upadhyay Rd
    const pduRot = Math.atan2(DIR_PDU_SSE[0], DIR_PDU_SSE[1]);
    for (const [d, p, w, h, dep, comm] of [
      [8.4, -4.6, 3.0, 2.0, 2.5, true],
      [14.8, -4.6, 2.9, 2.2, 2.4, false],
      [19.5, -4.6, 3.0, 1.8, 2.4, false],
      [15.6, 4.6, 2.9, 2.1, 2.4, false],
      [20.4, 4.6, 3.1, 1.9, 2.4, false],
    ] as [number, number, number, number, number, boolean][]) {
      const [x, z] = rayPoint(DIR_PDU_SSE, d, p);
      candidates.push({ x, z, w, h, d: dep, rot: pduRot, comm });
    }

    // Filter mathematically so ZERO blocks ever touch ANY road or roundabout
    const resBlocks: BlockDef[] = [];
    const commBlocks: BlockDef[] = [];
    for (const b of candidates) {
      const radius = Math.hypot(b.w * 0.5, b.d * 0.5) + 0.15;
      if (this.isClearOfRoadsAndLandmarks(b.x, b.z, radius)) {
        if (b.comm) commBlocks.push(b);
        else resBlocks.push(b);
      }
    }

    const buildInstancedSet = (list: BlockDef[], mat: THREE.MeshStandardMaterial) => {
      if (list.length === 0) return;
      const bodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
      const roofInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.88, 0.12, 0.88),
        this.buildingRoofMat,
        list.length
      );
      bodyInst.castShadow = !this.isSoftwareGl;
      bodyInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();

      list.forEach((b, idx) => {
        dummy.position.set(b.x, b.h * 0.5, b.z);
        dummy.rotation.set(0, b.rot, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bodyInst.setMatrixAt(idx, dummy.matrix);

        const shade = 0.93 + ((idx * 29) % 12) * 0.01;
        tint.setRGB(shade, shade, shade);
        bodyInst.setColorAt(idx, tint);

        dummy.position.set(b.x, b.h + 0.06, b.z);
        dummy.scale.set(b.w, 1, b.d);
        dummy.updateMatrix();
        roofInst.setMatrixAt(idx, dummy.matrix);
      });

      bodyInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      bodyInst.computeBoundingSphere();
      roofInst.instanceMatrix.needsUpdate = true;
      roofInst.computeBoundingSphere();

      this.scene.add(bodyInst, roofInst);
    };

    buildInstancedSet(resBlocks, this.buildingResMat);
    buildInstancedSet(commBlocks, this.buildingCommMat);
  }

  private buildInstancedTrees() {
    const rawTrees: [number, number, number][] = [
      [...kalawadNEPoint(4.8, 3.8), 0.82] as [number, number, number],
      [...kalawadNEPoint(10.0, 3.9), 0.85] as [number, number, number],
      [...kalawadNEPoint(14.5, 4.1), 0.88] as [number, number, number],
      [...kalawadNEPoint(17.5, 4.1), 0.85] as [number, number, number],
      [...kalawadNEPoint(8.2, -3.7), 0.84] as [number, number, number],
      [...kalawadNEPoint(13.2, -3.8), 0.88] as [number, number, number],
      [...kalawadNEPoint(20.0, -3.8), 0.86] as [number, number, number],
      [...rayPoint(DIR_NIRMALA_NNW, 8.2, -3.1), 0.84] as [number, number, number],
      [...rayPoint(DIR_NIRMALA_NNW, 13.5, 2.8), 0.88] as [number, number, number],
      [...rayPoint(DIR_PDU_SSE, 9.6, 2.8), 0.86] as [number, number, number],
      [...rayPoint(DIR_PDU_SSE, 15.2, -2.8), 0.9] as [number, number, number],
      [...rayPoint(DIR_KALAWAD_SW, 7.6, -3.6), 0.85] as [number, number, number],
      [...rayPoint(DIR_KALAWAD_SW, 13.4, -3.6), 0.9] as [number, number, number],
      [...rayPoint(DIR_UNIV_WSW, 9.5, -2.9), 0.86] as [number, number, number],
      [...rayPoint(DIR_UNIV_WSW, 16.5, 2.9), 0.9] as [number, number, number],
      [COLLEGE_POS[0] - 3.6, COLLEGE_POS[1] + 0.6, 0.94],
      [COLLEGE_POS[0] + 3.4, COLLEGE_POS[1] - 1.2, 0.92],
    ];

    const validTrees = rawTrees.filter(([x, z]) => this.isClearOfRoadsAndLandmarks(x, z, 0.55));
    if (validTrees.length === 0) return;

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f5843, roughness: 0.92 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x6f8e56, roughness: 0.82 });

    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.1, 0.15, 0.8, 8),
      trunkMat,
      validTrees.length
    );
    const canopies = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.55, 1),
      canopyMat,
      validTrees.length
    );
    canopies.castShadow = !this.isSoftwareGl;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    validTrees.forEach(([x, z, s], i) => {
      dummy.position.set(x, 0.4 * s, z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.02 * s, z);
      dummy.scale.set(s * 1.05, s * 0.92, s * 1.05);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.27 + ((i % 5) - 2) * 0.014, 0.25, 0.44 + (i % 3) * 0.035);
      canopies.setColorAt(i, color);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();

    this.scene.add(trunks, canopies);
  }

  private buildMovingTraffic() {
    const carColors = [0xf7f5ee, 0x394638, 0xc9b174, 0x4b6584, 0xd97336, 0x737b4c];
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x242c2a,
      roughness: 0.22,
      metalness: 0.4,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e201e, roughness: 0.85 });

    const makeCar = (colorHex: number) => {
      const car = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.34,
        metalness: 0.28,
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.96), bodyMat);
      chassis.position.y = 0.16;
      chassis.castShadow = !this.isSoftwareGl;
      car.add(chassis);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.5), cabinMat);
      cabin.position.set(0, 0.31, -0.04);
      car.add(cabin);

      const axleF = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.16), wheelMat);
      axleF.position.set(0, 0.07, 0.28);
      const axleR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.16), wheelMat);
      axleR.position.set(0, 0.07, -0.28);
      car.add(axleF, axleR);
      this.scene.add(car);
      return car;
    };

    // 1. Two miniature cars smoothly looping around the circular Kotecha Chowk rotary!
    this.vehicles.push(
      {
        group: makeCar(carColors[0]),
        mode: 'orbit',
        t: 0.15,
        speed: 0.52,
        laneOffset: 0,
        orbitRadius: 2.38,
      },
      {
        group: makeCar(carColors[2]),
        mode: 'orbit',
        t: 0.65,
        speed: 0.48,
        laneOffset: 0,
        orbitRadius: 2.86,
      }
    );

    // 2. Cars gliding along the 5 radiating avenues (strictly outside the roundabout edge)
    const [kNE, kSW, nirmala, pdu, univ] = this.trafficCurves;
    const curveConfigs = [
      { curve: kNE, t: 0.18, speed: 0.045, laneOffset: 0.92 },
      { curve: kNE, t: 0.78, speed: -0.042, laneOffset: -0.92 },
      { curve: kSW, t: 0.35, speed: 0.044, laneOffset: 0.92 },
      { curve: nirmala, t: 0.42, speed: -0.04, laneOffset: -0.45 },
      { curve: pdu, t: 0.32, speed: 0.038, laneOffset: 0.45 },
      { curve: univ, t: 0.55, speed: 0.04, laneOffset: 0.48 },
    ];

    curveConfigs.forEach((cfg, idx) => {
      this.vehicles.push({
        group: makeCar(carColors[(idx + 1) % carColors.length]),
        mode: 'curve',
        curve: cfg.curve,
        t: cfg.t,
        speed: cfg.speed,
        laneOffset: cfg.laneOffset,
      });
    });
  }

  private buildFloatingLabels() {
    const [kNELabelX, kNELabelZ] = kalawadNEPoint(21.0, 0);
    const [nirmalaLabelX, nirmalaLabelZ] = rayPoint(DIR_NIRMALA_NNW, 11.2, 0);
    const [pduLabelX, pduLabelZ] = rayPoint(DIR_PDU_SSE, 11.5, 0);
    const [univLabelX, univLabelZ] = rayPoint(DIR_UNIV_WSW, 13.5, 0);

    const labelSpecs: {
      text: string;
      subtext?: string;
      pos: [number, number, number];
      scale: [number, number];
      variant: 'hero' | 'landmark' | 'road';
    }[] = [
      {
        text: 'NITA’S SALON',
        subtext: 'Nita’s Building · Kotecha Cir',
        pos: [NITAS_POS[0], 6.25, NITAS_POS[1]],
        scale: [5.5, 1.54],
        variant: 'hero',
      },
      {
        text: 'Kotecha Chowk',
        subtext: 'Fighter Jet Circle · SH 23',
        pos: [CX, 3.35, CZ],
        scale: [4.2, 1.18],
        variant: 'landmark',
      },
      {
        text: 'JH Bhalodiya College',
        pos: [COLLEGE_POS[0], 3.7, COLLEGE_POS[1]],
        scale: [4.2, 1.14],
        variant: 'landmark',
      },
      {
        text: 'Honest Restaurant',
        subtext: 'Near Titan World',
        pos: [HONEST_POS[0], 3.25, HONEST_POS[1]],
        scale: [4.0, 1.12],
        variant: 'landmark',
      },
      {
        text: 'Kalawad Rd',
        pos: [kNELabelX, 1.35, kNELabelZ],
        scale: [3.4, 0.95],
        variant: 'road',
      },
      {
        text: 'Nirmala Convent Rd',
        pos: [nirmalaLabelX, 1.35, nirmalaLabelZ],
        scale: [4.0, 0.95],
        variant: 'road',
      },
      {
        text: 'University Rd',
        pos: [univLabelX, 1.35, univLabelZ],
        scale: [3.5, 0.95],
        variant: 'road',
      },
      {
        text: 'Pandit Dindayal Rd',
        pos: [pduLabelX, 1.35, pduLabelZ],
        scale: [4.0, 0.95],
        variant: 'road',
      },
      {
        text: 'Amin Marg',
        pos: [17.8, 1.35, 19.0],
        scale: [3.2, 0.92],
        variant: 'road',
      },
    ];

    for (const spec of labelSpecs) {
      const tex = createFloatingLabelTexture(
        spec.text,
        spec.subtext,
        spec.variant,
        this.isLight
      );
      tex.anisotropy = this.maxAnisotropy;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...spec.pos);
      sprite.scale.set(spec.scale[0], spec.scale[1], 1);
      sprite.renderOrder = spec.variant === 'hero' ? 14 : spec.variant === 'landmark' ? 11 : 9;
      this.scene.add(sprite);
      this.labels.push({
        sprite,
        text: spec.text,
        subtext: spec.subtext,
        variant: spec.variant,
        baseY: spec.pos[1],
      });
    }
  }

  private handleClickPick(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.landmarkId as MapLandmarkId | undefined;
      if (id) {
        this.focusLandmark(id);
        this.onSelectLandmark(id);
      }
    }
  }

  public focusLandmark(id: MapLandmarkId) {
    const lm = RAJKOT_LANDMARKS[id];
    if (!lm) return;
    this.desiredTarget.set(...lm.target);
    this.desiredCameraPos.set(
      lm.target[0] + lm.cameraOffset[0],
      lm.target[1] + lm.cameraOffset[1],
      lm.target[2] + lm.cameraOffset[2]
    );
    this.isCameraTransitioning = true;
  }

  public recenter() {
    this.focusLandmark('nitas');
    this.onSelectLandmark('nitas');
  }

  public setTopView(enable: boolean) {
    const t = this.controls.target;
    this.desiredTarget.copy(t);
    if (enable) {
      this.desiredCameraPos.set(t.x + 0.2, 36.0, t.z + 4.5);
    } else {
      const home = RAJKOT_LANDMARKS.nitas;
      this.desiredTarget.set(...home.target);
      this.desiredCameraPos.set(
        home.target[0] + home.cameraOffset[0],
        home.target[1] + home.cameraOffset[1],
        home.target[2] + home.cameraOffset[2]
      );
    }
    this.isCameraTransitioning = true;
  }

  public zoomBy(factor: number) {
    _vDesiredCam.copy(this.camera.position).sub(this.controls.target);
    const nextDist = THREE.MathUtils.clamp(_vDesiredCam.length() * factor, 10.5, 46);
    _vDesiredCam.normalize().multiplyScalar(nextDist).add(this.controls.target);
    this.desiredTarget.copy(this.controls.target);
    this.desiredCameraPos.copy(_vDesiredCam);
    this.isCameraTransitioning = true;
  }

  public setTheme(isLight: boolean) {
    if (this.isLight === isLight) return;
    this.isLight = isLight;
    const p = isLight ? LIGHT_PALETTE : DARK_PALETTE;

    this.scene.background = new THREE.Color(p.bg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(p.fog);
    }

    this.keyLight.color.setHex(p.sunColor);
    this.keyLight.intensity = p.sunIntensity;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.rimLight.color.setHex(p.rimColor);

    this.groundMat.color.setHex(p.ground);
    this.sidewalkMat.color.setHex(p.sidewalk);
    this.medianMat.color.setHex(p.median);
    this.localRoadMat.color.setHex(p.localRoad);
    this.localRoadEdgeMat.color.setHex(p.localRoadEdge);
    this.parkMat.color.setHex(p.park);
    this.buildingResMat.color.setHex(p.buildingRes);
    this.buildingCommMat.color.setHex(p.buildingComm);
    this.buildingRoofMat.color.setHex(p.buildingRoof);
    this.heroStoneMat.color.setHex(p.heroStone);
    this.heroAccentMat.color.setHex(p.heroAccent);
    this.heroPinMat.color.setHex(p.heroPin);
    this.heroWindowMat.color.setHex(p.heroWindow);
    this.heroWindowMat.emissive.setHex(p.heroWindowEmissive);
    this.heroWindowMat.emissiveIntensity = isLight ? 0.52 : 1.15;

    const oldMajor = this.majorRoadMat.map;
    const nextMajor = createMajorRoadTexture(p.majorRoad, p.majorRoadStripe, p.majorRoadEdge);
    nextMajor.anisotropy = this.maxAnisotropy;
    this.majorRoadMat.map = nextMajor;
    this.majorRoadMat.needsUpdate = true;
    oldMajor?.dispose();

    const oldRotary = this.roundaboutMat.map;
    const nextRotary = createRoundaboutTexture(p.majorRoad, p.majorRoadStripe, p.majorRoadEdge);
    nextRotary.anisotropy = this.maxAnisotropy;
    this.roundaboutMat.map = nextRotary;
    this.roundaboutMat.needsUpdate = true;
    oldRotary?.dispose();

    const oldSign = this.salonSignMat.map;
    const nextSign = createSalonSignTexture(isLight);
    nextSign.anisotropy = this.maxAnisotropy;
    this.salonSignMat.map = nextSign;
    this.salonSignMat.needsUpdate = true;
    oldSign?.dispose();

    for (const entry of this.labels) {
      const mat = entry.sprite.material as THREE.SpriteMaterial;
      const prev = mat.map;
      const next = createFloatingLabelTexture(entry.text, entry.subtext, entry.variant, isLight);
      next.anisotropy = this.maxAnisotropy;
      mat.map = next;
      mat.needsUpdate = true;
      prev?.dispose();
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(0.1, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.isCameraTransitioning) {
      const lambda = 6.5;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.desiredCameraPos.x,
        lambda,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.desiredCameraPos.y,
        lambda,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.desiredCameraPos.z,
        lambda,
        delta
      );

      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.desiredTarget.x,
        lambda,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.desiredTarget.y,
        lambda,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.desiredTarget.z,
        lambda,
        delta
      );

      _vDesiredTarget.copy(this.camera.position).sub(this.desiredCameraPos);
      if (_vDesiredTarget.lengthSq() < 0.01) {
        this.isCameraTransitioning = false;
      }
    }

    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -22, 22);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -20, 20);
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0, 3);
    this.controls.update();

    if (this.floatingPinGroup) {
      this.floatingPinGroup.position.y = 4.65 + Math.sin(elapsed * 2.1) * 0.18;
      this.floatingPinGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.3;
    }

    if (this.beaconFrameMesh) {
      const s = 1 + Math.sin(elapsed * 1.8) * 0.025;
      this.beaconFrameMesh.scale.set(s, s, 1);
    }

    // Advance miniature traffic smoothly around the circular rotary & along the 5 avenues
    for (const v of this.vehicles) {
      if (v.mode === 'orbit' && v.orbitRadius) {
        // Clockwise Indian roundabout traffic around Kotecha Chowk
        v.t = (v.t + v.speed * delta) % (Math.PI * 2);
        const angle = v.t;
        v.group.position.set(
          CX + Math.cos(angle) * v.orbitRadius,
          0.14,
          CZ + Math.sin(angle) * v.orbitRadius
        );
        // Tangent to circle (clockwise in XZ -> (-sin(a), cos(a)))
        v.group.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
      } else if (v.curve) {
        v.t = (v.t + v.speed * delta) % 1;
        if (v.t < 0) v.t += 1;
        v.curve.getPointAt(v.t, _vPos);
        v.curve.getTangentAt(v.t, _vTan).normalize();
        _vSide.crossVectors(_vUp, _vTan).normalize();

        v.group.position.set(
          _vPos.x + _vSide.x * v.laneOffset,
          0.14,
          _vPos.z + _vSide.z * v.laneOffset
        );
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.group.rotation.y = Math.atan2(_vTan.x * dirSign, _vTan.z * dirSign);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.controls.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
        if ('geometry' in obj && obj.geometry) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          m.dispose();
        }
      }
    });

    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
