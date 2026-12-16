'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Camera,
  Download,
  Flower2,
  Heart,
  MoveHorizontal,
  Shuffle,
  Sparkles,
  Sun,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import { FadeIn } from './FadeIn';
import '../HeroSection.css';
import { Magnet } from './Magnet';
import {
  LivingBridePortrait,
  type CompareMode,
  type LivingBrideHandle,
} from './LivingBridePortrait';
import {
  BRIDAL_OUTFITS,
  type BridalOutfitId,
  type LightingMood,
} from './bridal-data';

interface HeroSectionProps {
  onOpenContact: (prefill?: string) => void;
  revealToken?: number;
}

const LIGHTING_OPTIONS: Array<{ id: LightingMood; label: string; short: string }> = [
  { id: 'studio', label: 'Studio', short: 'Studio' },
  { id: 'golden', label: 'Golden Hour', short: 'Golden' },
  { id: 'candle', label: 'Candlelight', short: 'Candle' },
];

const SHORT_DRAPE_LABELS: Record<BridalOutfitId, string> = {
  olive: 'Olive',
  pastel: 'Blush',
  ivory: 'Ivory',
  emerald: 'Emerald',
};

export function HeroSection({ onOpenContact, revealToken = 0 }: HeroSectionProps) {
  const brideRef = useRef<LivingBrideHandle | null>(null);
  useEffect(() => {
    if (revealToken > 0) brideRef.current?.triggerWelcome();
  }, [revealToken]);

  const portraitStageRef = useRef<HTMLDivElement | null>(null);
  const [beforeMode, setBeforeMode] = useState(false);
  const [compareMode, setCompareMode] = useState<CompareMode>('lens');
  const [splitPosition, setSplitPosition] = useState(0.5);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [ctaHovering, setCtaHovering] = useState(false);
  const [outfit, setOutfit] = useState<BridalOutfitId>('olive');
  const [lighting, setLighting] = useState<LightingMood>('studio');
  const [glowIntensity, setGlowIntensity] = useState(0.45);
  const [breezeOn, setBreezeOn] = useState(false);
  const [glowTrailOn, setGlowTrailOn] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [snapshot, setSnapshot] = useState<{
    dataUrl: string;
    outfitLabel: string;
    lightingLabel: string;
  } | null>(null);
  const [reactionNote, setReactionNote] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const announceReaction = useCallback((msg: string) => {
    setReactionNote(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setReactionNote(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const activeOutfit = BRIDAL_OUTFITS.find((o) => o.id === outfit) ?? BRIDAL_OUTFITS[0];
  const activeLighting = LIGHTING_OPTIONS.find((l) => l.id === lighting) ?? LIGHTING_OPTIONS[0];

  const handleCaptureLook = useCallback(() => {
    setCameraFlash(true);
    window.setTimeout(() => setCameraFlash(false), 280);
    const dataUrl = brideRef.current?.captureSnapshot({
      outfitLabel: activeOutfit.label,
      lightingLabel: activeLighting.label,
    });
    if (dataUrl) {
      setSnapshot({
        dataUrl,
        outfitLabel: activeOutfit.label,
        lightingLabel: activeLighting.label,
      });
      announceReaction(`Captured ${activeOutfit.label} look card`);
    }
  }, [activeOutfit.label, activeLighting.label, announceReaction]);

  const handleSurpriseStyle = useCallback(() => {
    const otherOutfits = BRIDAL_OUTFITS.filter((o) => o.id !== outfit);
    const nextOutfit = otherOutfits[Math.floor(Math.random() * otherOutfits.length)];
    const nextLight = LIGHTING_OPTIONS[Math.floor(Math.random() * LIGHTING_OPTIONS.length)];
    setBeforeMode(false);
    setOutfit(nextOutfit.id);
    setLighting(nextLight.id);
    setGlowIntensity(Number((0.4 + Math.random() * 0.55).toFixed(2)));
    brideRef.current?.triggerPetals();
    announceReaction(`Surprise edit: ${nextOutfit.label} · ${nextLight.label}`);
  }, [outfit, announceReaction]);

  // Drag handler for Split Wipe comparison curtain
  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: PointerEvent) => {
      const stage = portraitStageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / rect.width;
      setSplitPosition(Math.max(0.08, Math.min(0.92, ratio)));
    };
    const onUp = () => setDraggingSplit(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [draggingSplit]);

  // Quick studio keyboard shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const hero = document.getElementById('top');
      if (!hero || hero.closest('[inert]')) return;
      const bounds = hero.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > innerHeight) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        (e.target as HTMLElement | null)?.isContentEditable ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      ) {
        return;
      }
      if (e.key === '1') setOutfit('olive');
      else if (e.key === '2') setOutfit('pastel');
      else if (e.key === '3') setOutfit('ivory');
      else if (e.key === '4') setOutfit('emerald');
      else if (e.key.toLowerCase() === 'p') brideRef.current?.triggerPetals();
      else if (e.key.toLowerCase() === 'k') brideRef.current?.triggerKiss();
      else if (e.key.toLowerCase() === 's') brideRef.current?.triggerSparkle();
      else if (e.key.toLowerCase() === 'b') setBreezeOn((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const radiancePct = Math.round(glowIntensity * 100);

  return (
    <section
      id="top"
      data-lighting={lighting}
      aria-label="Nita’s Salon Interactive Bridal Studio"
      className="bridal-studio relative flex flex-col justify-between transition-colors duration-700"
    >
      {/* Pure Seamless Atmospheric Light behind Centered Bride (Zero Background Lines) */}
      <div className="hero-center-glow" aria-hidden="true" />

      {/* Subtle Studio Camera Flash Overlay on Snap Look */}
      <AnimatePresence>
        {cameraFlash && (
          <motion.div
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-50 bg-white"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Main 3-Column Centered-Bride Composition */}
      <div className="hero-grid">
        {/* LEFT SIDE: Clean Editorial Luxury Typography & Actions */}
        <div className="hero-left">
          <FadeIn delay={0} y={12}>
            <div className="hero-badge">
              <span className="hero-badge__dot" aria-hidden="true" />
              <span>Nita&rsquo;s Salon · Rajkot</span>
            </div>
          </FadeIn>

          <FadeIn delay={0.08} y={20}>
            <h1 className="hero-heading font-serif-editorial">
              Your bridal
              <span className="hero-heading__italic">radiance,</span>
              perfected<span className="hero-heading__dot">.</span>
            </h1>
          </FadeIn>

          <FadeIn delay={0.16} y={16}>
            <p className="hero-copy">
              Still you &mdash; only more unforgettable. Couture bridal makeup, sculpted hair &amp; precision draping tailored to your wedding light.
            </p>
          </FadeIn>

          <FadeIn delay={0.24} y={14}>
            <div className="hero-actions">
              <Magnet padding={40} strength={4}>
                <button
                  type="button"
                  onClick={() =>
                    onOpenContact(
                      `Interested in ${activeOutfit.label} bridal look (${activeLighting.label} lighting, ${radiancePct}% radiance).`
                    )
                  }
                  onPointerEnter={() => setCtaHovering(true)}
                  onPointerLeave={() => setCtaHovering(false)}
                  className="hero-cta group"
                >
                  <span>Book Bridal Trial</span>
                  <span className="hero-cta__orb">
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </button>
              </Magnet>

              <button
                type="button"
                onClick={handleSurpriseStyle}
                aria-label="Try a surprise bridal look combination"
                title="Surprise Bridal Edit"
                className="hero-surprise-btn group"
              >
                <Shuffle className="w-4 h-4 transition-transform duration-300 group-hover:rotate-180" />
              </button>
            </div>
          </FadeIn>

          <FadeIn delay={0.32} y={14}>
            <div className="hero-highlights">
              <div className="hero-highlight-chip">
                <strong>HD &amp; Airbrush</strong>
                <span>16-hr bridal finish</span>
              </div>
              <div className="hero-highlight-chip">
                <strong>Private Suite</strong>
                <span>By appointment</span>
              </div>
            </div>
          </FadeIn>
        </div>

        {/* CENTER SPACER (Reserves clean space on desktop for the centered Living Bride) */}
        <div className="hero-center-spacer" aria-hidden="true" />

        {/* RIGHT SIDE: Sculpted Floating Ivory Atelier Capsules (No Cluttered Box or Wireframes) */}
        <FadeIn delay={0.16} y={18} className="hero-right">
          {/* Capsule 1: Lehenga Drape Medallions */}
          <div className="hero-capsule">
            <div className="hero-capsule__top">
              <span className="hero-capsule__eyebrow">Lehenga Palette</span>
              <span className="hero-capsule__serif font-serif-editorial">
                {activeOutfit.label}
              </span>
            </div>

            <div
              className="hero-swatches"
              role="radiogroup"
              aria-label="Select bridal lehenga drape"
            >
              {BRIDAL_OUTFITS.map((item) => {
                const isSelected = outfit === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`Switch lehenga to ${item.label}`}
                    onClick={() => {
                      setBeforeMode(false);
                      setOutfit(item.id);
                      announceReaction(`Couture drape: ${item.label}`);
                    }}
                    className="hero-swatch"
                    data-active={isSelected}
                  >
                    <span className="hero-swatch__ring">
                      {isSelected && (
                        <motion.span
                          layoutId="hero-center-swatch"
                          className="hero-swatch__orbit"
                          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="hero-swatch__disc"
                        style={{
                          background: `radial-gradient(circle at 32% 28%, ${item.accent}70 0%, ${item.swatch} 58%, ${item.swatch} 100%)`,
                        }}
                      />
                    </span>
                    <span className="hero-swatch__label">
                      {SHORT_DRAPE_LABELS[item.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Capsule 2: Studio Lighting & Skin Radiance */}
          <div className="hero-capsule">
            <div className="hero-capsule__top">
              <span className="hero-capsule__eyebrow">
                <Sun className="w-3 h-3" />
                <span>Studio Light</span>
              </span>
              <span className="hero-capsule__note">{activeLighting.label}</span>
            </div>

            <div
              className="hero-mood-bar"
              role="radiogroup"
              aria-label="Select studio lighting mood"
            >
              {LIGHTING_OPTIONS.map((option) => {
                const isSelected = lighting === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setLighting(option.id);
                      announceReaction(`${option.label} lighting`);
                    }}
                    className="hero-mood-btn"
                    data-active={isSelected}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="hero-center-light"
                        className="hero-mood-btn__bg"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{option.short}</span>
                  </button>
                );
              })}
            </div>

            <div className="hero-radiance-wrap">
              <div className="hero-capsule__top" style={{ marginBottom: 6 }}>
                <label htmlFor="studio-radiance" className="hero-capsule__eyebrow">
                  Skin Radiance
                </label>
                <output
                  htmlFor="studio-radiance"
                  className="hero-capsule__metric tabular-nums"
                >
                  {radiancePct}%
                </output>
              </div>
              <div className="hero-fader">
                <input
                  id="studio-radiance"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={glowIntensity}
                  onChange={(event) => setGlowIntensity(Number(event.target.value))}
                  style={{
                    background: `linear-gradient(to right, var(--hero-accent) ${radiancePct}%, var(--hero-track) ${radiancePct}%)`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Capsule 3: Direct Jump to Full Bridal Atelier */}
          <a href="#bridals" className="hero-atelier-link group">
            <span className="hero-atelier-link__copy">
              <strong>Open Bridal Atelier</strong>
              <span>Try 6 full ceremony looks &amp; book</span>
            </span>
            <span className="hero-atelier-link__orb">
              <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </a>
        </FadeIn>
      </div>

      {/* DEAD-CENTER LIVING BRIDAL PORTRAIT (Unobstructed, Zero Lines Behind Her) */}
      <div ref={portraitStageRef} className="studio-portrait">
        <FadeIn delay={0.2} y={28}>
          <LivingBridePortrait
            ref={brideRef}
            beforeMode={beforeMode}
            compareMode={compareMode}
            splitPosition={splitPosition}
            ctaHovering={ctaHovering}
            outfit={outfit}
            lighting={lighting}
            glowIntensity={glowIntensity}
            breezeOn={breezeOn}
            glowTrailOn={glowTrailOn}
            onOutfitCycle={(next) => setOutfit(next)}
            onReaction={announceReaction}
          />
        </FadeIn>

        {/* Interactive Split-Wipe Silk Curtain Handle (when Before + Split Wipe active) */}
        {beforeMode && compareMode === 'split' && (
          <div
            className="absolute inset-y-8 z-30 pointer-events-none"
            style={{ left: `${splitPosition * 100}%` }}
          >
            <div className="w-px h-full bg-[#737B4C]/80 shadow-[0_0_12px_rgba(185,163,106,0.45)]" />
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingSplit(true);
              }}
              aria-label="Drag to compare before and bridal look"
              className="pointer-events-auto cursor-ew-resize absolute top-[44%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#737B4C] text-white border-2 border-[#F7F5EE] shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
            >
              <MoveHorizontal className="w-4 h-4" />
            </button>
            <span className="absolute top-3 right-3 text-[10px] uppercase tracking-[0.18em] text-[#737B4C] bg-[#F7F5EE]/90 px-2 py-0.5 rounded-full border border-[#A3AC96]/45">
              Before
            </span>
            <span className="absolute top-3 left-3 text-[10px] uppercase tracking-[0.18em] text-white bg-[#737B4C]/95 px-2 py-0.5 rounded-full">
              Bridal
            </span>
          </div>
        )}
      </div>

      {/* Floating Captured Bridal Look Polaroid Card */}
      <AnimatePresence>
        {snapshot && (
          <motion.aside
            initial={{ opacity: 0, y: 24, scale: 0.94, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: -1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="studio-snapshot fixed bottom-20 left-6 z-40 w-[230px] sm:w-[250px] rounded-2xl p-3"
            aria-label="Captured bridal look card"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="studio-snapshot__label text-[10px] uppercase tracking-[0.18em] font-medium">
                Bridal Look Card
              </span>
              <button
                type="button"
                onClick={() => setSnapshot(null)}
                aria-label="Dismiss snapshot"
                className="studio-snapshot__close cursor-pointer rounded-full p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#A3AC96]/35 bg-[#F7F5EE] aspect-[3/4] mb-2.5">
              <img
                src={snapshot.dataUrl}
                alt={`Captured ${snapshot.outfitLabel} bridal look`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-center gap-2">
              <a
                href={snapshot.dataUrl}
                download={`nitas-bridal-${outfit}.png`}
                className="studio-snapshot__dl flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save PNG</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  const note = `I loved my captured ${snapshot.outfitLabel} look in ${snapshot.lightingLabel} lighting!`;
                  setSnapshot(null);
                  onOpenContact(note);
                }}
                className="flex-1 cursor-pointer rounded-full bg-[#737B4C] py-1.5 text-[11px] font-medium text-white hover:bg-[#394638] transition-colors whitespace-nowrap"
              >
                Book Look
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Sleek Floating Bottom Studio Effects Dock */}
      <div className="hero-dock-wrap">
        <div className="hero-dock">
          <p className="hero-dock__hint">
            {reactionNote
              ? reactionNote
              : beforeMode && compareMode === 'split'
              ? 'Drag the silk divider across her to compare Before & Bridal'
              : beforeMode
              ? 'Sweep your cursor across her to reveal the bridal glow'
              : 'Her eyes follow your cursor · Drag a cheek to play'}
          </p>

          <div className="hero-dock__actions">
            <button
              type="button"
              onClick={() => brideRef.current?.triggerPetals()}
              className="studio-fx-btn"
            >
              <Flower2 className="w-3.5 h-3.5 text-[#737B4C]" />
              <span>Petals</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBreezeOn((prev) => {
                  const next = !prev;
                  announceReaction(next ? 'Soft silk breeze on' : 'Silk breeze paused');
                  return next;
                });
              }}
              aria-pressed={breezeOn}
              className="studio-fx-btn"
              data-active={breezeOn}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Breeze</span>
            </button>

            <button
              type="button"
              onClick={() => brideRef.current?.triggerKiss()}
              className="studio-fx-btn"
            >
              <Heart className="w-3.5 h-3.5 text-[#737B4C]" />
              <span>Kiss</span>
            </button>

            <button
              type="button"
              onClick={() => brideRef.current?.triggerSparkle()}
              className="studio-fx-btn"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B9A36A]" />
              <span>Shimmer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGlowTrailOn((prev) => {
                  const next = !prev;
                  if (next) brideRef.current?.triggerSparkle();
                  announceReaction(next ? 'Gold stardust cursor trail on' : 'Stardust trail off');
                  return next;
                });
              }}
              aria-pressed={glowTrailOn}
              className="studio-fx-btn"
              data-active={glowTrailOn}
              data-tone="brass"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Glow Dust</span>
            </button>

            <button
              type="button"
              onClick={handleCaptureLook}
              className="studio-fx-btn"
            >
              <Camera className="w-3.5 h-3.5 text-[#737B4C]" />
              <span>Snap Look</span>
            </button>

            {beforeMode && (
              <div className="studio-compare-toggle inline-flex items-center p-0.5 rounded-full">
                <button
                  type="button"
                  onClick={() => setCompareMode('lens')}
                  className={`cursor-pointer px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                    compareMode === 'lens'
                      ? 'bg-[#737B4C] text-white'
                      : 'studio-compare-toggle__idle'
                  }`}
                >
                  Lens
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode('split')}
                  className={`cursor-pointer px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                    compareMode === 'split'
                      ? 'bg-[#737B4C] text-white'
                      : 'studio-compare-toggle__idle'
                  }`}
                >
                  Split
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setBeforeMode((prev) => {
                  const next = !prev;
                  announceReaction(
                    next
                      ? 'Before compare active — use Lens or Split Wipe'
                      : 'Full bridal look'
                  );
                  return next;
                });
              }}
              aria-pressed={beforeMode}
              className="studio-fx-btn studio-fx-btn--compare"
              data-active={beforeMode}
            >
              <span>{beforeMode ? 'Back to bridal' : 'See the before'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
