'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { SpecialOfferItem, formatINR } from '../../data/specialOffersData';
import { FoilScratchCode } from './FoilScratchCode';

interface WaxEnvelopeStageProps {
  offer: SpecialOfferItem;
  isLight: boolean;
  isOpened: boolean;
  isCodeRevealed: boolean;
  selectedAddOnIds: string[];
  totalPrice: number;
  totalRegular: number;
  totalSavings: number;
  whatsappClaimUrl: string;
  stageBgHex: string;
  onOpenEnvelope: (offerId: string) => void;
  onCloseEnvelope: (offerId: string) => void;
  onToggleAddOn: (addOnId: string) => void;
  onResetAddOns: () => void;
  onRevealCode: (offerId: string) => void;
  onPrevOffer: () => void;
  onNextOffer: () => void;
}

const FOIL_SPARKS = [
  { x: -92, y: -64, size: 6, delay: 0 },
  { x: -64, y: -96, size: 5, delay: 0.03 },
  { x: -24, y: -112, size: 7, delay: 0.01 },
  { x: 26, y: -108, size: 5, delay: 0.04 },
  { x: 68, y: -92, size: 6, delay: 0.02 },
  { x: 96, y: -58, size: 5, delay: 0.05 },
  { x: -104, y: -12, size: 4, delay: 0.02 },
  { x: 108, y: -16, size: 4, delay: 0.03 },
  { x: -72, y: 42, size: 5, delay: 0.04 },
  { x: 74, y: 40, size: 5, delay: 0.01 },
];

export const WaxEnvelopeStage: React.FC<WaxEnvelopeStageProps> = ({
  offer,
  isLight,
  isOpened,
  isCodeRevealed,
  selectedAddOnIds,
  totalPrice,
  totalRegular,
  totalSavings,
  whatsappClaimUrl,
  stageBgHex,
  onOpenEnvelope,
  onCloseEnvelope,
  onToggleAddOn,
  onResetAddOns,
  onRevealCode,
  onPrevOffer,
  onNextOffer,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState<{ rx: number; ry: number; glareX: number }>({
    rx: 0,
    ry: 0,
    glareX: 50,
  });
  const [isUnsealing, setIsUnsealing] = useState(false);
  const [isSealHovered, setIsSealHovered] = useState(false);

  const { stationery } = offer;
  const baseSavings = offer.regularPrice - offer.offerPrice;

  const handleTriggerUnseal = () => {
    if (isOpened || isUnsealing) return;
    if (prefersReducedMotion) {
      onOpenEnvelope(offer.id);
      return;
    }
    setIsUnsealing(true);
    window.setTimeout(() => {
      onOpenEnvelope(offer.id);
      setIsUnsealing(false);
    }, 460);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse' || isOpened) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 8).toFixed(2)),
      ry: Number((nx * 10).toFixed(2)),
      glareX: Math.round(((e.clientX - rect.left) / rect.width) * 100),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, glareX: 50 });
    setIsSealHovered(false);
  };

  return (
    <div className="relative mx-auto w-full max-w-[1060px]">
      <AnimatePresence mode="wait">
        {!isOpened ? (
          /* ================================================================
             STATE A: SCULPTURAL 3D WAX-SEALED LUXURY SALON ENVELOPE
             ================================================================ */
          <motion.div
            key={`sealed-${offer.id}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -14, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col items-center py-4 sm:py-6"
            style={{ perspective: '1500px' }}
          >
            {/* Desktop Flanking Previous / Next Arrows */}
            <button
              type="button"
              onClick={onPrevOffer}
              aria-label="Previous offer invitation"
              className={`hidden md:inline-flex absolute left-0 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full border transition-transform duration-200 hover:-translate-x-0.5 cursor-pointer focus-ring ${
                isLight
                  ? 'border-[#394638]/20 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/45 shadow-sm'
                  : 'border-[#E2CB92]/25 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/55'
              }`}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNextOffer}
              aria-label="Next offer invitation"
              className={`hidden md:inline-flex absolute right-0 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full border transition-transform duration-200 hover:translate-x-0.5 cursor-pointer focus-ring ${
                isLight
                  ? 'border-[#394638]/20 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/45 shadow-sm'
                  : 'border-[#E2CB92]/25 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/55'
              }`}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* 3D Interactive Envelope Object */}
            <motion.div
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              animate={{
                rotateX: prefersReducedMotion ? 0 : tilt.rx,
                rotateY: prefersReducedMotion ? 0 : tilt.ry,
              }}
              transition={{ type: 'spring', stiffness: 210, damping: 24, mass: 0.65 }}
              className="relative w-full max-w-[760px] select-none"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Soft studio table contact shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-7 left-1/2 h-12 w-[84%] -translate-x-1/2 rounded-full blur-2xl"
                style={{
                  background: isLight
                    ? 'rgba(34, 36, 32, 0.24)'
                    : 'rgba(0, 0, 0, 0.62)',
                }}
              />

              {/* Peeking Golden Privilege Ticket tucked inside envelope mouth */}
              <motion.div
                aria-hidden="true"
                animate={{
                  y: isUnsealing ? -68 : isSealHovered ? -16 : -4,
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="relative z-10 mx-auto w-[90%] rounded-t-2xl border-x border-t px-6 pt-3.5 pb-6 shadow-md"
                style={{
                  background: 'linear-gradient(135deg, #FAF6EA 0%, #EFE5CC 100%)',
                  borderColor: 'rgba(185, 163, 106, 0.55)',
                  marginBottom: '-22px',
                }}
              >
                <div className="flex items-center justify-between gap-4 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#394638]">
                  <span>Nita’s Salon · Invitation {offer.index}</span>
                  <span className="font-mono tabular-nums text-[#79543C]">
                    {formatINR(offer.offerPrice)} · {offer.savingsHeadline}
                  </span>
                </div>
              </motion.div>

              {/* Main Heavy Stationery Envelope Body */}
              <div
                onClick={handleTriggerUnseal}
                className="relative z-20 overflow-hidden rounded-[22px] border cursor-pointer"
                style={{
                  backgroundColor: stationery.envelopeBase,
                  borderColor: 'rgba(226, 203, 146, 0.34)',
                  boxShadow:
                    '0 28px 60px -24px rgba(10, 14, 10, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
                }}
              >
                {/* Dynamic diagonal foil light sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(115deg, transparent ${tilt.glareX - 24}%, rgba(255, 248, 226, 0.08) ${tilt.glareX}%, transparent ${tilt.glareX + 24}%)`,
                  }}
                />

                {/* Recessed Envelope Interior Backing */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[56%]"
                  style={{
                    background: `linear-gradient(180deg, ${stationery.envelopeDeep} 0%, ${stationery.envelopeBase} 100%)`,
                  }}
                />

                {/* Left & Right Folded Stationery Side Flaps */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    backgroundColor: stationery.envelopeBase,
                    clipPath: 'polygon(0 0, 48% 52%, 0 100%)',
                    opacity: 0.94,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    backgroundColor: stationery.envelopeBase,
                    clipPath: 'polygon(100% 0, 52% 52%, 100% 100%)',
                    opacity: 0.94,
                  }}
                />

                {/* Bottom Envelope Pocket Fold with Crisp Seam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: `linear-gradient(180deg, ${stationery.envelopeBase} 35%, ${stationery.envelopeDeep} 100%)`,
                    clipPath: 'polygon(0 100%, 50% 42%, 100% 100%)',
                    filter: 'drop-shadow(0 -6px 14px rgba(0, 0, 0, 0.28))',
                  }}
                />

                {/* Fine Gold Hairline Envelope Seam Accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-3.5 z-20 rounded-[14px] border"
                  style={{ borderColor: 'rgba(226, 203, 146, 0.22)' }}
                />

                {/* 3D Animated Top Triangular Flap */}
                <motion.div
                  aria-hidden="true"
                  animate={{
                    rotateX: isUnsealing ? -168 : 0,
                  }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[56%]"
                  style={{
                    transformOrigin: 'top center',
                    transformStyle: 'preserve-3d',
                    filter: 'drop-shadow(0 14px 20px rgba(0, 0, 0, 0.34))',
                  }}
                >
                  <div
                    className="h-full w-full"
                    style={{
                      background: `linear-gradient(180deg, ${stationery.envelopeFlap} 0%, ${stationery.envelopeBase} 100%)`,
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                    }}
                  />
                </motion.div>

                {/* Envelope Content Layer (Top Stamp + Center Wax Seal + Bottom Invitation Face) */}
                <div className="relative z-30 flex min-h-[370px] sm:min-h-[410px] flex-col justify-between px-6 py-7 sm:px-10 sm:py-9">
                  {/* Top Embossed Corner Meta */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p
                        className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em]"
                        style={{ color: stationery.foilAccent }}
                      >
                        Nita’s Salon · Rajkot
                      </p>
                      <p className="mt-0.5 text-xs text-[#E4E7DC]">
                        {offer.categoryLabel} · {offer.durationLabel}
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className="font-mono text-xs sm:text-sm font-bold tracking-[0.14em] tabular-nums"
                        style={{ color: stationery.foilAccent }}
                      >
                        {offer.savingsHeadline}
                      </span>
                      <span className="block text-[11px] text-[#D7DDD0] tabular-nums">
                        Save {formatINR(baseSavings)}
                      </span>
                    </div>
                  </div>

                  {/* Center Sculpted 3D Wax Seal Button */}
                  <div className="relative my-5 flex flex-col items-center justify-center">
                    {/* Gold foil micro-burst when unsealing */}
                    {isUnsealing && !prefersReducedMotion && (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        {FOIL_SPARKS.map((spark, i) => (
                          <motion.span
                            key={i}
                            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                            animate={{ x: spark.x, y: spark.y, opacity: 0, scale: 0.3 }}
                            transition={{ duration: 0.45, delay: spark.delay, ease: 'easeOut' }}
                            className="absolute rounded-full"
                            style={{
                              width: spark.size,
                              height: spark.size,
                              backgroundColor: stationery.foilAccent,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <motion.button
                      type="button"
                      onMouseEnter={() => setIsSealHovered(true)}
                      onMouseLeave={() => setIsSealHovered(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTriggerUnseal();
                      }}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                      animate={
                        isUnsealing
                          ? { scale: 1.18, opacity: 0 }
                          : { scale: 1, opacity: 1 }
                      }
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      aria-label={`Unseal ${offer.title} invitation envelope`}
                      className="group relative flex h-[86px] w-[86px] sm:h-[96px] sm:w-[96px] items-center justify-center rounded-full cursor-pointer focus-ring"
                      style={{
                        background: `radial-gradient(circle at 32% 28%, ${stationery.waxHighlight} 0%, ${stationery.waxBase} 62%, rgba(20, 12, 10, 0.92) 100%)`,
                        boxShadow:
                          '0 14px 28px -6px rgba(0, 0, 0, 0.58), inset 0 2px 5px rgba(255, 240, 220, 0.34), inset 0 -4px 8px rgba(0, 0, 0, 0.38)',
                      }}
                    >
                      {/* Outer organic wax rim */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-[7px] rounded-full border"
                        style={{
                          borderColor: 'rgba(255, 240, 215, 0.34)',
                          boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.32)',
                        }}
                      />
                      {/* Embossed Serif Monogram "N" */}
                      <span className="font-display text-3xl sm:text-[34px] font-semibold leading-none tracking-tight text-[#FFF7E6] drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">
                        N
                      </span>
                    </motion.button>

                    <span
                      className="mt-3 text-xs font-semibold tracking-[0.08em] uppercase"
                      style={{ color: stationery.foilAccent }}
                    >
                      Tap seal to open invitation
                    </span>
                  </div>

                  {/* Lower Envelope Face Title & Rate */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-t border-[#FFFFFF]/12 pt-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl sm:text-[30px] font-semibold tracking-[-0.025em] leading-tight text-[#FFFFFF] [text-wrap:balance]">
                        {offer.title}
                      </h3>
                      <p className="mt-1 max-w-[46ch] text-xs sm:text-[13px] text-[#DCE1D4] line-clamp-2">
                        {offer.subtitle}
                      </p>
                    </div>

                    <div className="shrink-0 sm:text-right">
                      <span className="font-mono text-xs line-through tabular-nums text-[#C9CFC0] mr-2 sm:mr-0 sm:block">
                        {formatINR(offer.regularPrice)}
                      </span>
                      <span className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#FFFFFF]">
                        {formatINR(offer.offerPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          /* ================================================================
             STATE B: UNSEALED PERFORATED COUTURE PRIVILEGE TICKET
             ================================================================ */
          <motion.div
            key={`opened-${offer.id}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div
              className={`relative grid grid-cols-1 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,0.88fr)] overflow-hidden rounded-[24px] border ${
                isLight
                  ? 'border-[#394638]/18 bg-[#FFFFFF] shadow-[0_30px_70px_-30px_rgba(34,36,32,0.28)]'
                  : 'border-[#E2CB92]/28 bg-[#202920] shadow-[0_30px_76px_-26px_rgba(0,0,0,0.72)]'
              }`}
            >
              {/* LEFT MAIN TICKET FACE */}
              <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:pr-10">
                {/* Top Ticket Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`flex flex-wrap items-center gap-2 text-xs ${
                      isLight ? 'text-[#545A4F]' : 'text-[#CDD5C2]'
                    }`}
                  >
                    <span className="font-mono font-semibold tabular-nums">
                      Invitation {offer.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{offer.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{offer.durationLabel}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCloseEnvelope(offer.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-ring ${
                      isLight
                        ? 'text-[#394638] hover:text-[#1D241C]'
                        : 'text-[#E2CB92] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Close envelope</span>
                  </button>
                </div>

                {/* Editorial Character Portrait Arch + Offer Title */}
                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div
                    className="relative flex h-[156px] w-[124px] shrink-0 items-end justify-center overflow-hidden rounded-t-[62px] rounded-b-2xl border self-start"
                    style={{
                      backgroundColor: isLight
                        ? stationery.archTintLight
                        : stationery.archTintDark,
                      borderColor: isLight
                        ? 'rgba(57, 70, 56, 0.14)'
                        : 'rgba(226, 203, 146, 0.22)',
                    }}
                  >
                    <img
                      src={offer.characterImage}
                      alt={offer.characterAlt}
                      referrerPolicy="no-referrer"
                      className="h-[148px] w-auto object-contain object-bottom select-none"
                      draggable={false}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold ${
                        isLight ? 'text-[#737B4C]' : 'text-[#E2CB92]'
                      }`}
                    >
                      {offer.validityLabel}
                    </p>
                    <h3
                      className={`mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-tight [text-wrap:balance] ${
                        isLight ? 'text-[#222420]' : 'text-[#FFFFFF]'
                      }`}
                    >
                      {offer.title}
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        isLight ? 'text-[#545A4F]' : 'text-[#CDD5C2]'
                      }`}
                    >
                      {offer.subtitle}
                    </p>
                  </div>
                </div>

                {/* Included Rituals Grid */}
                <div
                  className={`mt-6 border-t pt-5 ${
                    isLight ? 'border-[#394638]/12' : 'border-[#E2CB92]/16'
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                      isLight ? 'text-[#545A4F]' : 'text-[#C6CEBC]'
                    }`}
                  >
                    Included studio rituals
                  </p>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {offer.highlights.map((line) => (
                      <li key={line} className="flex items-start gap-2.5 text-[13px] leading-snug">
                        <Check
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            isLight ? 'text-[#737B4C]' : 'text-[#E2CB92]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={isLight ? 'text-[#2A2E27]' : 'text-[#ECF0E6]'}>
                          {line}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interactive Ink-Stamped Bonus Perks */}
                <div
                  className={`mt-6 border-t pt-5 ${
                    isLight ? 'border-[#394638]/12' : 'border-[#E2CB92]/16'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                        isLight ? 'text-[#545A4F]' : 'text-[#C6CEBC]'
                      }`}
                    >
                      Stamp bonus perks onto ticket
                    </p>
                    {selectedAddOnIds.length > 0 && (
                      <button
                        type="button"
                        onClick={onResetAddOns}
                        className={`inline-flex items-center gap-1 text-xs font-medium hover:underline cursor-pointer whitespace-nowrap shrink-0 focus-ring ${
                          isLight ? 'text-[#545A4F]' : 'text-[#CDD5C2]'
                        }`}
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-2">
                    {offer.addOns.map((addon) => {
                      const isAdded = selectedAddOnIds.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          aria-pressed={isAdded}
                          onClick={() => onToggleAddOn(addon.id)}
                          className={`group flex w-full min-h-[46px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-ring ${
                            isAdded
                              ? isLight
                                ? 'border-[#394638] bg-[#394638]/6 text-[#222420]'
                                : 'border-[#E2CB92] bg-[#E2CB92]/12 text-[#FFFFFF]'
                              : isLight
                                ? 'border-[#394638]/14 bg-transparent hover:border-[#394638]/35 text-[#222420]'
                                : 'border-[#E2CB92]/18 bg-transparent hover:border-[#E2CB92]/42 text-[#ECF0E6]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                isAdded
                                  ? isLight
                                    ? 'border-[#394638] bg-[#394638] text-[#FFFFFF]'
                                    : 'border-[#E2CB92] bg-[#E2CB92] text-[#181F18]'
                                  : isLight
                                    ? 'border-[#394638]/30 text-[#394638]'
                                    : 'border-[#E2CB92]/35 text-[#E2CB92]'
                              }`}
                            >
                              {isAdded ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Plus className="h-3 w-3" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <span className="block truncate text-[13px] font-semibold">
                                {addon.label}
                              </span>
                              <span
                                className={`block text-[11px] ${
                                  isLight ? 'text-[#545A4F]' : 'text-[#C2CBB8]'
                                }`}
                              >
                                {addon.note} · Regular {formatINR(addon.regularPrice)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {isAdded && (
                              <span
                                className={`hidden sm:inline-block -rotate-3 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] uppercase ${
                                  isLight
                                    ? 'border-[#737B4C] text-[#394638]'
                                    : 'border-[#E2CB92] text-[#E2CB92]'
                                }`}
                              >
                                Added
                              </span>
                            )}
                            <span
                              className={`font-mono text-xs font-bold tabular-nums ${
                                addon.price === 0
                                  ? isLight
                                    ? 'text-[#737B4C]'
                                    : 'text-[#E2CB92]'
                                  : isLight
                                    ? 'text-[#222420]'
                                    : 'text-[#FFFFFF]'
                              }`}
                            >
                              {addon.price === 0 ? 'Free' : `+${formatINR(addon.price)}`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT TEAR-OFF CLAIM STUB (Deep Couture Stationery Surface with Semicircular Notches) */}
              <div
                className="relative flex flex-col justify-between p-6 sm:p-8 lg:pl-10 border-t-2 border-dashed lg:border-t-0 lg:border-l-2"
                style={{
                  backgroundColor: stationery.envelopeDeep,
                  borderColor: 'rgba(226, 203, 146, 0.32)',
                }}
              >
                {/* Authentic Semicircular Ticket Perforation Cutout Notches */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden lg:block absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full border"
                  style={{
                    backgroundColor: stageBgHex,
                    borderColor: isLight
                      ? 'rgba(57, 70, 56, 0.18)'
                      : 'rgba(226, 203, 146, 0.28)',
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden lg:block absolute -left-3.5 -bottom-3.5 h-7 w-7 rounded-full border"
                  style={{
                    backgroundColor: stageBgHex,
                    borderColor: isLight
                      ? 'rgba(57, 70, 56, 0.18)'
                      : 'rgba(226, 203, 146, 0.28)',
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none lg:hidden absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full border"
                  style={{
                    backgroundColor: stageBgHex,
                    borderColor: isLight
                      ? 'rgba(57, 70, 56, 0.18)'
                      : 'rgba(226, 203, 146, 0.28)',
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none lg:hidden absolute -right-3.5 -top-3.5 h-7 w-7 rounded-full border"
                  style={{
                    backgroundColor: stageBgHex,
                    borderColor: isLight
                      ? 'rgba(57, 70, 56, 0.18)'
                      : 'rgba(226, 203, 146, 0.28)',
                  }}
                />

                {/* Top Stub Summary */}
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#D8E0CE]">
                    <span>Tear-Off Pass</span>
                    <span style={{ color: stationery.foilAccent }}>
                      No. {offer.index}
                    </span>
                  </div>

                  {/* Live Tabular Pricing Ledger */}
                  <div className="mt-5 space-y-2 border-b border-[#FFFFFF]/12 pb-5">
                    <div className="flex items-baseline justify-between text-xs text-[#C7D0BD]">
                      <span>Regular studio value</span>
                      <span className="font-mono line-through tabular-nums">
                        {formatINR(totalRegular)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-medium text-[#ECF0E6]">
                        Your privilege rate
                      </span>
                      <span className="font-display text-3xl sm:text-[34px] font-semibold tabular-nums text-[#FFFFFF] tracking-tight">
                        {formatINR(totalPrice)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-xs text-[#C7D0BD]">Total savings</span>
                      <span
                        className="font-mono text-sm font-bold tabular-nums"
                        style={{ color: stationery.foilAccent }}
                      >
                        {formatINR(totalSavings)} saved
                      </span>
                    </div>
                  </div>

                  {/* Interactive Gold-Foil Scratch-to-Reveal Secret Code */}
                  <div className="mt-5">
                    <FoilScratchCode
                      offerId={offer.id}
                      code={offer.code}
                      isLight={false}
                      isRevealed={isCodeRevealed}
                      onReveal={onRevealCode}
                    />
                  </div>
                </div>

                {/* Bottom Actions on Tear-Off Stub */}
                <div className="mt-6 space-y-3">
                  <a
                    href={whatsappClaimUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] transition-transform duration-150 active:scale-[0.98] whitespace-nowrap focus-ring"
                    style={{
                      backgroundColor: stationery.foilAccent,
                      color: '#181F18',
                    }}
                  >
                    <span>Claim on WhatsApp</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#C4CEB9]">
                    <span>Kotecha Chowk · Rajkot</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onPrevOffer}
                        aria-label="Previous offer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FFFFFF]/16 text-[#FFFFFF] hover:bg-[#FFFFFF]/10 transition-colors cursor-pointer focus-ring"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={onNextOffer}
                        aria-label="Next offer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FFFFFF]/16 text-[#FFFFFF] hover:bg-[#FFFFFF]/10 transition-colors cursor-pointer focus-ring"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
