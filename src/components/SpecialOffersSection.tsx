'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Shuffle } from 'lucide-react';
import { BUSINESS_INFO } from '../data/barbershopData';
import { SPECIAL_OFFERS, formatINR } from '../data/specialOffersData';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';
import { WaxEnvelopeStage } from './offers/WaxEnvelopeStage';

const FAN_ROTATIONS = [-3, -1.4, 0, 1.4, 3];
const FAN_Y_OFFSETS = [10, 3, 0, 3, 10];

export const SpecialOffersSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const prefersReducedMotion = useReducedMotion();

  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [openedOffers, setOpenedOffers] = useState<Record<string, boolean>>({});
  const [revealedCodes, setRevealedCodes] = useState<Record<string, boolean>>({});
  const [selectedAddOnsByOffer, setSelectedAddOnsByOffer] = useState<Record<string, string[]>>({
    [SPECIAL_OFFERS[0].id]: [SPECIAL_OFFERS[0].addOns[0].id],
  });
  const [isShuffling, setIsShuffling] = useState(false);

  const shuffleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current !== null) {
        window.clearInterval(shuffleTimerRef.current);
      }
    };
  }, []);

  const activeOffer = SPECIAL_OFFERS[selectedIndex] ?? SPECIAL_OFFERS[0];
  const activeAddOnIds = selectedAddOnsByOffer[activeOffer.id] ?? [];
  const isOpened = Boolean(openedOffers[activeOffer.id]);
  const isCodeRevealed = Boolean(revealedCodes[activeOffer.id]);

  const unsealedCount = useMemo(
    () => Object.values(openedOffers).filter(Boolean).length,
    [openedOffers]
  );

  const { totalPrice, totalRegular, totalSavings, chosenAddOns } = useMemo(() => {
    const picked = activeOffer.addOns.filter((addon) =>
      activeAddOnIds.includes(addon.id)
    );
    const addOnOfferSum = picked.reduce((acc, a) => acc + a.price, 0);
    const addOnRegularSum = picked.reduce((acc, a) => acc + a.regularPrice, 0);
    const finalPrice = activeOffer.offerPrice + addOnOfferSum;
    const finalRegular = activeOffer.regularPrice + addOnRegularSum;
    return {
      totalPrice: finalPrice,
      totalRegular: finalRegular,
      totalSavings: Math.max(0, finalRegular - finalPrice),
      chosenAddOns: picked,
    };
  }, [activeOffer, activeAddOnIds]);

  const whatsappClaimUrl = useMemo(() => {
    const addOnSummary =
      chosenAddOns.length > 0
        ? ` with bonus perks: ${chosenAddOns.map((a) => a.label).join(', ')}`
        : '';
    const codeText = isCodeRevealed ? ` (Code: ${activeOffer.code})` : '';
    const message = `Hi Nita's Salon! I unsealed the "${activeOffer.title}" invitation${addOnSummary} at ${formatINR(totalPrice)} (saving ${formatINR(totalSavings)})${codeText}. Please share available appointment slots at Kotecha Chowk.`;
    return `${BUSINESS_INFO.bookingUrl}?text=${encodeURIComponent(message)}`;
  }, [activeOffer, chosenAddOns, isCodeRevealed, totalPrice, totalSavings]);

  const handleOpenEnvelope = (offerId: string) => {
    setOpenedOffers((prev) => ({ ...prev, [offerId]: true }));
  };

  const handleCloseEnvelope = (offerId: string) => {
    setOpenedOffers((prev) => ({ ...prev, [offerId]: false }));
  };

  const handleRevealCode = (offerId: string) => {
    setRevealedCodes((prev) => ({ ...prev, [offerId]: true }));
  };

  const handleToggleAddOn = (addOnId: string) => {
    setSelectedAddOnsByOffer((prev) => {
      const current = prev[activeOffer.id] ?? [];
      const exists = current.includes(addOnId);
      return {
        ...prev,
        [activeOffer.id]: exists
          ? current.filter((id) => id !== addOnId)
          : [...current, addOnId],
      };
    });
  };

  const handleResetAddOns = () => {
    setSelectedAddOnsByOffer((prev) => ({
      ...prev,
      [activeOffer.id]: [],
    }));
  };

  const handlePrevOffer = () => {
    setSelectedIndex((prev) => (prev - 1 + SPECIAL_OFFERS.length) % SPECIAL_OFFERS.length);
  };

  const handleNextOffer = () => {
    setSelectedIndex((prev) => (prev + 1) % SPECIAL_OFFERS.length);
  };

  const handleSurpriseMe = () => {
    if (isShuffling) return;
    const candidateIndices = SPECIAL_OFFERS.map((_, i) => i).filter(
      (i) => i !== selectedIndex
    );
    const targetIndex =
      candidateIndices[Math.floor(Math.random() * candidateIndices.length)] ?? 0;

    if (prefersReducedMotion) {
      setSelectedIndex(targetIndex);
      return;
    }

    setIsShuffling(true);
    let step = 0;
    const totalSteps = 8;

    shuffleTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= totalSteps) {
        if (shuffleTimerRef.current !== null) {
          window.clearInterval(shuffleTimerRef.current);
          shuffleTimerRef.current = null;
        }
        setSelectedIndex(targetIndex);
        setIsShuffling(false);
      } else {
        setSelectedIndex((prev) => (prev + 1) % SPECIAL_OFFERS.length);
      }
    }, 85);
  };

  const stageBgHex = isLight ? '#EFECE3' : '#141B14';

  return (
    <section
      id="offers"
      aria-labelledby="offers-heading"
      className={`relative w-full overflow-x-clip border-y py-20 md:py-28 transition-colors duration-300 ${
        isLight
          ? 'bg-[#EFECE3] border-[#394638]/14 text-[#222420]'
          : 'bg-[#141B14] border-[#E2CB92]/16 text-[#FFFFFF]'
      }`}
    >
      {/* Subtle architectural atelier hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(185, 163, 106, 0.55) 50%, transparent 100%)',
        }}
      />

      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Header + Surprise Me Interactive Control */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.22em] ${
                isLight ? 'text-[#737B4C]' : 'text-[#E2CB92]'
              }`}
            >
              Private Invitations · Kotecha Chowk
            </p>
            <div className="mt-2.5">
              <BlurRevealHeading
                id="offers-heading"
                segments={[
                  { text: 'SPECIAL' },
                  { text: 'OFFERS', accent: true },
                ]}
                className="font-display text-4xl sm:text-5xl md:text-[3.5rem] font-semibold tracking-[-0.035em] leading-[1.02] [text-wrap:balance]"
              />
            </div>
            <p
              className={`mt-3 max-w-[54ch] text-sm sm:text-[15px] leading-relaxed ${
                isLight ? 'text-[#545A4F]' : 'text-[#C8D0BE]'
              }`}
            >
              Pick any sealed salon invitation below, break its wax seal to slide out your privilege pass, and scratch the gold foil to unlock your voucher code.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start lg:self-end">
            <span
              className={`font-mono text-xs tabular-nums ${
                isLight ? 'text-[#545A4F]' : 'text-[#C8D0BE]'
              }`}
            >
              {unsealedCount} / {SPECIAL_OFFERS.length} unsealed
            </span>

            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={isShuffling}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 focus-ring ${
                isLight
                  ? 'border-[#394638]/24 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/55'
                  : 'border-[#E2CB92]/32 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/65'
              }`}
            >
              <Shuffle
                className={`h-3.5 w-3.5 ${isShuffling ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isShuffling ? 'Picking...' : 'Surprise me'}</span>
            </button>
          </div>
        </div>

        {/* CENTERPIECE STAGE: 3D Wax-Sealed Envelope / Pull-Out Perforated Couture Ticket */}
        <div className="mt-10 md:mt-12">
          <WaxEnvelopeStage
            offer={activeOffer}
            isLight={isLight}
            isOpened={isOpened}
            isCodeRevealed={isCodeRevealed}
            selectedAddOnIds={activeAddOnIds}
            totalPrice={totalPrice}
            totalRegular={totalRegular}
            totalSavings={totalSavings}
            whatsappClaimUrl={whatsappClaimUrl}
            stageBgHex={stageBgHex}
            onOpenEnvelope={handleOpenEnvelope}
            onCloseEnvelope={handleCloseEnvelope}
            onToggleAddOn={handleToggleAddOn}
            onResetAddOns={handleResetAddOns}
            onRevealCode={handleRevealCode}
            onPrevOffer={handlePrevOffer}
            onNextOffer={handleNextOffer}
          />
        </div>

        {/* BOTTOM FANNED 5-ENVELOPE STATIONERY SHELF */}
        <div className="mt-12 md:mt-14">
          <div className="flex items-center justify-between gap-4 mb-4">
            <p
              className={`font-mono text-[11px] uppercase tracking-[0.18em] ${
                isLight ? 'text-[#545A4F]' : 'text-[#C8D0BE]'
              }`}
            >
              Choose an invitation envelope ({selectedIndex + 1} of {SPECIAL_OFFERS.length})
            </p>
            <p
              className={`hidden sm:block text-xs ${
                isLight ? 'text-[#545A4F]' : 'text-[#C8D0BE]'
              }`}
            >
              Valid at Nita’s Building, Kotecha Chowk, Rajkot
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Special offer invitation envelopes"
            className="flex items-stretch gap-3.5 overflow-x-auto pb-4 pt-3 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:pb-2 lg:pt-4"
          >
            {SPECIAL_OFFERS.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const isItemOpened = Boolean(openedOffers[item.id]);
              const fanRotate = prefersReducedMotion ? 0 : FAN_ROTATIONS[idx] ?? 0;
              const fanY = prefersReducedMotion ? 0 : FAN_Y_OFFSETS[idx] ?? 0;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedIndex(idx)}
                  animate={{
                    y: isSelected ? -10 : fanY,
                    rotate: isSelected ? 0 : fanRotate,
                    scale: isSelected ? 1.03 : 1,
                  }}
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : { y: isSelected ? -12 : fanY - 6, rotate: 0 }
                  }
                  transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                  className="group relative w-[205px] shrink-0 snap-center overflow-hidden rounded-2xl border p-4 text-left cursor-pointer focus-ring lg:w-auto lg:shrink"
                  style={{
                    backgroundColor: item.stationery.envelopeBase,
                    borderColor: isSelected
                      ? item.stationery.foilAccent
                      : 'rgba(226, 203, 146, 0.24)',
                    boxShadow: isSelected
                      ? `0 18px 34px -14px rgba(0, 0, 0, 0.52), 0 0 0 1px ${item.stationery.foilAccent}`
                      : '0 10px 24px -14px rgba(0, 0, 0, 0.34)',
                  }}
                >
                  {/* Mini Envelope Triangular Flap Fold */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[44%]"
                    style={{
                      backgroundColor: item.stationery.envelopeFlap,
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      opacity: 0.72,
                    }}
                  />

                  {/* Mini Wax Seal Emblem (or Opened Check) */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-[10px] font-bold tracking-[0.14em] tabular-nums"
                      style={{ color: item.stationery.foilAccent }}
                    >
                      {item.index} · {item.savingsHeadline}
                    </span>

                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm"
                      style={{
                        backgroundColor: isItemOpened
                          ? item.stationery.foilAccent
                          : item.stationery.waxBase,
                        color: isItemOpened ? '#181F18' : '#FFF7E6',
                      }}
                    >
                      {isItemOpened ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="font-display text-[11px] font-semibold leading-none">
                          N
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Mini Envelope Title & Rate */}
                  <div className="relative z-10 mt-6">
                    <span className="block truncate font-display text-[17px] font-semibold leading-tight text-[#FFFFFF]">
                      {item.shortTitle}
                    </span>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold tabular-nums text-[#E8ECE2]">
                        {formatINR(item.offerPrice)}
                      </span>
                      <span className="text-[11px] text-[#C9D1BF]">
                        {isItemOpened ? 'Opened' : 'Sealed'}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SpecialOffersSection;
