'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Clock, Layers } from 'lucide-react';
import { SignaturePackageItem } from '../../data/salonPackages';

interface PackageCardDeckProps {
  packages: SignaturePackageItem[];
  activeIndex: number;
  isLight: boolean;
  onSelectIndex: (index: number) => void;
}

export const PackageCardDeck: React.FC<PackageCardDeckProps> = ({
  packages,
  activeIndex,
  isLight,
  onSelectIndex,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState<{ rx: number; ry: number; glareX: number }>({
    rx: 0,
    ry: 0,
    glareX: 50,
  });

  const count = packages.length;
  const activePkg = packages[activeIndex] ?? packages[0];

  const handleStep = (delta: number) => {
    if (count <= 1) return;
    onSelectIndex((activeIndex + delta + count) % count);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 6.5).toFixed(2)),
      ry: Number((nx * 8).toFixed(2)),
      glareX: Math.round(((e.clientX - rect.left) / rect.width) * 100),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, glareX: 50 });
  };

  if (!activePkg) return null;

  return (
    <div className="flex flex-col items-center">
      {/* 3D Interactive Stacked Pass Deck */}
      <div
        className="relative w-full max-w-[440px] h-[465px] sm:h-[490px] select-none"
        style={{ perspective: '1300px' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {packages.map((pkg, idx) => {
          // Shortest cyclic offset in [-count/2, count/2]
          let rel = idx - activeIndex;
          if (count > 2) {
            if (rel > count / 2) rel -= count;
            if (rel < -count / 2) rel += count;
          }

          const absRel = Math.abs(rel);
          const isFront = rel === 0;
          const isVisible = absRel <= 2;

          if (!isVisible) return null;

          const translateX = prefersReducedMotion ? 0 : rel * 20;
          const translateY = prefersReducedMotion ? absRel * 6 : absRel * 14;
          const scale = 1 - absRel * 0.065;
          const rotateZ = prefersReducedMotion ? 0 : rel * 3.2;
          const rotateY = prefersReducedMotion
            ? 0
            : isFront
              ? tilt.ry
              : -rel * 6;
          const rotateX = prefersReducedMotion
            ? 0
            : isFront
              ? tilt.rx
              : 0;
          const zIndex = 30 - absRel * 8;
          const opacity = isFront ? 1 : absRel === 1 ? 0.86 : 0.62;

          const paidSharePct =
            pkg.listedTotalValue > 0
              ? Math.max(8, Math.min(100, Math.round((pkg.priceValue / pkg.listedTotalValue) * 100)))
              : 100;

          return (
            <motion.div
              key={pkg.id}
              drag={isFront && count > 1 && !prefersReducedMotion ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.28}
              onDragEnd={(_, info) => {
                if (info.offset.x < -55 || info.velocity.x < -300) {
                  handleStep(1);
                } else if (info.offset.x > 55 || info.velocity.x > 300) {
                  handleStep(-1);
                }
              }}
              onClick={() => {
                if (!isFront) onSelectIndex(idx);
              }}
              animate={{
                x: translateX,
                y: translateY,
                scale,
                rotateZ,
                rotateY,
                rotateX,
                opacity,
              }}
              transition={{
                type: 'spring',
                stiffness: 240,
                damping: 25,
                mass: 0.72,
              }}
              style={{
                zIndex,
                transformStyle: 'preserve-3d',
                backgroundColor: pkg.theme.surfaceBg,
                borderColor: pkg.theme.borderTint,
                boxShadow: isFront
                  ? isLight
                    ? '0 28px 58px -24px rgba(34, 36, 32, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                    : '0 28px 64px -22px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
                  : '0 14px 32px -18px rgba(0, 0, 0, 0.45)',
              }}
              className={`absolute inset-x-0 top-0 h-[445px] sm:h-[468px] overflow-hidden rounded-[24px] border p-6 sm:p-7 flex flex-col justify-between ${
                isFront ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
              }`}
              aria-hidden={!isFront}
            >
              {/* Specular Glare Sweep on Front Card */}
              {isFront && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(118deg, transparent ${tilt.glareX - 25}%, rgba(255, 248, 224, 0.08) ${tilt.glareX}%, transparent ${tilt.glareX + 25}%)`,
                  }}
                />
              )}

              {/* Recessed Architectural Hairline Inner Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-[16px] border"
                style={{ borderColor: 'rgba(229, 206, 146, 0.18)' }}
              />

              {/* Top Editorial Index & Validity Meta */}
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="font-mono font-semibold uppercase tracking-[0.18em] tabular-nums"
                    style={{ color: pkg.theme.accentHex }}
                  >
                    Pass {pkg.indexLabel} · {pkg.groupLabel}
                  </span>
                  <span
                    className="font-mono text-[11px] tabular-nums"
                    style={{ color: pkg.theme.accentMutedHex }}
                  >
                    {pkg.validity}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#FFFFFF] [text-wrap:balance]">
                  {pkg.name}
                </h3>

                {/* Key Metrics Inline (Zero Pills) */}
                <div
                  className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                  style={{ color: pkg.theme.accentMutedHex }}
                >
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    {pkg.serviceCount} {pkg.serviceCount === 1 ? 'treatment' : 'treatments'}
                    {pkg.totalSessions > pkg.serviceCount && ` · ${pkg.totalSessions} visits`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {pkg.totalDurationLabel}
                  </span>
                </div>
              </div>

              {/* Middle Preview of Top Services */}
              <div className="relative z-10 my-4 border-y border-[#FFFFFF]/12 py-4">
                <ul className="space-y-2.5">
                  {pkg.services.slice(0, 4).map((svc) => (
                    <li
                      key={svc.id}
                      className="flex items-center justify-between gap-3 text-[13px]"
                    >
                      <span className="flex items-center gap-2 min-w-0 text-[#FAF8F2]">
                        <Check
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: pkg.theme.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {svc.name}
                          {svc.quantity > 1 ? ` × ${svc.quantity}` : ''}
                        </span>
                      </span>
                      <span
                        className="shrink-0 font-mono text-xs tabular-nums"
                        style={{ color: pkg.theme.accentMutedHex }}
                      >
                        {svc.listedValueLabel}
                      </span>
                    </li>
                  ))}
                  {pkg.services.length > 4 && (
                    <li
                      className="pl-5 text-xs font-medium"
                      style={{ color: pkg.theme.accentHex }}
                    >
                      + {pkg.services.length - 4} more included in itinerary →
                    </li>
                  )}
                </ul>
              </div>

              {/* Bottom Bundle Price + Visual Value Ratio Meter */}
              <div className="relative z-10 space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <span
                      className="block text-[11px] uppercase tracking-[0.14em]"
                      style={{ color: pkg.theme.accentMutedHex }}
                    >
                      Bundle Rate
                    </span>
                    <div className="mt-0.5 flex items-baseline gap-2.5">
                      <span className="font-display text-3xl sm:text-[34px] font-semibold tracking-tight tabular-nums text-[#FFFFFF]">
                        {pkg.priceLabel}
                      </span>
                      {pkg.savingsAmount > 0 && (
                        <span
                          className="font-mono text-sm line-through tabular-nums opacity-70"
                          style={{ color: pkg.theme.accentMutedHex }}
                        >
                          {pkg.listedTotalLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  {pkg.savingsPercent > 0 && (
                    <div className="text-right">
                      <span
                        className="block font-mono text-sm font-bold tabular-nums"
                        style={{ color: pkg.theme.accentHex }}
                      >
                        {pkg.savingsPercent}% Saved
                      </span>
                      <span
                        className="block font-mono text-[11px] tabular-nums"
                        style={{ color: pkg.theme.accentMutedHex }}
                      >
                        Save {pkg.savingsLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Live Savings vs Bundle Cost Meter */}
                <div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: pkg.theme.surfaceDeep }}
                    aria-label={`Bundle covers ${pkg.savingsPercent}% savings against listed value`}
                  >
                    <motion.div
                      initial={false}
                      animate={{ width: `${paidSharePct}%` }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: pkg.theme.accentHex }}
                    />
                  </div>
                  <div
                    className="mt-1.5 flex items-center justify-between text-[10px] font-mono tracking-[0.08em] uppercase tabular-nums"
                    style={{ color: pkg.theme.accentMutedHex }}
                  >
                    <span>You pay {paidSharePct}%</span>
                    <span>Value {pkg.listedTotalLabel}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Deck Step Controls */}
      <div className="mt-2 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          disabled={count <= 1}
          aria-label="Previous package card"
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default focus-ring ${
            isLight
              ? 'border-[#394638]/22 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/55'
              : 'border-[#E2CB92]/26 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/60'
          }`}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          aria-live="polite"
          className={`font-mono text-xs font-semibold tracking-[0.14em] tabular-nums ${
            isLight ? 'text-[#545A4F]' : 'text-[#CDD5C2]'
          }`}
        >
          {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={() => handleStep(1)}
          disabled={count <= 1}
          aria-label="Next package card"
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default focus-ring ${
            isLight
              ? 'border-[#394638]/22 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/55'
              : 'border-[#E2CB92]/26 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/60'
          }`}
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p
        className={`mt-2 text-center text-xs ${
          isLight ? 'text-[#545A4F]' : 'text-[#A3AC96]'
        }`}
      >
        Drag card left or right, or tap the stack to flip passes
      </p>
    </div>
  );
};
