'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Gem,
  Layers,
  Scissors,
  Sparkles,
  Undo2,
  UserRound,
  Wand2,
} from 'lucide-react';
import {
  AR_BRIDAL_SUITE_BACKDROP,
  BridalLookSelection,
  BridalSlotKey,
  ITEM_BY_KEY,
  SLOT_META,
  SLOT_ORDER,
} from '../../data/bridalLookBuilderData';

export interface StageVisualSnapshot {
  image: string;
  filterCss: string;
  activeBadge: string;
}

interface BridalTryOnStageProps {
  isLight: boolean;
  look: BridalLookSelection;
  visual: StageVisualSnapshot;
  sweepTrigger: {
    id: number;
    slot: BridalSlotKey;
    fullSweep?: boolean;
  };
  activeCategoryFilter: string;
  canUndo: boolean;
  hoveredSlot: BridalSlotKey | null;
  lastChangedSlot: BridalSlotKey | null;
  changePulseKey: number;
  arMode: boolean;
  onToggleArMode: (next: boolean) => void;
  onUndo: () => void;
  onBrideProfileClick: () => void;
  onCycleSlot: (slot: BridalSlotKey, fromRail?: boolean) => void;
  onRunStylist: () => void;
  onHoverSlot: (slot: BridalSlotKey | null) => void;
  registerStripSlotRef: (slot: BridalSlotKey, el: HTMLButtonElement | null) => void;
}

const RAIL_SLOT_ICONS: Record<BridalSlotKey, React.ComponentType<{ className?: string }>> = {
  makeup: Sparkles,
  hair: Scissors,
  draping: Layers,
  nails: Gem,
};

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const BridalTryOnStage: React.FC<BridalTryOnStageProps> = ({
  isLight,
  look,
  visual,
  sweepTrigger,
  activeCategoryFilter,
  canUndo,
  hoveredSlot,
  lastChangedSlot,
  changePulseKey,
  arMode,
  onToggleArMode,
  onUndo,
  onBrideProfileClick,
  onCycleSlot,
  onRunStylist,
  onHoverSlot,
  registerStripSlotRef,
}) => {
  // Two-layer visual state for the clip-path sweep reveal
  const [oldVisual, setOldVisual] = useState<StageVisualSnapshot>(visual);
  const [newVisual, setNewVisual] = useState<StageVisualSnapshot>(visual);
  const [isSweeping, setIsSweeping] = useState(false);

  const oldLayerRef = useRef<HTMLDivElement | null>(null);
  const newLayerRef = useRef<HTMLDivElement | null>(null);
  const glintLineRef = useRef<HTMLDivElement | null>(null);
  const committedVisualRef = useRef<StageVisualSnapshot>(visual);
  const sweepRafRef = useRef<number | null>(null);
  const prevSweepIdRef = useRef<number>(sweepTrigger.id);

  // 360° drag-to-rotate state (DOM-driven for 60fps zero-re-render drag)
  const spinRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const dashedRingRef = useRef<SVGEllipseElement | null>(null);
  const ryRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const draggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartRyRef = useRef(0);
  const lastDragXRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  // One-shot AR scan line key
  const [arScanKey, setArScanKey] = useState(0);

  useEffect(() => {
    if (arMode) {
      setArScanKey((k) => k + 1);
    }
  }, [arMode]);

  // Continuous turntable dashed ring rotation + drag spring-back loop
  useEffect(() => {
    let rafId = 0;
    let dashOffset = 0;

    const tick = () => {
      // Smooth spring back when not dragging
      if (!draggingRef.current && Math.abs(ryRef.current) > 0.02) {
        ryRef.current *= 0.92;
        if (Math.abs(ryRef.current) <= 0.02) {
          ryRef.current = 0;
        }
        if (spinRef.current) {
          spinRef.current.style.transform = `rotateY(${ryRef.current.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(calc(-50% + ${(ryRef.current * 0.45).toFixed(2)}px))`;
        }
      }

      // Decay drag velocity and drive dashed SVG ring continuously
      dragVelocityRef.current *= 0.9;
      const baseSpeed = 0.14;
      const velocityBoost = Math.min(3.5, Math.abs(dragVelocityRef.current) * 0.25);
      const direction = dragVelocityRef.current < -0.1 ? -1 : 1;
      dashOffset = (dashOffset - (baseSpeed + velocityBoost) * direction) % 300;
      if (dashedRingRef.current) {
        dashedRingRef.current.setAttribute('stroke-dashoffset', dashOffset.toFixed(2));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Sweep-line clip-path reveal whenever sweepTrigger.id increments
  useEffect(() => {
    if (sweepTrigger.id === prevSweepIdRef.current) {
      committedVisualRef.current = visual;
      setOldVisual(visual);
      setNewVisual(visual);
      return;
    }
    prevSweepIdRef.current = sweepTrigger.id;

    if (sweepRafRef.current !== null) {
      window.cancelAnimationFrame(sweepRafRef.current);
      sweepRafRef.current = null;
    }

    const prevSnapshot = committedVisualRef.current;
    const nextSnapshot = visual;
    const imageChanged = prevSnapshot.image !== nextSnapshot.image;

    setOldVisual(prevSnapshot);
    setNewVisual(nextSnapshot);
    setIsSweeping(true);

    const [rangeStart, rangeEnd] =
      sweepTrigger.fullSweep || imageChanged
        ? [0.02, 0.99]
        : SLOT_META[sweepTrigger.slot].sweepRange;

    const duration = 720;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutQuad(t);
      const yFrac = rangeStart + (rangeEnd - rangeStart) * eased;
      const yPct = yFrac * 100;

      if (newLayerRef.current) {
        newLayerRef.current.style.clipPath = `inset(0 0 ${(100 - yPct).toFixed(2)}% 0)`;
      }
      if (oldLayerRef.current) {
        oldLayerRef.current.style.clipPath = `inset(${yPct.toFixed(2)}% 0 0 0)`;
      }
      if (glintLineRef.current) {
        glintLineRef.current.style.top = `${yPct.toFixed(2)}%`;
        glintLineRef.current.style.opacity = t < 0.08 ? `${t / 0.08}` : t > 0.9 ? `${(1 - t) / 0.1}` : '1';
      }

      if (t < 1) {
        sweepRafRef.current = window.requestAnimationFrame(step);
      } else {
        committedVisualRef.current = nextSnapshot;
        setOldVisual(nextSnapshot);
        if (newLayerRef.current) newLayerRef.current.style.clipPath = 'none';
        if (oldLayerRef.current) oldLayerRef.current.style.clipPath = 'none';
        if (glintLineRef.current) glintLineRef.current.style.opacity = '0';
        setIsSweeping(false);
        sweepRafRef.current = null;
      }
    };

    sweepRafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (sweepRafRef.current !== null) {
        window.cancelAnimationFrame(sweepRafRef.current);
      }
    };
  }, [sweepTrigger.id, sweepTrigger.slot, sweepTrigger.fullSweep, visual]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    lastDragXRef.current = e.clientX;
    dragStartRyRef.current = ryRef.current;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    const stepDx = e.clientX - lastDragXRef.current;
    lastDragXRef.current = e.clientX;
    dragVelocityRef.current = stepDx;

    const nextRy = Math.max(-34, Math.min(34, dragStartRyRef.current + dx * 0.22));
    ryRef.current = nextRy;

    if (spinRef.current) {
      spinRef.current.style.transform = `rotateY(${nextRy.toFixed(2)}deg)`;
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = `translateX(calc(-50% + ${(nextRy * 0.45).toFixed(2)}px))`;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const surfaceBtnClass = isLight
    ? 'bg-[#fbfaf8] text-[#151515] border-[#e4e1dc] shadow-[0_2px_10px_rgba(30,24,18,0.08)] hover:border-[#c9c3b8]'
    : 'bg-[#242E24] text-[#F7F5EE] border-[#384638] shadow-[0_4px_14px_rgba(0,0,0,0.34)] hover:border-[#B9A36A]';

  const activeBtnClass = isLight
    ? 'bg-[#151515] text-[#FFFFFF] border-[#151515] shadow-[0_6px_16px_rgba(21,21,21,0.22)]'
    : 'bg-[#B9A36A] text-[#181F18] border-[#B9A36A] shadow-[0_6px_16px_rgba(0,0,0,0.36)]';

  return (
    <div className="relative flex h-full min-h-[600px] w-full items-center justify-center overflow-hidden select-none lg:min-h-[760px]">
      {/* AR Bridal Suite Backdrop (fades & scales in when AR is toggled ON) */}
      <div
        aria-hidden={!arMode}
        className={`pointer-events-none absolute inset-x-[4%] top-[2%] bottom-[3%] overflow-hidden rounded-[16px] transition-all duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
          arMode ? 'scale-100 opacity-100' : 'scale-[0.96] opacity-0'
        }`}
      >
        <img
          src={AR_BRIDAL_SUITE_BACKDROP}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div
          className={`absolute inset-0 ${
            isLight
              ? 'bg-gradient-to-b from-[#F7F5EE]/15 via-transparent to-[#181512]/25'
              : 'bg-gradient-to-b from-[#181F18]/35 via-[#181F18]/15 to-[#181F18]/55'
          }`}
        />

        {/* White AR Corner Brackets */}
        <span className="absolute left-4 top-4 h-5 w-5 border-l-2 border-t-2 border-white/90" />
        <span className="absolute right-4 top-4 h-5 w-5 border-r-2 border-t-2 border-white/90" />
        <span className="absolute bottom-4 left-4 h-5 w-5 border-b-2 border-l-2 border-white/90" />
        <span className="absolute bottom-4 right-4 h-5 w-5 border-b-2 border-r-2 border-white/90" />

        {/* One-Shot AR Scan Line */}
        {arMode && (
          <div
            key={arScanKey}
            className="bridal-ar-scanline pointer-events-none absolute inset-x-0 h-[2px] bg-white/90 shadow-[0_0_16px_4px_rgba(255,255,255,0.85)]"
          />
        )}

        {/* AR Status Tag */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#151515]/75 px-3 py-1 backdrop-blur-md">
          <span className="flex items-center gap-2 text-[11px] font-medium tracking-[0.04em] text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ef4444]" />
            AR preview · bridal suite
          </span>
        </div>
      </div>

      {/* Top-Right 3D / AR Pill Toggle */}
      <div
        className={`absolute right-[4%] top-[3%] z-30 flex items-center rounded-full border p-0.5 backdrop-blur-md lg:right-[6%] ${
          isLight
            ? 'border-[#e4e1dc] bg-[#fbfaf8]/95 shadow-[0_2px_10px_rgba(30,24,18,0.07)]'
            : 'border-[#384638] bg-[#212A21]/95 shadow-[0_4px_14px_rgba(0,0,0,0.3)]'
        }`}
        role="group"
        aria-label="Preview environment mode"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0.5 top-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
            isLight ? 'bg-[#151515]' : 'bg-[#B9A36A]'
          }`}
          style={{ transform: arMode ? 'translateX(100%)' : 'translateX(0%)' }}
        />
        <button
          type="button"
          onClick={() => onToggleArMode(false)}
          className={`relative z-10 cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.06em] transition-colors ${
            !arMode
              ? isLight
                ? 'text-white'
                : 'text-[#181F18]'
              : isLight
                ? 'text-[#5e5c58]'
                : 'text-[#C6C9BC]'
          }`}
        >
          3D
        </button>
        <button
          type="button"
          onClick={() => onToggleArMode(true)}
          className={`relative z-10 cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.06em] transition-colors ${
            arMode
              ? isLight
                ? 'text-white'
                : 'text-[#181F18]'
              : isLight
                ? 'text-[#5e5c58]'
                : 'text-[#C6C9BC]'
          }`}
        >
          AR
        </button>
      </div>

      {/* Left Floating Round Icon Rail */}
      <div className="absolute left-[3%] top-[9%] z-30 flex flex-col gap-2 lg:left-[5%]">
        {/* 1. Undo */}
        <div className="group relative flex items-center">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo last bridal look change"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 hover:scale-[1.08] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 lg:h-10 lg:w-10 ${surfaceBtnClass}`}
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <span className="pointer-events-none absolute left-full ml-2.5 whitespace-nowrap rounded-full bg-[#151515] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
            Undo change
          </span>
        </div>

        {/* 2. Bride Profile */}
        <div className="group relative flex items-center">
          <button
            type="button"
            onClick={onBrideProfileClick}
            aria-label="Bride fit and lighting profile"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 hover:scale-[1.08] lg:h-10 lg:w-10 ${surfaceBtnClass}`}
          >
            <UserRound className="h-4 w-4" />
          </button>
          <span className="pointer-events-none absolute left-full ml-2.5 whitespace-nowrap rounded-full bg-[#151515] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
            Bride profile · Rajkot
          </span>
        </div>

        {/* 3–6. Dynamic Category Cycle Buttons (Makeup, Hairstyle, Draping, Nails) */}
        {SLOT_ORDER.map((slot) => {
          const Icon = RAIL_SLOT_ICONS[slot];
          const isSlotActive = activeCategoryFilter === slot;
          const activeItem = ITEM_BY_KEY[look[slot]];
          return (
            <div key={slot} className="group relative flex items-center">
              <button
                type="button"
                onClick={() => onCycleSlot(slot, true)}
                onMouseEnter={() => onHoverSlot(slot)}
                onMouseLeave={() => onHoverSlot(null)}
                aria-label={`Cycle ${SLOT_META[slot].label}: currently ${activeItem?.name}`}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 hover:scale-[1.08] lg:h-10 lg:w-10 ${
                  isSlotActive ? activeBtnClass : surfaceBtnClass
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
              <span className="pointer-events-none absolute left-full ml-2.5 whitespace-nowrap rounded-full bg-[#151515] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
                {SLOT_META[slot].shortLabel} · {activeItem?.name}
              </span>
            </div>
          );
        })}

        {/* 7. AI Bridal Stylist · Surprise Me */}
        <div className="group relative flex items-center">
          <button
            type="button"
            onClick={onRunStylist}
            aria-label="Bridal Stylist surprise curated look"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 hover:scale-[1.08] lg:h-10 lg:w-10 ${
              isLight
                ? 'border-[#737B4C]/35 bg-[#fbfaf8] text-[#737B4C] shadow-[0_2px_10px_rgba(30,24,18,0.08)] hover:bg-[#151515] hover:text-white'
                : 'border-[#B9A36A]/45 bg-[#242E24] text-[#B9A36A] shadow-[0_4px_14px_rgba(0,0,0,0.34)] hover:bg-[#B9A36A] hover:text-[#181F18]'
            }`}
          >
            <Wand2 className="h-4 w-4" />
          </button>
          <span className="pointer-events-none absolute left-full ml-2.5 whitespace-nowrap rounded-full bg-[#151515] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
            Bridal Stylist · Surprise me
          </span>
        </div>
      </div>

      {/* Right Floating Active Look Strip (4 Vertical Thumbnails) */}
      <div
        className={`absolute right-[3%] top-[12%] z-30 flex flex-col gap-1.5 rounded-[10px] border p-1.5 backdrop-blur-md lg:right-[4%] ${
          isLight
            ? 'border-[#e4e1dc] bg-[#fbfaf8]/95 shadow-[0_1px_1px_rgba(0,0,0,0.02),0_10px_30px_-16px_rgba(40,30,20,0.2)]'
            : 'border-[#334033] bg-[#212A21]/95 shadow-[0_12px_28px_rgba(0,0,0,0.42)]'
        }`}
        aria-label="Active bridal look pieces"
      >
        {SLOT_ORDER.map((slot) => {
          const item = ITEM_BY_KEY[look[slot]];
          const isHighlighted = hoveredSlot === slot;
          const justChanged = lastChangedSlot === slot;
          return (
            <button
              key={slot}
              ref={(el) => registerStripSlotRef(slot, el)}
              type="button"
              onClick={() => onCycleSlot(slot, false)}
              onMouseEnter={() => onHoverSlot(slot)}
              onMouseLeave={() => onHoverSlot(null)}
              title={`Click to change ${SLOT_META[slot].shortLabel}: ${item.name}`}
              className={`group relative h-[52px] w-[46px] cursor-pointer overflow-hidden rounded-[7px] border-[1.5px] transition-all duration-200 lg:h-[60px] lg:w-[54px] ${
                isHighlighted
                  ? isLight
                    ? 'border-[#151515] scale-[1.03]'
                    : 'border-[#B9A36A] scale-[1.03]'
                  : isLight
                    ? 'border-transparent bg-[#ebe9e5] hover:border-[#151515]'
                    : 'border-transparent bg-[#181F18] hover:border-[#B9A36A]'
              }`}
            >
              <img
                key={justChanged ? `${item.key}-${changePulseKey}` : item.key}
                src={item.thumb}
                alt={item.name}
                style={{ objectPosition: item.thumbPosition }}
                className={`h-full w-full object-cover ${justChanged ? 'bridal-strip-pop' : ''}`}
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-1 pb-0.5 pt-2 text-[8px] font-semibold uppercase tracking-[0.08em] text-white">
                {SLOT_META[slot].shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Standing Bride Figure + White 360° Turntable Platform */}
      <div className="relative z-10 flex h-[600px] w-[320px] flex-col items-center justify-end pb-10 sm:h-[660px] sm:w-[360px] lg:h-[750px] lg:w-[420px]">
        {/* White 360° Turntable Platform positioned directly under bride's feet */}
        <div
          className="group/tt pointer-events-auto absolute bottom-[18px] left-1/2 z-[1] h-[112px] w-[108%] -translate-x-1/2 sm:h-[124px] lg:h-[136px]"
          aria-hidden="true"
        >
          {/* Side Bevel Ellipse */}
          <div
            className="absolute inset-x-0 bottom-0 top-[16%] rounded-[50%]"
            style={{
              background: isLight
                ? 'linear-gradient(180deg, #e2dfda 0%, #d3cfc8 100%)'
                : 'linear-gradient(180deg, #2b352b 0%, #1c241c 100%)',
              boxShadow: isLight
                ? '0 22px 34px -18px rgba(45, 34, 22, 0.28)'
                : '0 24px 40px -16px rgba(0, 0, 0, 0.62)',
            }}
          />

          {/* Top Radial Face Ellipse */}
          <div
            className="absolute inset-x-0 bottom-[16%] top-0 rounded-[50%]"
            style={{
              background: isLight
                ? 'radial-gradient(ellipse at 50% 38%, #fdfcfb 0%, #f3f1ee 60%, #e7e4df 100%)'
                : 'radial-gradient(ellipse at 50% 38%, #344134 0%, #283328 60%, #1f281f 100%)',
              border: isLight ? '1px solid rgba(255,255,255,0.85)' : '1px solid rgba(185,163,106,0.18)',
            }}
          >
            {/* Continuously rotating dashed SVG ring */}
            <svg
              viewBox="0 0 360 110"
              className="h-full w-full overflow-visible"
              preserveAspectRatio="none"
            >
              <ellipse
                ref={dashedRingRef}
                cx="180"
                cy="55"
                rx="156"
                ry="42"
                fill="none"
                stroke={isLight ? 'rgba(0,0,0,0.13)' : 'rgba(247,245,238,0.2)'}
                strokeWidth="1.2"
                strokeDasharray="3 5"
                pathLength={300}
              />
            </svg>
          </div>

          {/* ⟲ 360° ⟳ Label on Platform Front Lip */}
          <div
            className={`absolute bottom-[2px] left-1/2 flex -translate-x-1/2 items-center gap-2 text-[10px] font-semibold tracking-[0.14em] ${
              isLight ? 'text-[#5e5c58]' : 'text-[#C6C9BC]'
            }`}
          >
            <span className="inline-block transition-transform duration-300 group-hover/tt:-translate-x-1">
              ⟲
            </span>
            <span>360°</span>
            <span className="inline-block transition-transform duration-300 group-hover/tt:translate-x-1">
              ⟳
            </span>
          </div>
        </div>

        {/* Dynamic Foot Contact Shadow */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[64px] left-1/2 z-[2] h-[22px] w-[52%] -translate-x-1/2 rounded-[50%] blur-[2px] sm:bottom-[70px] lg:bottom-[76px]"
          style={{
            background: isLight
              ? 'radial-gradient(ellipse at center, rgba(28, 22, 16, 0.28) 0%, rgba(28, 22, 16, 0) 72%)'
              : 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.56) 0%, rgba(0, 0, 0, 0) 72%)',
          }}
        />

        {/* Interactive 3D Perspective Standing Bride Figure */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ perspective: '1600px', touchAction: 'pan-y' }}
          className={`relative z-[4] h-[91%] w-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          aria-label="Interactive 360 degree bridal preview. Drag horizontally to rotate."
        >
          <div
            ref={spinRef}
            style={{ transformOrigin: '50% 100%', willChange: 'transform' }}
            className="relative h-full w-full"
          >
            {/* Base / Old Layer (visible below the sweep line during transition) */}
            <div
              ref={oldLayerRef}
              className="pointer-events-none absolute inset-0 flex items-end justify-center"
            >
              <img
                src={oldVisual.image}
                alt="Current bridal look preview"
                draggable={false}
                style={{ filter: oldVisual.filterCss }}
                className="h-full w-full object-contain object-bottom drop-shadow-[0_16px_26px_rgba(32,24,18,0.14)]"
              />
            </div>

            {/* New Layer (revealed above the sweep line during transition) */}
            <div
              ref={newLayerRef}
              className="pointer-events-none absolute inset-0 flex items-end justify-center"
              style={{ opacity: isSweeping ? 1 : 0 }}
            >
              <img
                src={newVisual.image}
                alt="Updated bridal look preview"
                draggable={false}
                style={{ filter: newVisual.filterCss }}
                className="h-full w-full object-contain object-bottom drop-shadow-[0_16px_26px_rgba(32,24,18,0.14)]"
              />
            </div>

            {/* Glowing 2px White Sweep Glint Line */}
            <div
              ref={glintLineRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[12%] z-20 h-[2px] rounded-full bg-white opacity-0"
              style={{
                boxShadow:
                  '0 0 18px 3px rgba(255,255,255,0.92), 0 0 6px 1px rgba(255,255,255,1)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
