import * as THREE from 'three';
import type { StudioModelKey } from './productCatalog';

/**
 * Generates a 512x512 subtle random-grain plaster bump texture for the matte backdrop sphere and floor balls.
 */
export function createPlasterBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Deterministic pseudo-random grain so the texture looks organic and repeatable
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n = 120 + ((seed >>> 24) & 31) - 16;
      data[i] = n;
      data[i + 1] = n;
      data[i + 2] = n;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Radial contact shadow texture (opaque to 50%, 0.5 at 60%, 0.16 at 75%, 0 at edge).
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0.0, 'rgba(30, 28, 25, 1.0)');
    grad.addColorStop(0.5, 'rgba(30, 28, 25, 1.0)');
    grad.addColorStop(0.6, 'rgba(30, 28, 25, 0.50)');
    grad.addColorStop(0.75, 'rgba(30, 28, 25, 0.16)');
    grad.addColorStop(1.0, 'rgba(30, 28, 25, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Injects world-space floor-proximity ambient occlusion into PBR materials via onBeforeCompile.
 * Rounded vessel bases naturally darken where they meet the studio floor and brighten as they lift.
 */
export function applyFloorOcclusion(material: THREE.Material, objectHeight: number): void {
  const stdMat = material as THREE.MeshStandardMaterial;
  const prevCompile = stdMat.onBeforeCompile;
  stdMat.customProgramCacheKey = () => `floor-occ-${objectHeight.toFixed(2)}`;
  stdMat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(stdMat, shader, renderer);
    shader.uniforms.uOccHeight = { value: objectHeight };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFloorOccWorldPos;
varying vec3 vFloorOccWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 occWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  occWp = instanceMatrix * occWp;
#endif
occWp = modelMatrix * occWp;
vFloorOccWorldPos = occWp.xyz;
vFloorOccWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uOccHeight;
varying vec3 vFloorOccWorldPos;
varying vec3 vFloorOccWorldNormal;`
      )
      .replace(
        '#include <opaque_fragment>',
        `float occBand = min( 0.42, 0.16 * uOccHeight );
float occK = 1.0 - smoothstep( 0.0, max( occBand, 0.001 ), max( vFloorOccWorldPos.y, 0.0 ) );
float occN = clamp( -normalize( vFloorOccWorldNormal ).y * 1.5 + 0.4, 0.0, 1.0 );
outgoingLight *= 1.0 - 0.42 * occK * ( 0.55 + 0.45 * occN );
#include <opaque_fragment>`
      );
  };
  stdMat.needsUpdate = true;
}

/**
 * Draws a 4x high-DPI matte gold paper label texture (#EAC566, subtle paper grain, edge shade,
 * centered Lora wordmark "Nita’s Salon", short rule, and two small-caps descriptor lines).
 */
export function createGoldLabelTexture(
  line1: string,
  line2: string,
  aspectWidthOverHeight: number,
  maxAnisotropy: number,
  labelResolution = 512
): THREE.CanvasTexture {
  const baseH = labelResolution;
  const baseW = Math.max(baseH, Math.round(baseH * Math.max(0.9, Math.min(3.4, aspectWidthOverHeight))));
  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base gold fill #EAC566
    ctx.fillStyle = '#EAC566';
    ctx.fillRect(0, 0, baseW, baseH);

    // Subtle ±5 luminance paper grain
    const img = ctx.getImageData(0, 0, baseW, baseH);
    const data = img.data;
    let seed = 918273;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const delta = ((seed >>> 24) % 11) - 5;
      data[i] = Math.min(255, Math.max(0, data[i] + delta));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta));
    }
    ctx.putImageData(img, 0, 0);

    // Soft horizontal edge shade on outer 18%
    const leftGrad = ctx.createLinearGradient(0, 0, baseW * 0.18, 0);
    leftGrad.addColorStop(0, 'rgba(120, 80, 10, 0.20)');
    leftGrad.addColorStop(1, 'rgba(120, 80, 10, 0.0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, baseW * 0.18, baseH);

    const rightGrad = ctx.createLinearGradient(baseW * 0.82, 0, baseW, 0);
    rightGrad.addColorStop(0, 'rgba(120, 80, 10, 0.0)');
    rightGrad.addColorStop(1, 'rgba(120, 80, 10, 0.16)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(baseW * 0.82, 0, baseW * 0.18, baseH);

    const ink = '#1C1305';
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Wordmark "Nita’s Salon" in Lora 500 (~27% of label height, fitted to 84% width)
    const brandText = 'Nita’s Salon';
    let brandSize = Math.round(baseH * 0.27);
    ctx.font = `500 ${brandSize}px "Lora", Georgia, serif`;
    const measured = ctx.measureText(brandText).width;
    const maxBrandW = baseW * 0.82;
    if (measured > maxBrandW && measured > 0) {
      brandSize = Math.floor(brandSize * (maxBrandW / measured));
      ctx.font = `500 ${brandSize}px "Lora", Georgia, serif`;
    }
    ctx.fillText(brandText, baseW * 0.5, baseH * 0.34);

    // Short centered rule (8% wide)
    const ruleW = baseW * 0.085;
    const ruleH = Math.max(2, Math.round(baseH * 0.008));
    ctx.fillStyle = 'rgba(28, 19, 5, 0.72)';
    ctx.fillRect((baseW - ruleW) * 0.5, baseH * 0.53, ruleW, ruleH);

    // Two small-caps lines in Plus Jakarta Sans 600 (~11.5% height) with tracking
    const drawTrackedText = (text: string, y: number, fontSize: number, trackingPx: number) => {
      ctx.fillStyle = ink;
      ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      const chars = Array.from(text);
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      let totalW = widths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);
      const maxLineW = baseW * 0.84;
      let scale = 1;
      if (totalW > maxLineW && totalW > 0) {
        scale = maxLineW / totalW;
        const shrunk = Math.max(14, Math.floor(fontSize * scale));
        ctx.font = `600 ${shrunk}px "Plus Jakarta Sans", sans-serif`;
        const shrunkWidths = chars.map((ch) => ctx.measureText(ch).width);
        totalW =
          shrunkWidths.reduce((sum, w) => sum + w, 0) +
          trackingPx * scale * Math.max(0, chars.length - 1);
        let cx = (baseW - totalW) * 0.5;
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], cx + shrunkWidths[i] * 0.5, y);
          cx += shrunkWidths[i] + trackingPx * scale;
        }
        return;
      }

      let cx = (baseW - totalW) * 0.5;
      for (let i = 0; i < chars.length; i++) {
        ctx.fillText(chars[i], cx + widths[i] * 0.5, y);
        cx += widths[i] + trackingPx;
      }
    };

    const subSize = Math.round(baseH * 0.112);
    const tracking = Math.max(2, Math.round(baseW * 0.011));
    drawTrackedText(line1.toUpperCase(), baseH * 0.67, subSize, tracking);
    drawTrackedText(line2.toUpperCase(), baseH * 0.81, Math.round(subSize * 0.88), tracking * 1.05);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

const vesselColors: Record<StudioModelKey, number> = {
  jar: 0xbab198,
  dropper: 0x94542f,
  spray: 0x797f5a,
  tube: 0x57554c,
  mist: 0xb16f70,
  pump: 0xe2ccab,
  bottle: 0xcfc3a8,
  compact: 0xa8987c,
  wand: 0x4a423a,
};

export function createSalonVessel(
  key: StudioModelKey,
  radius: number,
  height: number
): THREE.Group {
  const group = new THREE.Group();
  group.name = `salon-vessel-${key}`;

  const addMesh = (geometry: THREE.BufferGeometry, color: number, roughness: number, metalness = 0) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    applyFloorOcclusion(material, height);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const addProfile = (profile: [number, number][], color: number, roughness: number, metalness = 0) => {
    const points = profile.map(([r, y]) => new THREE.Vector2(r * radius, y * height));
    return addMesh(new THREE.LatheGeometry(points, 64), color, roughness, metalness);
  };

  const color = vesselColors[key];
  const gold = 0xb19865;
  const dark = 0x302c25;

  if (key === 'jar') {
    addProfile([[0, 0], [0.89, 0], [0.98, 0.035], [1, 0.075], [1, 0.73], [0.94, 0.77], [0, 0.77]], color, 0.37);
    addProfile([[0, 0.755], [0.96, 0.755], [1, 0.79], [1, 0.94], [0.97, 0.98], [0.88, 1], [0, 1]], dark, 0.42);
    addProfile([[0.99, 0.77], [1.005, 0.78], [1.005, 0.80], [0.99, 0.81]], gold, 0.29, 0.62);
    return group;
  }

  if (key === 'bottle') {
    addProfile([
      [0, 0], [0.82, 0], [0.92, 0.012], [0.97, 0.03], [0.99, 0.06], [1, 0.1],
      [1, 0.62], [0.97, 0.665], [0.89, 0.695], [0.62, 0.725], [0.5, 0.745], [0.5, 0.8], [0, 0.8],
    ], color, 0.32);
    addProfile([[0, 0.79], [0.54, 0.79], [0.55, 0.805], [0.55, 0.86], [0.5, 0.875], [0, 0.875]], gold, 0.3, 0.6);
    addProfile([[0, 0.87], [0.47, 0.87], [0.48, 0.882], [0.48, 0.985], [0.45, 1], [0, 1]], dark, 0.4);
    return group;
  }

  if (key === 'compact') {
    addProfile([[0, 0], [0.88, 0], [0.98, 0.02], [1, 0.05], [1, 0.5], [0.97, 0.53], [0, 0.53]], color, 0.35);
    addProfile([[0, 0.52], [0.99, 0.52], [1, 0.545], [1, 0.8], [0.96, 0.85], [0.78, 0.9], [0, 0.9]], dark, 0.42);
    addProfile([[0.9, 0.87], [0.94, 0.878], [0.94, 0.895], [0.9, 0.903]], gold, 0.28, 0.7);
    return group;
  }

  if (key === 'wand') {
    addProfile([[0, 0], [0.8, 0], [0.88, 0.012], [0.9, 0.035], [0.9, 0.54], [0.86, 0.565], [0, 0.565]], color, 0.34);
    addProfile([[0, 0.555], [0.84, 0.555], [0.85, 0.575], [0.85, 0.78], [0.78, 0.8], [0, 0.8]], gold, 0.28, 0.65);
    addProfile([[0, 0.79], [0.72, 0.79], [0.74, 0.81], [0.74, 0.97], [0.68, 1], [0, 1]], dark, 0.4);
    return group;
  }

  if (key === 'tube') {
    addProfile([[0, 0], [0.69, 0], [0.74, 0.015], [0.74, 0.17], [0.7, 0.185], [0, 0.185]], dark, 0.38);
    const tube = addProfile([[0, 0.17], [0.62, 0.17], [0.8, 0.20], [0.96, 0.25], [1, 0.32], [1, 0.76], [0.98, 0.84], [0.9, 0.95], [0, 0.95]], color, 0.43);
    const positions = tube.geometry.getAttribute('position');
    for (let index = 0; index < positions.count; index++) {
      const taper = THREE.MathUtils.smoothstep(positions.getY(index) / height, 0.77, 0.95);
      positions.setZ(index, positions.getZ(index) * (1 - 0.83 * taper));
    }
    tube.geometry.computeVertexNormals();
    const crimp = addMesh(new THREE.BoxGeometry(radius * 1.8, height * 0.06, radius * 0.31), color, 0.47);
    crimp.position.y = height * 0.97;
    return group;
  }

  const shoulder = key === 'dropper' ? 0.65 : 0.76;
  addProfile([
    [0, 0], [0.85, 0], [0.95, 0.012], [0.99, 0.028], [1, 0.055],
    [1, shoulder], [0.98, shoulder + 0.027], [0.87, shoulder + 0.047],
    [0.57, shoulder + 0.068], [0.49, shoulder + 0.085], [0, shoulder + 0.085],
  ], color, key === 'dropper' ? 0.24 : 0.36);
  addProfile([[0, shoulder + 0.07], [0.55, shoulder + 0.07], [0.56, shoulder + 0.08],
    [0.56, shoulder + 0.14], [0.51, shoulder + 0.15], [0, shoulder + 0.15]], gold, 0.29, 0.65);

  if (key === 'dropper') {
    addProfile([[0, 0.79], [0.41, 0.79], [0.4, 0.90], [0.36, 0.955], [0.28, 0.987], [0.15, 1], [0, 1]], dark, 0.58);
  } else if (key === 'pump') {
    addProfile([[0, 0.89], [0.22, 0.89], [0.22, 0.965], [0, 0.965]], dark, 0.33);
    const lever = addMesh(new THREE.BoxGeometry(radius * 0.54, height * 0.043, radius * 1.18), dark, 0.34);
    lever.position.set(0, height * 0.9785, radius * 0.29);
    lever.rotation.y = -0.55;
  } else {
    const actuator = key === 'mist' ? 0xe2c5ab : dark;
    addProfile([[0, 0.89], [0.39, 0.89], [0.39, 0.982], [0.36, 0.997], [0.31, 1], [0, 1]], actuator, 0.37);
    const nozzle = addMesh(new THREE.CylinderGeometry(radius * 0.082, radius * 0.082, radius * 0.027, 24), dark, 0.48);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, height * 0.953, radius * 0.39);
  }

  return group;
}

/**
 * Raycasts from z = +50 toward the vessel's center axis across 9 heights within the label band
 * to find the exact outer front surface radius, then wraps an open curved CylinderGeometry label.
 */
export function createCurvedLabelMesh(
  vesselRoot: THREE.Object3D,
  fallbackRadius: number,
  labelBottomY: number,
  labelHeight: number,
  line1: string,
  line2: string,
  maxAnisotropy: number,
  labelResolution = 512
): THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial> {
  vesselRoot.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3(0, 0, -1);

  let measuredRadius = 0;
  const samples = 9;
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const y = labelBottomY + t * labelHeight;
    origin.set(0, y, 50);
    raycaster.set(origin, dir);
    const hits = raycaster.intersectObject(vesselRoot, true);
    if (hits.length > 0) {
      // Transform hit point back into vesselRoot local space
      const localPt = vesselRoot.worldToLocal(hits[0].point.clone());
      if (localPt.z > measuredRadius) {
        measuredRadius = localPt.z;
      }
    }
  }

  const labelRadius = (measuredRadius > fallbackRadius * 0.45 ? measuredRadius : fallbackRadius) * 1.012;
  const arcAngle = 2 * Math.asin(0.56);
  // In Three.js CylinderGeometry, theta = 0 is +Z; start at -arcAngle/2 so label faces +Z front center
  const geom = new THREE.CylinderGeometry(
    labelRadius,
    labelRadius,
    labelHeight,
    64,
    1,
    true,
    -arcAngle * 0.5,
    arcAngle
  );

  const arcWidth = labelRadius * arcAngle;
  const texture = createGoldLabelTexture(line1, line2, arcWidth / Math.max(0.01, labelHeight), maxAnisotropy, labelResolution);
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.85,
    metalness: 0.0,
    envMapIntensity: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = labelBottomY + labelHeight * 0.5;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'product-gold-label';
  return mesh;
}
