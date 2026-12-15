import * as THREE from 'three';
import { StudioModelKey } from './productCatalog';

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
 * centered Lora wordmark "Joie Salon", short rule, and two small-caps descriptor lines).
 */
export function createGoldLabelTexture(
  line1: string,
  line2: string,
  aspectWidthOverHeight: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const baseH = 512;
  const baseW = Math.max(512, Math.round(baseH * Math.max(0.9, Math.min(3.4, aspectWidthOverHeight))));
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

    // Wordmark "Joie Salon" in Lora 500 (~27% of label height, fitted to 84% width)
    const brandText = 'Joie Salon';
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

/**
 * Smooth turned ivory matte cylinder built with LatheGeometry (replaces the faceted scan for the pillar slot).
 */
export function createPillarVessel(radius: number, height: number): THREE.Group {
  const group = new THREE.Group();
  const bevel = Math.min(0.03 * Math.max(radius, height), radius * 0.12);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius - bevel, 0),
    new THREE.Vector2(radius - bevel * 0.3, bevel * 0.25),
    new THREE.Vector2(radius, bevel),
    new THREE.Vector2(radius, height - bevel),
    new THREE.Vector2(radius - bevel * 0.3, height - bevel * 0.25),
    new THREE.Vector2(radius - bevel, height),
    new THREE.Vector2(radius * 0.72, height - bevel * 0.15),
    new THREE.Vector2(0.001, height - bevel * 0.18),
  ];

  const geom = new THREE.LatheGeometry(pts, 96);
  geom.computeVertexNormals();

  const waxMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xcdb78c),
    roughness: 0.55,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xfff8ea),
    envMapIntensity: 0.6,
  });
  applyFloorOcclusion(waxMat, height);

  const body = new THREE.Mesh(geom, waxMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle recessed dark botanical accent cap stem at center top (5% of H, matching silhouette)
  const stemH = height * 0.05;
  const stemGeom = new THREE.CylinderGeometry(radius * 0.04, radius * 0.048, stemH, 16);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c1d,
    roughness: 0.82,
    metalness: 0.05,
  });
  const stem = new THREE.Mesh(stemGeom, stemMat);
  stem.position.y = height + stemH * 0.4;
  stem.castShadow = true;
  group.add(stem);

  return group;
}

/**
 * High-fidelity procedural LatheGeometry fallback vessels in case any remote GLB fails to download.
 */
export function createFallbackVessel(
  key: StudioModelKey,
  radius: number,
  height: number,
  materialKind: 'ceramic' | 'wax' | 'silver'
): THREE.Group {
  if (key === 'pillar') {
    return createPillarVessel(radius, height);
  }

  const group = new THREE.Group();
  let pts: THREE.Vector2[];

  if (key === 'reed') {
    pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.88, 0),
      new THREE.Vector2(radius * 0.98, height * 0.08),
      new THREE.Vector2(radius, height * 0.58),
      new THREE.Vector2(radius * 0.82, height * 0.78),
      new THREE.Vector2(radius * 0.36, height * 0.88),
      new THREE.Vector2(radius * 0.34, height * 0.96),
      new THREE.Vector2(radius * 0.4, height * 0.99),
      new THREE.Vector2(radius * 0.28, height),
      new THREE.Vector2(0.001, height * 0.92),
    ];
  } else if (key === 'tea') {
    pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.9, 0),
      new THREE.Vector2(radius, height * 0.07),
      new THREE.Vector2(radius, height * 0.66),
      new THREE.Vector2(radius * 0.95, height * 0.7),
      new THREE.Vector2(radius * 0.88, height * 0.78),
      new THREE.Vector2(radius * 0.55, height * 0.86),
      new THREE.Vector2(radius * 0.12, height * 0.89),
      new THREE.Vector2(radius * 0.2, height * 0.95),
      new THREE.Vector2(radius * 0.14, height),
      new THREE.Vector2(0.001, height),
    ];
  } else {
    const lidSplit = key === 'vanilla' ? 0.74 : 0.86;
    pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 0.92, 0),
      new THREE.Vector2(radius, height * 0.05),
      new THREE.Vector2(radius, height * (lidSplit - 0.02)),
      new THREE.Vector2(radius * 0.96, height * lidSplit),
      new THREE.Vector2(radius * 0.99, height * (lidSplit + 0.02)),
      new THREE.Vector2(radius * 0.98, height * 0.96),
      new THREE.Vector2(radius * 0.9, height),
      new THREE.Vector2(0.001, height),
    ];
  }

  const geom = new THREE.LatheGeometry(pts, 72);
  geom.computeVertexNormals();

  const mat =
    materialKind === 'silver'
      ? new THREE.MeshStandardMaterial({
          color: 0xd8d5ce,
          metalness: 0.88,
          roughness: 0.32,
          envMapIntensity: 2.2,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xf4e8d2,
          roughness: 0.28,
          metalness: 0.02,
          envMapIntensity: 0.95,
        });

  applyFloorOcclusion(mat, height);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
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
  maxAnisotropy: number
): THREE.Mesh {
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
  const texture = createGoldLabelTexture(line1, line2, arcWidth / Math.max(0.01, labelHeight), maxAnisotropy);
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

/**
 * Creates 9 slender wooden diffuser reeds fanning from the bottle neck to calibrated world tip points.
 */
export function createReedsGroup(
  bottleRadius: number,
  bottleHeight: number,
  localTipTargets: THREE.Vector3[]
): THREE.Group {
  const group = new THREE.Group();
  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xc9a673,
    roughness: 0.7,
    metalness: 0.0,
    envMapIntensity: 0.4,
  });

  const up = new THREE.Vector3(0, 1, 0);
  const neckY = bottleHeight * 0.98;
  const neckSpread = bottleRadius * 0.14;

  localTipTargets.forEach((tip, i) => {
    const angle = (i / localTipTargets.length) * Math.PI * 2 + 0.4;
    const rOff = ((i % 3) / 2.5) * neckSpread;
    const neckPt = new THREE.Vector3(Math.cos(angle) * rOff, neckY, Math.sin(angle) * rOff);

    const dir = tip.clone().sub(neckPt).normalize();
    // Extend 0.1 H down inside the bottle neck
    const basePt = neckPt.clone().addScaledVector(dir, -bottleHeight * 0.1);
    const length = basePt.distanceTo(tip);
    const stickRadius = 0.028 + (i % 3) * 0.002;

    const geom = new THREE.CylinderGeometry(stickRadius * 0.92, stickRadius, length, 10);
    const mesh = new THREE.Mesh(geom, reedMat);
    mesh.position.copy(basePt).add(tip).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, dir);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    group.add(mesh);
  });

  return group;
}
