'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface LiquidInkPreloaderProps {
  onComplete: () => void;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'pine' | 'olive' | 'brass' | 'mist';
}

interface Ripple {
  x: number;
  y: number;
  startTime: number;
  duration: number;
  maxRadius: number;
  strength: number;
  tint: 'sage' | 'brass';
}

interface RibbonPoint {
  x: number;
  y: number;
  radius: number;
}

interface ProcessedLogo {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Split x inside cropped sprite cleanly separating the circular NS crest from NITA'S SALON */
  emblemSplitX: number;
  /** Center X of the circular NS crest inside cropped sprite */
  emblemCenterX: number;
  /** Center Y of the circular NS crest inside cropped sprite */
  emblemCenterY: number;
  /** Radius of the circular NS crest inside cropped sprite */
  emblemRadius: number;
}

// Measured ink bounds of /assets/aistudio/image_c97f946c.png (2172 x 724)
const LOGO_SRC = '/assets/aistudio/image_c97f946c.png';
const CROP_X = 346;
const CROP_Y = 232;
const CROP_W = 1480;
const CROP_H = 252;
// Relative to CROP_X=346: NS crest spans 10..237 (center ~123.5, radius ~114), gap 237..310, wordmark 310..1470
const EMBLEM_SPLIT_X = 270;
const EMBLEM_CENTER_X = 124;
const EMBLEM_CENTER_Y = 126;
const EMBLEM_RADIUS = 114;

const TOTAL_DURATION = 3.95;
const REDUCED_DURATION = 1.05;
const EXIT_FADE_MS = 560;

// Brand botanical palette
const PALETTE = {
  primary: '#737B4C',
  secondary: '#A3AC96',
  dark: '#394638',
  background: '#F7F5EE',
  linenTint: '#ECE9DF',
  accent: '#B9A36A',
  brown: '#79543C',
  text: '#222420',
  white: '#FFFFFF',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutQuint = (t: number) => 1 - Math.pow(1 - clamp01(t), 5);
const easeOutBack = (t: number) => {
  const x = clamp01(t);
  const c1 = 1.25;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/**
 * Extracts crisp transparent ink from the white-backed Nita's Salon logo PNG
 * and tints the strokes in Deep Forest Pine / Charcoal (#222420 -> #394638).
 */
function buildTransparentLogoSprite(img: HTMLImageElement): ProcessedLogo {
  const sx = Math.min(CROP_X, Math.max(0, img.naturalWidth - 10));
  const sy = Math.min(CROP_Y, Math.max(0, img.naturalHeight - 10));
  const sw = Math.min(CROP_W, img.naturalWidth - sx);
  const sh = Math.min(CROP_H, img.naturalHeight - sy);

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (ctx) {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const imageData = ctx.getImageData(0, 0, sw, sh);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const srcA = data[i + 3];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Convert bright white background pixels to transparent while preserving crisp anti-aliased edges
      const inkStrength = clamp01((242 - lum) / 205);
      const shapedAlpha = Math.pow(inkStrength, 0.92);
      const outA = Math.round(shapedAlpha * srcA);

      if (outA < 4) {
        data[i + 3] = 0;
      } else {
        // Tint ink strokes to rich Deep Forest Pine / Olive-Charcoal (#2B332A)
        data[i] = 43;
        data[i + 1] = 51;
        data[i + 2] = 42;
        data[i + 3] = outA;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  return {
    canvas,
    width: sw,
    height: sh,
    emblemSplitX: EMBLEM_SPLIT_X,
    emblemCenterX: EMBLEM_CENTER_X,
    emblemCenterY: EMBLEM_CENTER_Y,
    emblemRadius: EMBLEM_RADIUS,
  };
}

/**
 * Draws a tapered, glossy botanical ink ribbon in Deep Forest Pine (#394638) & Olive Sage (#737B4C)
 * with a brushed champagne-brass highlight edge.
 */
function drawBotanicalInkRibbon(
  ctx: CanvasRenderingContext2D,
  points: RibbonPoint[],
  opacity: number
) {
  if (points.length < 3 || opacity <= 0.005) return;

  const leftEdge: Array<{ x: number; y: number }> = [];
  const rightEdge: Array<{ x: number; y: number }> = [];
  const highlightPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const r = points[i].radius;

    leftEdge.push({ x: points[i].x + nx * r, y: points[i].y + ny * r });
    rightEdge.push({ x: points[i].x - nx * r, y: points[i].y - ny * r });
    highlightPts.push({ x: points[i].x + nx * r * 0.36, y: points[i].y + ny * r * 0.36 });
  }

  const head = points[points.length - 1];
  const tail = points[0];

  ctx.save();
  ctx.globalAlpha = opacity;

  // Soft forest-pine ground shadow
  ctx.beginPath();
  ctx.moveTo(leftEdge[0].x, leftEdge[0].y + 8);
  for (let i = 1; i < leftEdge.length; i++) {
    ctx.lineTo(leftEdge[i].x, leftEdge[i].y + 8);
  }
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    ctx.lineTo(rightEdge[i].x, rightEdge[i].y + 8);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(57, 70, 56, 0.14)';
  ctx.filter = 'blur(8px)';
  ctx.fill();
  ctx.filter = 'none';

  // Main botanical ink body
  ctx.beginPath();
  ctx.moveTo(leftEdge[0].x, leftEdge[0].y);
  for (let i = 1; i < leftEdge.length; i++) {
    const prev = leftEdge[i - 1];
    const curr = leftEdge[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
  }
  ctx.lineTo(leftEdge[leftEdge.length - 1].x, leftEdge[leftEdge.length - 1].y);

  for (let i = rightEdge.length - 1; i > 0; i--) {
    const curr = rightEdge[i];
    const prev = rightEdge[i - 1];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
  }
  ctx.lineTo(rightEdge[0].x, rightEdge[0].y);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
  bodyGrad.addColorStop(0, 'rgba(115, 123, 76, 0.2)');
  bodyGrad.addColorStop(0.28, '#737B4C');
  bodyGrad.addColorStop(0.68, '#394638');
  bodyGrad.addColorStop(1, '#222420');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Warm linen & champagne-brass specular liquid ridge
  ctx.beginPath();
  ctx.moveTo(highlightPts[0].x, highlightPts[0].y);
  for (let i = 1; i < highlightPts.length; i++) {
    const prev = highlightPts[i - 1];
    const curr = highlightPts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
  }
  const specGrad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
  specGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  specGrad.addColorStop(0.35, 'rgba(185, 163, 106, 0.55)');
  specGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.65)');
  specGrad.addColorStop(1, 'rgba(247, 245, 238, 0.25)');
  ctx.strokeStyle = specGrad;
  ctx.lineWidth = Math.max(1.4, head.radius * 0.22);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws an embossed sage/brass circular ripple on the warm linen surface.
 */
function drawEmbossedRipple(ctx: CanvasRenderingContext2D, ripple: Ripple, now: number) {
  const age = now - ripple.startTime;
  if (age < 0 || age > ripple.duration) return;
  const p = age / ripple.duration;
  const r = lerp(14, ripple.maxRadius, easeOutCubic(p));
  const fade = Math.pow(1 - p, 1.85) * ripple.strength;
  if (fade <= 0.005) return;

  ctx.save();
  ctx.beginPath();
  ctx.arc(ripple.x, ripple.y, r, 0, Math.PI * 2);
  ctx.strokeStyle =
    ripple.tint === 'brass'
      ? `rgba(185, 163, 106, ${(fade * 0.55).toFixed(3)})`
      : `rgba(163, 172, 150, ${(fade * 0.52).toFixed(3)})`;
  ctx.lineWidth = lerp(2.6, 0.7, p);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ripple.x, ripple.y, Math.max(2, r - 2.2), 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255, 255, 255, ${(fade * 0.6).toFixed(3)})`;
  ctx.lineWidth = lerp(1.4, 0.4, p);
  ctx.stroke();
  ctx.restore();
}

/**
 * Fallback crisp vector NS crest + NITA'S SALON lettering while PNG decodes.
 */
function drawVectorFallbackLogo(
  ctx: CanvasRenderingContext2D,
  logoX: number,
  logoY: number,
  logoW: number,
  logoH: number,
  emblemReveal: number,
  wordmarkReveal: number
) {
  const crestR = logoH * 0.44;
  const cx = logoX + logoH * 0.48;
  const cy = logoY + logoH * 0.5;

  if (emblemReveal > 0.01) {
    ctx.save();
    ctx.globalAlpha = emblemReveal;
    ctx.strokeStyle = PALETTE.dark;
    ctx.lineWidth = Math.max(1.5, logoH * 0.025);
    ctx.beginPath();
    ctx.arc(cx, cy, crestR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 ${Math.round(logoH * 0.46)}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NS', cx, cy + 2);
    ctx.restore();
  }

  if (wordmarkReveal > 0.01) {
    ctx.save();
    const textStartX = logoX + logoH * 1.15;
    const textSpanW = Math.max(10, logoW - logoH * 1.15);
    ctx.beginPath();
    ctx.rect(textStartX, logoY - 12, textSpanW * wordmarkReveal, logoH + 24);
    ctx.clip();

    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 ${Math.round(logoH * 0.52)}px "Outfit", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText("NITA'S SALON", textStartX, cy + 2);
    ctx.restore();
  }
}

export function LiquidInkPreloader({ onComplete }: LiquidInkPreloaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [exiting, setExiting] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, EXIT_FADE_MS);
  }, [onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finishIntro();
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    // Offscreen compositing buffer for masked metallic brass sheen across the inked logo
    const sheenBuffer = document.createElement('canvas');
    const sheenCtx = sheenBuffer.getContext('2d');

    let processedLogo: ProcessedLogo | null = null;
    const logoImg = new Image();
    logoImg.decoding = 'async';
    logoImg.onload = () => {
      try {
        processedLogo = buildTransparentLogoSprite(logoImg);
      } catch {
        processedLogo = null;
      }
    };
    logoImg.src = LOGO_SRC;

    const droplets: Droplet[] = [];
    const ripples: Ripple[] = [];
    let nextRippleAt = 0.25;
    let crestRippleFired = false;
    let wordmarkRippleFired = false;
    let sheenRippleFired = false;

    const ambientMotes = Array.from({ length: 28 }, (_, idx) => ({
      x: ((idx * 37 + 13) % 100) / 100,
      y: ((idx * 53 + 29) % 100) / 100,
      size: 1.1 + (idx % 4) * 0.55,
      phase: idx * 0.9,
      speed: 0.45 + (idx % 5) * 0.16,
      brass: idx % 3 !== 0,
    }));

    const spawnBurst = (
      cx: number,
      cy: number,
      count: number,
      speedMin: number,
      speedMax: number,
      kinds: Droplet['kind'][]
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const spd = lerp(speedMin, speedMax, Math.random());
        droplets.push({
          x: cx + (Math.random() - 0.5) * 8,
          y: cy + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 12,
          r: lerp(1.4, 4.4, Math.random()),
          alpha: lerp(0.45, 0.9, Math.random()),
          life: 0,
          maxLife: lerp(0.55, 1.35, Math.random()),
          kind: kinds[i % kinds.length],
        });
      }
    };

    let rafId = 0;
    const startTime = performance.now();
    let prevTime = startTime;

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Warm Linen Ivory (#F7F5EE) studio cyclorama with soft botanical vignette
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.46,
        Math.min(width, height) * 0.06,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, PALETTE.white);
      bgGrad.addColorStop(0.52, PALETTE.background);
      bgGrad.addColorStop(1, PALETTE.linenTint);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural botanical aura behind logo center
      const auraPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.1);
      const auraGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        12,
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.42
      );
      auraGrad.addColorStop(0, `rgba(185, 163, 106, ${(0.08 + 0.04 * auraPulse).toFixed(3)})`);
      auraGrad.addColorStop(0.55, 'rgba(163, 172, 150, 0.06)');
      auraGrad.addColorStop(1, 'rgba(247, 245, 238, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      // Logo geometry responsive across mobile & desktop
      const aspect = CROP_W / CROP_H; // ~5.87
      const maxLogoW = Math.min(width * 0.84, 680);
      const maxLogoH = Math.min(height * 0.22, 128);
      const logoW = Math.min(maxLogoW, maxLogoH * aspect);
      const logoH = logoW / aspect;
      const logoX = (width - logoW) * 0.5;
      const logoY = height * 0.47 - logoH * 0.5;

      const scaleX = logoW / CROP_W;
      const scaleY = logoH / CROP_H;
      const crestCx = logoX + EMBLEM_CENTER_X * scaleX;
      const crestCy = logoY + EMBLEM_CENTER_Y * scaleY;
      const crestR = EMBLEM_RADIUS * scaleY;
      const splitScreenX = logoX + EMBLEM_SPLIT_X * scaleX;

      if (prefersReduced) {
        const fadeIn = easeOutCubic(elapsed / 0.45);
        ctx.save();
        ctx.globalAlpha = fadeIn;
        if (processedLogo) {
          ctx.drawImage(processedLogo.canvas, logoX, logoY, logoW, logoH);
        } else {
          drawVectorFallbackLogo(ctx, logoX, logoY, logoW, logoH, 1, 1);
        }
        ctx.restore();

        // Subtle tagline + brass rule
        ctx.save();
        ctx.globalAlpha = fadeIn * 0.82;
        ctx.fillStyle = PALETTE.brown;
        ctx.font = `600 ${Math.max(10, Math.round(logoH * 0.135))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.letterSpacing = '0.28em';
        ctx.fillText('HAIR  ·  SKIN  ·  BRIDAL ATELIER', width * 0.5, logoY + logoH + 34);
        ctx.restore();

        if (elapsed >= REDUCED_DURATION) {
          finishIntro();
          return;
        }
        if (!completedRef.current) {
          rafId = window.requestAnimationFrame(render);
        }
        return;
      }

      // 2. Embossed sage & brass ripples across the linen floor
      for (const r of ripples) {
        drawEmbossedRipple(ctx, r, elapsed);
      }

      // 3. ACT 1 (0.00 - 1.15s): Forest-Pine & Olive Liquid Ink Ribbon sweeping into NS crest
      const ribbonProg = clamp01(elapsed / 1.02);
      const ribbonFade = elapsed < 1.05 ? 1 : clamp01(1 - (elapsed - 1.05) / 0.52);

      if (ribbonFade > 0.01) {
        const startX = -width * 0.08;
        const startY = height * 0.72;
        const ctrl1X = width * 0.14;
        const ctrl1Y = height * 0.28;
        const ctrl2X = crestCx - crestR * 2.1;
        const ctrl2Y = crestCy + crestR * 1.45;

        const ribbonPts: RibbonPoint[] = [];
        const samples = 38;
        const headT = easeInOutCubic(ribbonProg);
        const tailT = Math.max(0, headT - 0.52);

        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const t = lerp(tailT, headT, u);
          const mt = 1 - t;
          const x =
            mt * mt * mt * startX +
            3 * mt * mt * t * ctrl1X +
            3 * mt * t * t * ctrl2X +
            t * t * t * crestCx;
          const y =
            mt * mt * mt * startY +
            3 * mt * mt * t * ctrl1Y +
            3 * mt * t * t * ctrl2Y +
            t * t * t * crestCy;

          const wave = Math.sin(u * Math.PI * 3.5 - elapsed * 7.5) * 4 * (1 - u * 0.6);
          const taper = Math.sin(u * Math.PI);
          const radius = Math.max(1.2, taper * Math.min(20, logoH * 0.22));
          ribbonPts.push({ x, y: y + wave, radius });
        }

        drawBotanicalInkRibbon(ctx, ribbonPts, ribbonFade * 0.94);

        // Emit periodic trail droplets & ripples along the ink path
        if (elapsed >= nextRippleAt && ribbonProg < 0.95) {
          const tip = ribbonPts[ribbonPts.length - 1];
          ripples.push({
            x: tip.x,
            y: tip.y,
            startTime: elapsed,
            duration: 1.45,
            maxRadius: Math.min(120, logoH * 1.2),
            strength: 0.45,
            tint: 'sage',
          });
          spawnBurst(tip.x, tip.y, 4, 24, 72, ['olive', 'brass', 'mist']);
          nextRippleAt = elapsed + 0.24;
        }
      }

      // 4. ACT 2 (0.72 - 1.90s): Precision Champagne-Brass & Pine Orbital Crest Ring around NS Emblem
      const ringProg = easeInOutCubic((elapsed - 0.68) / 0.95);
      const ringFadeOut = elapsed < 2.25 ? 1 : clamp01(1 - (elapsed - 2.25) / 0.75);

      if (ringProg > 0.01 && !crestRippleFired) {
        crestRippleFired = true;
        ripples.push({
          x: crestCx,
          y: crestCy,
          startTime: elapsed,
          duration: 1.8,
          maxRadius: crestR * 3.2,
          strength: 0.72,
          tint: 'brass',
        });
        ripples.push({
          x: crestCx,
          y: crestCy,
          startTime: elapsed + 0.16,
          duration: 1.95,
          maxRadius: crestR * 4.2,
          strength: 0.5,
          tint: 'sage',
        });
        spawnBurst(crestCx, crestCy, 14, 42, 130, ['pine', 'olive', 'brass', 'mist']);
      }

      if (ringProg > 0.005 && ringFadeOut > 0.01) {
        ctx.save();
        // Outer brushed champagne-brass orbital arc
        const outerR = crestR * 1.18;
        const startAngle = -Math.PI * 0.68 + elapsed * 0.35;
        const sweepAngle = Math.PI * 2 * ringProg;

        ctx.beginPath();
        ctx.arc(crestCx, crestCy, outerR, startAngle, startAngle + sweepAngle);
        ctx.strokeStyle = `rgba(185, 163, 106, ${(0.88 * ringFadeOut).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.8, crestR * 0.042);
        ctx.lineCap = 'round';
        ctx.stroke();

        // Inner counter-rotating forest-pine hairline arc
        const innerR = crestR * 1.07;
        const innerStart = Math.PI * 0.35 - elapsed * 0.28;
        ctx.beginPath();
        ctx.arc(crestCx, crestCy, innerR, innerStart, innerStart + sweepAngle * 0.86);
        ctx.strokeStyle = `rgba(115, 123, 76, ${(0.62 * ringFadeOut).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, crestR * 0.024);
        ctx.lineCap = 'round';
        ctx.stroke();

        // Glowing leading brass bead on the outer orbital tip
        if (ringProg < 0.98) {
          const tipAngle = startAngle + sweepAngle;
          const bx = crestCx + Math.cos(tipAngle) * outerR;
          const by = crestCy + Math.sin(tipAngle) * outerR;
          const beadGlow = ctx.createRadialGradient(bx, by, 0, bx, by, 12);
          beadGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          beadGlow.addColorStop(0.4, 'rgba(185, 163, 106, 0.7)');
          beadGlow.addColorStop(1, 'rgba(185, 163, 106, 0)');
          ctx.fillStyle = beadGlow;
          ctx.beginPath();
          ctx.arc(bx, by, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. NS Circular Emblem Materialization (0.85 - 1.68s)
      const emblemP = clamp01((elapsed - 0.82) / 0.78);
      const emblemAlpha = easeOutCubic(emblemP);
      const emblemScale = lerp(0.84, 1.0, easeOutBack(emblemP));

      // 6. ACT 3 (1.35 - 2.55s): Horizontal Liquid Botanical Wave unveiling "NITA'S SALON" wordmark
      const wordmarkRaw = clamp01((elapsed - 1.32) / 1.12);
      const wordmarkProg = easeOutQuint(wordmarkRaw);

      if (wordmarkRaw > 0.05 && !wordmarkRippleFired) {
        wordmarkRippleFired = true;
        ripples.push({
          x: splitScreenX + (logoW - (splitScreenX - logoX)) * 0.45,
          y: crestCy,
          startTime: elapsed,
          duration: 1.6,
          maxRadius: logoW * 0.34,
          strength: 0.38,
          tint: 'sage',
        });
      }

      // Animated horizontal ink wave streak sweeping right across wordmark
      if (wordmarkRaw > 0.005 && wordmarkRaw < 0.96) {
        const waveStartX = splitScreenX - 6;
        const waveEndX = logoX + logoW + 18;
        const frontX = lerp(waveStartX, waveEndX, wordmarkProg);
        const streakFade = Math.sin(wordmarkRaw * Math.PI);

        const streakPts: RibbonPoint[] = [];
        const streakLen = Math.min(180, logoW * 0.32);
        const streakSamples = 20;
        for (let i = 0; i <= streakSamples; i++) {
          const u = i / streakSamples;
          const x = frontX - (1 - u) * streakLen;
          if (x < waveStartX - 24) continue;
          const y = crestCy + Math.sin(u * Math.PI * 2.4 - elapsed * 10) * (logoH * 0.14);
          const r = Math.sin(u * Math.PI) * Math.min(12, logoH * 0.11);
          streakPts.push({ x, y, radius: Math.max(1, r) });
        }
        drawBotanicalInkRibbon(ctx, streakPts, streakFade * 0.48);

        if (Math.random() < 0.35) {
          droplets.push({
            x: frontX,
            y: crestCy + (Math.random() - 0.5) * logoH * 0.65,
            vx: lerp(22, 76, Math.random()),
            vy: lerp(-28, 28, Math.random()),
            r: lerp(1.2, 3.2, Math.random()),
            alpha: lerp(0.35, 0.72, Math.random()),
            life: 0,
            maxLife: lerp(0.4, 0.85, Math.random()),
            kind: Math.random() > 0.4 ? 'olive' : 'brass',
          });
        }
      }

      // 7. Render the actual Nita's Salon Logo Sprite (NS Emblem + Fluid-Unveiled Wordmark)
      const breath = elapsed > 2.35 ? 1 + Math.sin((elapsed - 2.35) * 2.2) * 0.006 : 1;

      if (processedLogo) {
        const srcSplit = processedLogo.emblemSplitX;
        const srcW = processedLogo.width;
        const srcH = processedLogo.height;
        const destSplitW = (srcSplit / srcW) * logoW;

        // 7a. NS Circular Emblem
        if (emblemAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = emblemAlpha;
          ctx.translate(crestCx, crestCy);
          ctx.scale(emblemScale * breath, emblemScale * breath);
          ctx.translate(-crestCx, -crestCy);
          ctx.drawImage(
            processedLogo.canvas,
            0,
            0,
            srcSplit,
            srcH,
            logoX,
            logoY,
            destSplitW,
            logoH
          );
          ctx.restore();
        }

        // 7b. NITA'S SALON Wordmark with curved liquid wavefront clip
        if (wordmarkProg > 0.005) {
          const wordmarkDestX = logoX + destSplitW;
          const wordmarkDestW = logoW - destSplitW;
          const revealX = wordmarkDestX + wordmarkDestW * wordmarkProg;

          ctx.save();
          ctx.globalAlpha = clamp01(wordmarkRaw * 2.4);
          ctx.translate(width * 0.5, crestCy);
          ctx.scale(breath, breath);
          ctx.translate(-width * 0.5, -crestCy);

          // Curved organic fluid edge clipping path
          ctx.beginPath();
          ctx.moveTo(wordmarkDestX - 4, logoY - 12);
          ctx.lineTo(revealX, logoY - 12);
          const curveAmt = Math.sin(wordmarkRaw * Math.PI) * 18;
          ctx.quadraticCurveTo(revealX + curveAmt, crestCy, revealX, logoY + logoH + 12);
          ctx.lineTo(wordmarkDestX - 4, logoY + logoH + 12);
          ctx.closePath();
          ctx.clip();

          // Slight horizontal slide-in settle for tactile polish
          const slideX = lerp(12, 0, wordmarkProg);
          ctx.drawImage(
            processedLogo.canvas,
            srcSplit,
            0,
            srcW - srcSplit,
            srcH,
            wordmarkDestX + slideX,
            logoY,
            wordmarkDestW,
            logoH
          );
          ctx.restore();
        }

        // 8. ACT 4 (2.30 - 3.45s): Brushed Champagne-Brass (#B9A36A) Metallic Specular Sheen ONLY on inked strokes
        const sheenRaw = clamp01((elapsed - 2.3) / 1.05);
        if (sheenRaw > 0.005 && sheenRaw < 0.995 && sheenCtx) {
          if (!sheenRippleFired) {
            sheenRippleFired = true;
            ripples.push({
              x: width * 0.5,
              y: crestCy,
              startTime: elapsed,
              duration: 1.45,
              maxRadius: logoW * 0.48,
              strength: 0.42,
              tint: 'brass',
            });
          }

          const bw = Math.max(1, Math.ceil(logoW * dpr));
          const bh = Math.max(1, Math.ceil(logoH * dpr));
          if (sheenBuffer.width !== bw || sheenBuffer.height !== bh) {
            sheenBuffer.width = bw;
            sheenBuffer.height = bh;
          }

          sheenCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sheenCtx.clearRect(0, 0, logoW, logoH);
          sheenCtx.globalCompositeOperation = 'source-over';
          sheenCtx.drawImage(processedLogo.canvas, 0, 0, logoW, logoH);

          sheenCtx.globalCompositeOperation = 'source-atop';
          const bandX = lerp(-logoW * 0.35, logoW * 1.35, easeInOutCubic(sheenRaw));
          const sheenGrad = sheenCtx.createLinearGradient(
            bandX - logoW * 0.22,
            0,
            bandX + logoW * 0.22,
            logoH
          );
          sheenGrad.addColorStop(0, 'rgba(185, 163, 106, 0)');
          sheenGrad.addColorStop(0.35, 'rgba(185, 163, 106, 0.72)');
          sheenGrad.addColorStop(0.5, 'rgba(255, 250, 236, 0.92)');
          sheenGrad.addColorStop(0.65, 'rgba(185, 163, 106, 0.72)');
          sheenGrad.addColorStop(1, 'rgba(185, 163, 106, 0)');
          sheenCtx.fillStyle = sheenGrad;
          sheenCtx.fillRect(0, 0, logoW, logoH);
          sheenCtx.globalCompositeOperation = 'source-over';

          ctx.save();
          ctx.globalAlpha = Math.sin(sheenRaw * Math.PI) * 0.92;
          ctx.translate(width * 0.5, crestCy);
          ctx.scale(breath, breath);
          ctx.translate(-width * 0.5, -crestCy);
          ctx.drawImage(sheenBuffer, 0, 0, bw, bh, logoX, logoY, logoW, logoH);
          ctx.restore();
        }
      } else {
        drawVectorFallbackLogo(ctx, logoX, logoY, logoW, logoH, emblemAlpha, wordmarkProg);
      }

      // 9. Refined Brass Divider Rule & Botanical Salon Tagline (2.05s+)
      const tagProg = easeOutCubic((elapsed - 2.0) / 0.75);
      if (tagProg > 0.01) {
        const dividerY = logoY + logoH + Math.max(20, logoH * 0.28);
        const halfRule = Math.min(110, logoW * 0.22) * tagProg;

        ctx.save();
        ctx.globalAlpha = tagProg * 0.85;
        const ruleGrad = ctx.createLinearGradient(
          width * 0.5 - halfRule,
          dividerY,
          width * 0.5 + halfRule,
          dividerY
        );
        ruleGrad.addColorStop(0, 'rgba(185, 163, 106, 0)');
        ruleGrad.addColorStop(0.5, PALETTE.accent);
        ruleGrad.addColorStop(1, 'rgba(185, 163, 106, 0)');
        ctx.strokeStyle = ruleGrad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(width * 0.5 - halfRule, dividerY);
        ctx.lineTo(width * 0.5 + halfRule, dividerY);
        ctx.stroke();

        // Center brass diamond ornament
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.moveTo(width * 0.5, dividerY - 3);
        ctx.lineTo(width * 0.5 + 3, dividerY);
        ctx.lineTo(width * 0.5, dividerY + 3);
        ctx.lineTo(width * 0.5 - 3, dividerY);
        ctx.closePath();
        ctx.fill();

        const fontSize = Math.max(9.5, Math.min(12, logoW * 0.019));
        ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = PALETTE.brown;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.letterSpacing = '0.3em';
        ctx.fillText(
          'HAIR  ·  SKIN  ·  BRIDAL ATELIER',
          width * 0.5,
          dividerY + 14 + lerp(7, 0, tagProg)
        );
        ctx.restore();
      }

      // 10. Update & Draw Botanical Droplets
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          droplets.splice(i, 1);
          continue;
        }
        const p = d.life / d.maxLife;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.96;
        d.vy = d.vy * 0.96 + 34 * dt;

        const alpha = d.alpha * Math.pow(1 - p, 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (d.kind === 'pine') ctx.fillStyle = PALETTE.dark;
        else if (d.kind === 'olive') ctx.fillStyle = PALETTE.primary;
        else if (d.kind === 'brass') ctx.fillStyle = PALETTE.accent;
        else ctx.fillStyle = PALETTE.secondary;

        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(0.6, d.r * (1 - p * 0.45)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 11. Floating Champagne-Brass & Sage Ambient Motes
      const moteEnv = clamp01((elapsed - 0.8) / 1.1);
      if (moteEnv > 0.01) {
        ctx.save();
        for (const m of ambientMotes) {
          const mx = m.x * width + Math.sin(elapsed * m.speed + m.phase) * 16;
          const my = m.y * height - elapsed * m.speed * 11;
          const wrappedY = ((my % height) + height) % height;
          const twinkle = 0.22 + 0.78 * Math.abs(Math.sin(elapsed * 1.8 + m.phase));
          ctx.fillStyle = m.brass
            ? `rgba(185, 163, 106, ${(0.42 * moteEnv * twinkle).toFixed(3)})`
            : `rgba(115, 123, 76, ${(0.28 * moteEnv * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, wrappedY, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 12. Slim Botanical Progress Hairline along the bottom
      const progress = clamp01(elapsed / TOTAL_DURATION);
      const barW = Math.min(200, width * 0.46);
      const barX = (width - barW) * 0.5;
      const barY = height - 42;

      ctx.save();
      ctx.fillStyle = 'rgba(163, 172, 150, 0.32)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, 2, 1);
      ctx.fill();

      const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      barGrad.addColorStop(0, PALETTE.primary);
      barGrad.addColorStop(0.65, PALETTE.dark);
      barGrad.addColorStop(1, PALETTE.accent);
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(barX, barY, Math.max(2, barW * easeOutCubic(progress)), 2, 1);
      ctx.fill();
      ctx.restore();

      if (elapsed >= TOTAL_DURATION) {
        finishIntro();
        return;
      }

      if (!completedRef.current) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [finishIntro]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Nita's Salon"
      className={`fixed inset-0 z-[9999] bg-[#F7F5EE] transition-all duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'pointer-events-none opacity-0 scale-[1.02]' : 'opacity-100 scale-100'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={finishIntro}
        className="fixed bottom-6 right-6 z-10 rounded-full border border-[#394638]/25 bg-[#FFFFFF]/85 px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#394638] backdrop-blur-sm transition-all hover:border-[#394638] hover:bg-[#394638] hover:text-[#FFFFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#737B4C]"
      >
        Skip
      </button>
    </div>
  );
}

export default LiquidInkPreloader;
