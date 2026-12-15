'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface SalonLoadingScreenProps {
  onRevealStart: () => void;
  onComplete: () => void;
}

type LoaderPhase = 'counting' | 'splitting' | 'done';

const COUNT_DURATION_MS = 1750;
const SPLIT_START_MS = 1950;
const COMPLETE_MS = 2750;

/**
 * High-fashion Atelier Split-Door Loading Intro for Nita's Salon:
 * - Deep botanical-obsidian twin atelier doors (#151B15) with fine champagne-brass hairlines
 * - Smooth masked rise of the full Nita's Salon emblem & wordmark
 * - Center-expanding brass hairline progress rule synced to an editorial Lora 00 -> 100 counter
 * - Crisp center brass seam glint followed by weighted Left / Right doors sliding open to unveil the sunlit homepage
 */
export const SalonLoadingScreen: React.FC<SalonLoadingScreenProps> = ({
  onRevealStart,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<LoaderPhase>('counting');
  const revealedRef = useRef(false);
  const completedRef = useRef(false);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setProgress(100);
      const t1 = window.setTimeout(() => {
        setPhase('splitting');
        if (!revealedRef.current) {
          revealedRef.current = true;
          document.body.style.overflow = prevOverflow;
          onRevealStartRef.current();
        }
      }, 280);
      const t2 = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          document.body.style.overflow = prevOverflow;
          onCompleteRef.current();
        }
      }, 650);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        document.body.style.overflow = prevOverflow;
      };
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const raw = Math.min(1, elapsed / COUNT_DURATION_MS);
      // Smooth couture ease-in-out curve for the 00 -> 100 progression
      const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      setProgress(Math.round(eased * 100));

      if (elapsed < COUNT_DURATION_MS) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const splitTimer = window.setTimeout(() => {
      setPhase('splitting');
      if (!revealedRef.current) {
        revealedRef.current = true;
        document.body.style.overflow = prevOverflow;
        onRevealStartRef.current();
      }
    }, SPLIT_START_MS);

    const completeTimer = window.setTimeout(() => {
      setPhase('done');
      if (!completedRef.current) {
        completedRef.current = true;
        document.body.style.overflow = prevOverflow;
        onCompleteRef.current();
      }
    }, COMPLETE_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(splitTimer);
      window.clearTimeout(completeTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const handleSkip = () => {
    if (completedRef.current) return;
    if (!revealedRef.current) {
      revealedRef.current = true;
      onRevealStartRef.current();
    }
    completedRef.current = true;
    document.body.style.overflow = '';
    onCompleteRef.current();
  };

  const isSplitting = phase === 'splitting' || phase === 'done';
  const formattedCount = String(progress).padStart(2, '0');

  return (
    <div
      role="status"
      aria-label="Loading Nita's Salon"
      onClick={handleSkip}
      className={`fixed inset-0 z-[999] select-none overflow-hidden ${
        isSplitting ? 'pointer-events-none' : 'cursor-pointer'
      }`}
    >
      {/* LEFT ATELIER DOOR */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%' }}
        animate={{ x: isSplitting ? '-100%' : '0%' }}
        transition={{ duration: 0.78, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-[#151B15]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 90% 70% at 100% 50%, rgba(185, 163, 106, 0.08) 0%, transparent 65%)',
          boxShadow: isSplitting ? '12px 0 36px rgba(0, 0, 0, 0.45)' : 'none',
        }}
      >
        {/* Inner champagne-gold parting edge */}
        <div className="absolute inset-y-0 right-0 w-[1px] bg-gradient-to-b from-transparent via-[#B9A36A]/45 to-transparent" />
      </motion.div>

      {/* RIGHT ATELIER DOOR */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%' }}
        animate={{ x: isSplitting ? '100%' : '0%' }}
        transition={{ duration: 0.78, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-[#151B15]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 90% 70% at 0% 50%, rgba(185, 163, 106, 0.08) 0%, transparent 65%)',
          boxShadow: isSplitting ? '-12px 0 36px rgba(0, 0, 0, 0.45)' : 'none',
        }}
      >
        {/* Inner champagne-gold parting edge */}
        <div className="absolute inset-y-0 left-0 w-[1px] bg-gradient-to-b from-transparent via-[#B9A36A]/45 to-transparent" />
      </motion.div>

      {/* Architectural Hairline Framing & Corner Micro-Captions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isSplitting ? 0 : 1 }}
        transition={{ duration: isSplitting ? 0.24 : 0.45, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-4 border border-[#B9A36A]/18 sm:inset-7"
      >
        {/* Top Row Editorial Captions */}
        <div className="flex items-center justify-between px-4 pt-3.5 text-[10px] font-medium uppercase tracking-[0.26em] text-[#B9A36A]/75 sm:px-6 sm:pt-5">
          <span>RAJKOT · GUJARAT</span>
          <span>BRIDAL · HAIR · SKIN</span>
        </div>

        {/* Bottom-Left Subtle Skip Hint */}
        <div className="absolute bottom-4 left-4 text-[10px] uppercase tracking-[0.24em] text-[#F7F5EE]/40 sm:bottom-6 sm:left-6">
          NITA&apos;S ATELIER
        </div>

        {/* Bottom-Right Large Editorial Lora Counter (00 -> 100) */}
        <div className="absolute bottom-3 right-4 flex items-baseline gap-1 sm:bottom-5 sm:right-6">
          <span
            className="text-4xl italic leading-none tabular-nums text-[#C9B37C] sm:text-5xl md:text-6xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {formattedCount}
          </span>
          <span className="text-[11px] font-medium tracking-[0.18em] text-[#B9A36A]/65">
            %
          </span>
        </div>
      </motion.div>

      {/* Center Stage: Brand Logo + Brass Hairline Progress Rule + Tagline */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{
          opacity: isSplitting ? 0 : 1,
          y: isSplitting ? -14 : 0,
          scale: isSplitting ? 0.97 : 1,
        }}
        transition={{
          duration: isSplitting ? 0.26 : 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6"
      >
        {/* Masked Rise for the Full Crisp Brand Logo (Zero Distortion) */}
        <div className="overflow-hidden py-1">
          <motion.div
            initial={{ y: '105%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center"
          >
            <img
              src="/assets/aistudio/image_c97f946c.png"
              alt="Nita's Salon"
              className="h-auto w-[260px] object-contain brightness-0 invert sm:w-[340px] md:w-[410px]"
              style={{
                filter:
                  'brightness(0) invert(0.95) sepia(0.12) saturate(0.85) hue-rotate(8deg) drop-shadow(0 6px 24px rgba(185, 163, 106, 0.16))',
              }}
            />
          </motion.div>
        </div>

        {/* Center-Expanding Champagne-Brass Hairline Progress Rule */}
        <div className="mt-2 w-[200px] sm:w-[270px] md:w-[320px]">
          <div className="relative h-[1px] w-full overflow-hidden bg-[#F7F5EE]/12">
            <div
              className="h-full w-full origin-center bg-gradient-to-r from-[#B9A36A]/60 via-[#F2DFB0] to-[#B9A36A]/60"
              style={{
                transform: `scaleX(${(progress / 100).toFixed(4)})`,
              }}
            />
          </div>
        </div>

        {/* Staggered Subtle Editorial Sub-label */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.34em] text-[#C9B37C]/80 sm:text-[11px]"
        >
          COUTURE BRIDAL &amp; BEAUTY STUDIO
        </motion.p>
      </motion.div>

      {/* Center Vertical Brass Seam Glint Right Before Doors Open */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 0, opacity: 0 }}
        animate={
          isSplitting
            ? { scaleY: 1, opacity: [0, 0.9, 0] }
            : { scaleY: 0, opacity: 0 }
        }
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[1.5px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#F5E0A8] to-transparent shadow-[0_0_16px_2px_rgba(245,224,168,0.55)]"
      />
    </div>
  );
};
