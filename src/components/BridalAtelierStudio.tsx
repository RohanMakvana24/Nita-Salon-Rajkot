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
  SLOT_META,
  SLOT_ORDER,
  STYLIST_CURATED_LOOKS,
  buildDynamicBridalWhatsAppUrl,
  computeBridalHarmonyScores,
  resolveStageVisual,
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
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastChangedSlot, setLastChangedSlot] = useState<BridalSlotKey>('makeup');
  const [changePulseKey, setChangePulseKey] = useState(0);
  const [sweepTrigger, setSweepTrigger] = useState<{
    id: number;
    slot: BridalSlotKey;
    fullSweep?: boolean;
  }>({ id: 0, slot: 'makeup' });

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
  const stylistTimersRef = useRef<number[]>([]);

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

  const clearStylistTimers = useCallback(() => {
    stylistTimersRef.current.forEach((id) => window.clearTimeout(id));
    stylistTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearStylistTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearStylistTimers]);

  // Derived totals, harmony scores, stage visual, and WhatsApp URL
  const totalPrice = useMemo(
    () => SLOT_ORDER.reduce((sum, s) => sum + (ITEM_BY_KEY[look[s]]?.price ?? 0), 0),
    [look]
  );

  const harmonyScores = useMemo(() => computeBridalHarmonyScores(look), [look]);

  const stageVisual = useMemo(
    () => resolveStageVisual(look, lastChangedSlot),
    [look, lastChangedSlot]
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
    (
      item: BridalLookItem,
      options?: {
        sourceEl?: HTMLElement | null;
        silentToast?: boolean;
        skipHistory?: boolean;
        fullSweep?: boolean;
      }
    ) => {
      setLook((prev) => {
        if (prev[item.slot] === item.key) return prev;
        if (!options?.skipHistory) {
          setHistory((h) => [...h.slice(-19), { look: prev, changedSlot: item.slot }]);
        }
        return { ...prev, [item.slot]: item.key };
      });

      setLastChangedSlot(item.slot);
      setChangePulseKey((k) => k + 1);
      setSweepTrigger((prev) => ({
        id: prev.id + 1,
        slot: item.slot,
        fullSweep: options?.fullSweep,
      }));
      setBookedReady(false);

      if (options?.sourceEl) {
        flyThumbnail(item.thumb, options.sourceEl, stripSlotRefs.current[item.slot] ?? null);
      }

      if (!options?.silentToast) {
        showToast(`Trying on · ${item.name}`);
      }
    },
    [showToast]
  );

  const handleWearItem = useCallback(
    (item: BridalLookItem, sourceEl: HTMLElement | null) => {
      clearStylistTimers();
      applySingleItem(item, { sourceEl });
    },
    [applySingleItem, clearStylistTimers]
  );

  const handleCycleSlot = useCallback(
    (slot: BridalSlotKey, syncCatalogFilter = false) => {
      clearStylistTimers();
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
    [applySingleItem, clearStylistTimers, look]
  );

  const handleUndo = useCallback(() => {
    clearStylistTimers();
    if (history.length === 0) return;
    const prevEntry = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLook(prevEntry.look);
    setLastChangedSlot(prevEntry.changedSlot);
    setChangePulseKey((k) => k + 1);
    setSweepTrigger((prev) => ({
      id: prev.id + 1,
      slot: prevEntry.changedSlot,
      fullSweep: true,
    }));
    setBookedReady(false);
    showToast(`Restored · ${SLOT_META[prevEntry.changedSlot].shortLabel}`);
  }, [clearStylistTimers, history, showToast]);

  // Staggered 520ms multi-slot transformation (AI Bridal Stylist or Full Ceremony Preset)
  const applyStaggeredLook = useCallback(
    (targetSelection: BridalLookSelection, toastLabel: string) => {
      clearStylistTimers();
      setHistory((h) => [...h.slice(-19), { look, changedSlot: 'makeup' }]);
      showToast(toastLabel);

      const slotsToUpdate = SLOT_ORDER.filter((s) => targetSelection[s] !== look[s]);
      const sequence = slotsToUpdate.length > 0 ? slotsToUpdate : SLOT_ORDER;

      sequence.forEach((slot, idx) => {
        const timerId = window.setTimeout(() => {
          const item = ITEM_BY_KEY[targetSelection[slot]];
          if (!item) return;
          setLook((prev) => ({ ...prev, [slot]: item.key }));
          setLastChangedSlot(slot);
          setChangePulseKey((k) => k + 1);
          setSweepTrigger((prev) => ({
            id: prev.id + 1,
            slot,
            fullSweep: idx === 0,
          }));
          setBookedReady(false);
        }, idx * 520);
        stylistTimersRef.current.push(timerId);
      });
    },
    [clearStylistTimers, look, showToast]
  );

  const handleRunStylist = useCallback(() => {
    const nextIdx = (stylistIndexRef.current + 1) % STYLIST_CURATED_LOOKS.length;
    stylistIndexRef.current = nextIdx;
    const curated = STYLIST_CURATED_LOOKS[nextIdx];
    applyStaggeredLook(curated.selection, `Bridal Stylist · ${curated.name}`);
  }, [applyStaggeredLook]);

  const handleApplyCeremonyFullLook = useCallback(
    (ceremonyId: BridalCeremonyId) => {
      const tile = CEREMONY_TILES.find((c) => c.id === ceremonyId);
      if (!tile) return;
      applyStaggeredLook(tile.preset, `Ceremony Look · ${tile.name}`);
    },
    [applyStaggeredLook]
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
      setBookBadgeCount(4);
      setBookedReady(true);
      showToast(`4 bridal services ready · ${formatINR(totalPrice)}`);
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

      {/* Section Header — Aligned with Joie Salon's signature editorial rhythm */}
      <div className="site-container mb-8 lg:mb-10">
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

      {/* 3-Column Maison Edit Try-On Studio Workspace */}
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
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
              onWearItem={handleWearItem}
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
              visual={stageVisual}
              sweepTrigger={sweepTrigger}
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
              onSelectRecommendation={(item, sourceEl) => handleWearItem(item, sourceEl)}
              onBookLookClick={handleBookLookClick}
              registerLookRowThumbRef={registerLookRowThumbRef}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
