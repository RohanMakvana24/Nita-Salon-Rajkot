/**
 * Exact Newton-Raphson cubic-bezier solver, critically damped spring integrator,
 * and 1440x900 frame scaling math for the 3D studio products stage.
 */

export type EasingFn = (t: number) => number;

export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFn {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    let u = t;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(u) - t;
      if (Math.abs(err) < 1e-6) break;
      const d = sampleDX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
      if (u < 0) u = 0;
      else if (u > 1) u = 1;
    }

    // Bisection safety fallback if Newton did not converge
    let lo = 0;
    let hi = 1;
    if (Math.abs(sampleX(u) - t) > 1e-5) {
      u = t;
      for (let i = 0; i < 14; i++) {
        const x = sampleX(u);
        if (Math.abs(x - t) < 1e-6) break;
        if (x < t) lo = u;
        else hi = u;
        u = 0.5 * (lo + hi);
      }
    }

    return sampleY(u);
  };
}

export const EASE_DESCENT_Y = cubicBezier(0.22, 0.5, 0.16, 1);
export const EASE_DESCENT_S = cubicBezier(0.25, 0.55, 0.2, 1);
export const EASE_PAN_BACK = cubicBezier(0.55, 0, 0.12, 1);
export const EASE_FLIGHT_X = cubicBezier(0.45, 0, 0.2, 1);
export const EASE_FLIGHT_Y = cubicBezier(0.6, 0, 0.35, 1);
export const EASE_FLIGHT_SCALE = cubicBezier(0.35, 0, 0.25, 1);

export interface SpringState {
  value: number;
  velocity: number;
}

/**
 * Critically damped spring step (exact analytical solution).
 * omega = 16/s on rise, omega = 8.5/s on settle.
 */
export function stepCriticallyDampedSpring(
  state: SpringState,
  target: number,
  omega: number,
  dt: number
): boolean {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const diff = state.value - target;
  if (Math.abs(diff) < 1e-4 && Math.abs(state.velocity) < 1e-4) {
    state.value = target;
    state.velocity = 0;
    return false;
  }

  const exp = Math.exp(-omega * clampedDt);
  const a = diff;
  const b = state.velocity + omega * diff;

  state.value = target + (a + b * clampedDt) * exp;
  state.velocity = (state.velocity - omega * b * clampedDt) * exp;
  return true;
}

export interface FrameLayout {
  vw: number;
  vh: number;
  isCompact: boolean;
  s: number;
  u: number;
  fu: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  sideBandFramePx: number;
}

export const FRAME_W = 1440;
export const FRAME_H = 900;

/**
 * Computes the 1440x900 calibrated frame inside the stage container.
 * Desktop/landscape: contain-fit centered; world extends seamlessly beyond frame.
 * Portrait / small (vw < 820 or portrait with vw < 1100): s = vw / 1230, product mid-height (560) at 53% height.
 */
export function computeFrameLayout(vw: number, vh: number): FrameLayout {
  const safeW = Math.max(vw, 320);
  const safeH = Math.max(vh, 420);
  const isPortrait = safeH > safeW;
  const isCompact = safeW < 820 || (isPortrait && safeW < 1100);

  if (isCompact) {
    // One product fills the center with its neighbours peeking in from the sides
    const s = Math.min(safeW / 560, safeH / 950);
    const frameW = FRAME_W * s;
    const frameH = FRAME_H * s;
    const frameX = (safeW - frameW) / 2;
    const frameY = safeH * 0.49 - 508 * s;
    return {
      vw: safeW,
      vh: safeH,
      isCompact: true,
      s,
      u: 1,
      fu: s,
      frameX,
      frameY,
      frameW,
      frameH,
      sideBandFramePx: 0,
    };
  }

  const s = Math.min(safeW / FRAME_W, safeH / FRAME_H);
  const frameW = FRAME_W * s;
  const frameH = FRAME_H * s;
  const frameX = (safeW - frameW) / 2;
  const frameY = (safeH - frameH) / 2;
  const sideBandFramePx = Math.max(0, frameX / s);

  return {
    vw: safeW,
    vh: safeH,
    isCompact: false,
    s,
    u: s,
    fu: s,
    frameX,
    frameY,
    frameW,
    frameH,
    sideBandFramePx,
  };
}
