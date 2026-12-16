'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';
import { formatINR } from '../data/bridalAtelierData';
import {
  BridalCatalogTab,
  BridalCeremonyId,
  BridalLookItem,
  BridalLookSelection,
  BridalSlotKey,
  CEREMONY_TILES,
  INITIAL_BRIDAL_LOOK,
  ITEM_BY_KEY,
  ITEMS_BY_SLOT,
  SLOT_ORDER,
  STYLIST_CURATED_LOOKS,
  buildDynamicBridalWhatsAppUrl,
  computeBridalHarmonyScores,
  getCuratedLook,
} from '../data/bridalLookBuilderData';
import { BridalCatalogPanel } from './bridal-atelier/BridalCatalogPanel';
import { BridalTryOnStage } from './bridal-atelier/BridalTryOnStage';
import { BridalLookSummaryColumn } from './bridal-atelier/BridalLookSummaryColumn';

interface HistoryEntry {
  look: BridalLookSelection;
  changedSlot: BridalSlotKey;
}

function flyThumbnail(
  thumbSrc: string,
  sourceEl: HTMLElement | null,
  targetEl: HTMLElement | null,
  delayMs = 0
) {
  if (!sourceEl || !targetEl || typeof document === 'undefined') return;
  const from = sourceEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();
  if (from.width === 0 || to.width === 0) return;

  const ghost = document.createElement('img');
  ghost.src = thumbSrc;
  ghost.alt = '';
  ghost.style.position = 'fixed';
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  ghost.style.width = `${from.width}px`;
  ghost.style.height = `${from.height}px`;
  ghost.style.objectFit = 'cover';
  ghost.style.borderRadius = '8px';
  ghost.style.zIndex = '9999';
  ghost.style.pointerEvents = 'none';
  ghost.style.boxShadow = '0 14px 28px rgba(20,16,12,0.28)';
  ghost.style.opacity = '0.96';
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scaleX = Math.max(0.28, to.width / from.width);
  const scaleY = Math.max(0.28, to.height / from.height);

  const anim = ghost.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0.96 },
      {
        transform: `translate3d(${(dx * 0.52).toFixed(1)}px, ${(dy * 0.42 - 36).toFixed(1)}px, 0) scale(${((1 + scaleX) * 0.45).toFixed(2)})`,
        opacity: 0.92,
        offset: 0.55,
      },
      {
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scaleX.toFixed(2)}, ${scaleY.toFixed(2)})`,
        opacity: 0.15,
      },
    ],
    {
      duration: 480,
      delay: delayMs,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  );

  anim.onfinish = () => ghost.remove();
  anim.oncancel = () => ghost.remove();
}

export function BridalAtelierStudio() {
  const theme = useTheme();
  const isLight = theme === 'light';

  // Core look state
  const [look, setLook] = useState<BridalLookSelection>(INITIAL_BRIDAL_LOOK);
  const preset = getCuratedLook(look);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastChangedSlot, setLastChangedSlot] = useState<BridalSlotKey>('makeup');
  const [changePulseKey, setChangePulseKey] = useState(0);
  // Catalog filters & wishlist
  const [activeTab, setActiveTab] = useState<BridalCatalogTab>('all');
  const [activeCeremony, setActiveCeremony] = useState<BridalCeremonyId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedKeys, setSavedKeys] = useState<string[]>(['h2']);

  // Stage & right-column interactive sync
  const [hoveredSlot, setHoveredSlot] = useState<BridalSlotKey | null>(null);
  const [arMode, setArMode] = useState(false);
  const [bookBadgeCount, setBookBadgeCount] = useState(0);
  const [bookSweepKey, setBookSweepKey] = useState(0);
  const [bookedReady, setBookedReady] = useState(false);

  // Toast feedback pill
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Stylist rotation & staggered swap timers
  const stylistIndexRef = useRef(0);

  // Element refs for flying thumbnail animations
  const stripSlotRefs = useRef<Partial<Record<BridalSlotKey, HTMLButtonElement | null>>>({});
  const lookRowThumbRefs = useRef<Partial<Record<BridalSlotKey, HTMLDivElement | null>>>({});

  const registerStripSlotRef = useCallback(
    (slot: BridalSlotKey, el: HTMLButtonElement | null) => {
      stripSlotRefs.current[slot] = el;
    },
    []
  );

  const registerLookRowThumbRef = useCallback(
    (slot: BridalSlotKey, el: HTMLDivElement | null) => {
      lookRowThumbRefs.current[slot] = el;
    },
    []
  );

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 1850);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Derived totals, harmony scores, and WhatsApp URL
  const totalPrice = useMemo(
    () => SLOT_ORDER.reduce((sum, s) => sum + (ITEM_BY_KEY[look[s]]?.price ?? 0), 0),
    [look]
  );

  const harmonyScores = useMemo(
    () => SLOT_ORDER.every((slot) => look[slot]) ? computeBridalHarmonyScores(look) : [],
    [look]
  );

  const whatsappUrl = useMemo(
    () =>
      buildDynamicBridalWhatsAppUrl(
        look,
        savedKeys,
        'Rajkot Bridal Studio · 16-hr Humidity-Proof Finish'
      ),
    [look, savedKeys]
  );

  // Wear a single bridal item (makeup, hair, draping, or nails)
  const applySingleItem = useCallback(
    (item: BridalLookItem, sourceEl?: HTMLElement | null) => {
      if (look[item.slot] === item.key) return;
      setHistory((entries) => [...entries.slice(-19), { look, changedSlot: item.slot }]);
      setLook({ ...look, [item.slot]: item.key });
      setLastChangedSlot(item.slot);
      setChangePulseKey((k) => k + 1);
      setBookedReady(false);

      if (sourceEl) {
        flyThumbnail(item.thumb, sourceEl, stripSlotRefs.current[item.slot] ?? null);
      }

      showToast(`Trying on · ${item.name}`);
    },
    [look, showToast]
  );

  const handleCycleSlot = useCallback(
    (slot: BridalSlotKey, syncCatalogFilter = false) => {
      const slotItems = ITEMS_BY_SLOT[slot];
      const currentKey = look[slot];
      const idx = slotItems.findIndex((i) => i.key === currentKey);
      const nextItem = slotItems[(idx + 1) % slotItems.length];
      if (!nextItem) return;

      if (syncCatalogFilter) {
        setSavedOnly(false);
        setActiveTab(slot);
      }

      applySingleItem(nextItem);
    },
    [applySingleItem, look]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prevEntry = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLook(prevEntry.look);
    setLastChangedSlot(prevEntry.changedSlot);
    setChangePulseKey((k) => k + 1);
    setBookedReady(false);
    showToast(getCuratedLook(prevEntry.look)?.name ?? 'Previous look restored');
  }, [history, showToast]);

  // Apply each preset as one look so the preview and booking update together.
  const applyPresetLook = useCallback(
    (targetSelection: BridalLookSelection, toastLabel: string) => {
      setHistory((h) => [...h.slice(-19), { look, changedSlot: 'makeup' }]);
      showToast(toastLabel);

      setLook(targetSelection);
      setActiveCeremony(null);
      setSearchQuery('');
      setSavedOnly(false);
      setActiveTab('all');
      setLastChangedSlot('makeup');
      setChangePulseKey((key) => key + 1);
      setBookedReady(false);
    },
    [look, showToast]
  );

  const handleRunStylist = useCallback(() => {
    const nextIdx = (stylistIndexRef.current + 1) % STYLIST_CURATED_LOOKS.length;
    stylistIndexRef.current = nextIdx;
    const curated = STYLIST_CURATED_LOOKS[nextIdx];
    applyPresetLook(curated.selection, `Bridal Stylist · ${curated.name}`);
  }, [applyPresetLook]);

  const handleApplyCeremonyFullLook = useCallback(
    (ceremonyId: BridalCeremonyId) => {
      const tile = CEREMONY_TILES.find((c) => c.id === ceremonyId);
      if (!tile) return;
      applyPresetLook(tile.preset, `Ceremony Look · ${tile.name}`);
    },
    [applyPresetLook]
  );

  const handleToggleCeremony = useCallback((ceremonyId: BridalCeremonyId) => {
    setSavedOnly(false);
    setActiveCeremony((prev) => (prev === ceremonyId ? null : ceremonyId));
  }, []);

  const handleToggleSaved = useCallback(
    (key: string) => {
      const item = ITEM_BY_KEY[key];
      setSavedKeys((prev) => {
        const exists = prev.includes(key);
        if (exists) {
          if (item) showToast(`Removed · ${item.name}`);
          return prev.filter((k) => k !== key);
        }
        if (item) showToast(`Saved · ${item.name}`);
        return [...prev, key];
      });
    },
    [showToast]
  );

  const handleResetAllFilters = useCallback(() => {
    setActiveTab('all');
    setActiveCeremony(null);
    setSearchQuery('');
    setSavedOnly(false);
    showToast('Showing all bridal styles');
  }, [showToast]);

  const handleBrideProfileClick = useCallback(() => {
    showToast('Bride Profile · Rajkot · 16-hr Trial Ready');
  }, [showToast]);

  const handleBookLookClick = useCallback(
    (buttonEl: HTMLElement | null) => {
      SLOT_ORDER.forEach((slot, idx) => {
        const item = ITEM_BY_KEY[look[slot]];
        if (!item) return;
        flyThumbnail(
          item.thumb,
          lookRowThumbRefs.current[slot] ?? null,
          buttonEl,
          idx * 55
        );
      });

      setBookSweepKey((k) => k + 1);
      const count = SLOT_ORDER.filter((slot) => look[slot]).length;
      setBookBadgeCount(count);
      setBookedReady(true);
      showToast(`${count} bridal ${count === 1 ? 'service' : 'services'} ready · ${formatINR(totalPrice)}`);
    },
    [look, showToast, totalPrice]
  );

  return (
    <section
      id="bridals"
      aria-labelledby="bridals-heading"
      className={`relative w-full transition-colors duration-300 ${
        isLight ? 'bg-[#F7F5EE] text-[#222420]' : 'bg-[#181F18] text-[#F7F5EE]'
      }`}
    >
      {/* Fixed Top-Centre Ink Toast Pill */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="bridal-toast-in pointer-events-none fixed left-1/2 top-5 z-[120] rounded-full bg-[#151515] px-4 py-2 text-[12px] font-medium text-white shadow-[0_12px_28px_rgba(0,0,0,0.28)]"
        >
          {toast.text}
        </div>
      )}

      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 lg:mb-10">
          <div className="mb-3 inline-flex items-center gap-2.5">
            <span className={`h-[1px] w-7 ${isLight ? 'bg-[#79543C]' : 'bg-[#B9A36A]'}`} />
            <p
              className={`font-mono text-xs uppercase tracking-[0.26em] ${
                isLight ? 'text-[#79543C]' : 'text-[#B9A36A]'
              }`}
            >
              NITA&apos;S BRIDAL ATELIER · BUILD YOUR LOOK
            </p>
          </div>
          <BlurRevealHeading
            id="bridals-heading"
            className={`font-display text-4xl uppercase leading-none tracking-[-0.01em] sm:text-5xl md:text-[3.5rem] ${
              isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
            }`}
            segments={[
              { text: 'BRIDAL' },
              { text: 'ATELIER', className: isLight ? 'text-[#737B4C]' : 'text-[#B9A36A]' },
            ]}
          />
        </div>

        <div role="group" aria-labelledby="ready-looks" className="mb-6">
          <h3 id="ready-looks" className="mb-1 font-display text-xl">Ready-made bridal looks</h3>
          <p className="mb-4 text-sm opacity-80">
            Choose a photo to try the matching styles. Jewellery is for inspiration and excluded from the total.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
            {STYLIST_CURATED_LOOKS.map((style, index) => (
              <button
                key={style.name}
                type="button"
                aria-pressed={preset === style}
                onClick={() => {
                  if (preset === style) return;
                  stylistIndexRef.current = index;
                  applyPresetLook(style.selection, style.name);
                }}
                className="group relative cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <span className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-[#737B4C]/15 group-aria-pressed:ring-2 group-aria-pressed:ring-[#B9A36A] group-aria-pressed:ring-offset-2 sm:aspect-square">
                  <img
                    src={style.photo}
                    loading="lazy"
                    decoding="async"
                    alt=""
                    style={{ objectPosition: style.position }}
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                  />
                  {preset === style && (
                    <span aria-hidden="true" className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-[#263627] text-sm text-white">✓</span>
                  )}
                </span>
                <span className="mt-2 block min-h-8 text-xs font-semibold leading-4 sm:text-sm lg:min-h-10">
                  {style.name}
                </span>
              </button>
            ))}
          </div>
          {preset && (
            <p aria-live="polite" className="mt-2 border-l-2 border-[#B9A36A] pl-3 text-sm">
              <strong>{preset.name}</strong> · {preset.jewellery}
            </p>
          )}
        </div>

        {/* 3-Column Maison Edit Try-On Studio Workspace */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,357fr)_minmax(0,500fr)_minmax(0,292fr)] lg:gap-4">
          {/* LEFT COLUMN (Mobile order 3): Bridal Catalog Panel */}
          <div className="order-3 lg:order-1">
            <BridalCatalogPanel
              isLight={isLight}
              look={look}
              activeTab={activeTab}
              activeCeremony={activeCeremony}
              searchQuery={searchQuery}
              savedOnly={savedOnly}
              savedKeys={savedKeys}
              onChangeTab={setActiveTab}
              onToggleCeremony={handleToggleCeremony}
              onClearCeremony={() => setActiveCeremony(null)}
              onApplyCeremonyFullLook={handleApplyCeremonyFullLook}
              onChangeSearch={setSearchQuery}
              onToggleSaved={handleToggleSaved}
              onWearItem={applySingleItem}
              onResetAllFilters={handleResetAllFilters}
              onToggleSavedOnly={setSavedOnly}
              onRunStylist={handleRunStylist}
              onProfileClick={handleBrideProfileClick}
            />
          </div>

          {/* CENTRE COLUMN (Mobile order 1): 360° Standing Bride Try-On Stage */}
          <div className="order-1 lg:order-2">
            <BridalTryOnStage
              isLight={isLight}
              look={look}
              activeCategoryFilter={activeTab}
              canUndo={history.length > 0}
              hoveredSlot={hoveredSlot}
              lastChangedSlot={lastChangedSlot}
              changePulseKey={changePulseKey}
              arMode={arMode}
              onToggleArMode={setArMode}
              onUndo={handleUndo}
              onBrideProfileClick={handleBrideProfileClick}
              onCycleSlot={handleCycleSlot}
              onChooseCategory={setActiveTab}
              onRunStylist={handleRunStylist}
              onHoverSlot={setHoveredSlot}
              registerStripSlotRef={registerStripSlotRef}
            />
          </div>

          {/* RIGHT COLUMN (Mobile order 2): YOUR LOOK + Recommended for you */}
          <div className="order-2 lg:order-3">
            <BridalLookSummaryColumn
              isLight={isLight}
              look={look}
              totalPrice={totalPrice}
              harmonyScores={harmonyScores}
              hoveredSlot={hoveredSlot}
              lastChangedSlot={lastChangedSlot}
              changePulseKey={changePulseKey}
              bookBadgeCount={bookBadgeCount}
              bookSweepKey={bookSweepKey}
              bookedReady={bookedReady}
              whatsappUrl={whatsappUrl}
              onHoverSlot={setHoveredSlot}
              onClickLookRow={(slot) => handleCycleSlot(slot, true)}
              onSelectRecommendation={applySingleItem}
              onBookLookClick={handleBookLookClick}
              registerLookRowThumbRef={registerLookRowThumbRef}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
