'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Copy,
  Crown,
  Dices,
  Focus,
  Gift,
  Heart,
  Layers,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Scissors,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  BRIDAL_ADDONS,
  BRIDAL_ATELIER_LOOKS,
  BRIDAL_TIME_SLOTS,
  CEREMONY_CATEGORIES,
  DRAPING_OPTIONS,
  HAIR_STYLE_OPTIONS,
  LIGHTING_FILTERS,
  LIP_TONE_SWATCHES,
  MAKEUP_FINISH_OPTIONS,
  SAMPLE_BRIDES,
  SERVICE_CATEGORY_META,
  buildAtelierBookingWhatsAppUrl,
  formatINR,
  type BookedCeremonyPackage,
  type CeremonyCategory,
  type PieceGroupKey,
} from '../data/bridalAtelierData';
import './BridalAtelierStudio.css';

type StudioTab = 'looks' | 'categories' | 'glam' | 'addons' | 'summary' | 'book';
type PoseFraming = 'full' | 'mid' | 'portrait';

interface HistorySnapshot {
  lookIndex: number;
  filterIndex: number;
  glow: number;
}

interface RenderLayer {
  id: number;
  image: string;
  isIncoming: boolean;
}

interface SavedLookSnapshot {
  id: string;
  lookIndex: number;
  lookName: string;
  image: string;
  filterIndex: number;
  filterLabel: string;
  glow: number;
  makeupFinish: string;
  hairStyle: string;
  drapingStyle: string;
}

const TOP_TABS: { id: StudioTab; code: string; label: string }[] = [
  { id: 'looks', code: '01', label: 'Ceremonies' },
  { id: 'categories', code: '02', label: 'Categories' },
  { id: 'glam', code: '03', label: 'Glam & Drape' },
  { id: 'addons', code: '04', label: 'Add-Ons' },
  { id: 'summary', code: '05', label: 'Dossier' },
  { id: 'book', code: '06', label: 'Book Package' },
];

const POSE_SEQUENCE: PoseFraming[] = ['full', 'mid', 'portrait'];
const POSE_LABELS: Record<PoseFraming, string> = {
  full: 'Full Length',
  mid: 'Mid Portrait',
  portrait: 'Close Portrait',
};

const FAMILY_MAKEUP_RATE = 4500;

export function BridalAtelierStudio() {
  // Core studio navigation & selection state
  const [activeTab, setActiveTab] = useState<StudioTab>('looks');
  const [activeSideItem, setActiveSideItem] = useState<string>('looks');
  const [category, setCategory] = useState<CeremonyCategory>('all');
  const [activeServiceGroup, setActiveServiceGroup] = useState<PieceGroupKey | 'all'>('all');
  const [lookIndex, setLookIndex] = useState<number>(0);
  const [filterIndex, setFilterIndex] = useState<number>(0);
  const [glow, setGlow] = useState<number>(74);
  const [pose, setPose] = useState<PoseFraming>('full');

  // Scan-line wipe reveal layers
  const layerSeqRef = useRef<number>(1);
  const [layers, setLayers] = useState<RenderLayer[]>([
    { id: 1, image: BRIDAL_ATELIER_LOOKS[0].image, isIncoming: false },
  ]);
  const [scanKey, setScanKey] = useState<number>(0);

  // Undo / Redo history stack
  const [history, setHistory] = useState<HistorySnapshot[]>([
    { lookIndex: 0, filterIndex: 0, glow: 74 },
  ]);
  const [historyPos, setHistoryPos] = useState<number>(0);

  // Bride profile state
  const [brideIdx, setBrideIdx] = useState<number>(0);
  const [brideName, setBrideName] = useState<string>(SAMPLE_BRIDES[0].name);
  const [editingName, setEditingName] = useState<boolean>(false);
  const [shuffleRot, setShuffleRot] = useState<number>(0);

  // Glam customization state
  const [makeupFinish, setMakeupFinish] = useState<string>(
    BRIDAL_ATELIER_LOOKS[0].defaultMakeup
  );
  const [lipToneId, setLipToneId] = useState<string>(LIP_TONE_SWATCHES[0].id);
  const [hairStyle, setHairStyle] = useState<string>(
    BRIDAL_ATELIER_LOOKS[0].defaultHair
  );
  const [drapingStyle, setDrapingStyle] = useState<string>(
    BRIDAL_ATELIER_LOOKS[0].defaultDraping
  );
  const [eyeDrama, setEyeDrama] = useState<number>(62);
  const [blushTint, setBlushTint] = useState<number>(54);

  // Category-wise service selections & multi-ceremony itinerary bag
  const [openGroups, setOpenGroups] = useState<Record<PieceGroupKey, boolean>>({
    makeup: true,
    hair: true,
    draping: false,
    nails: false,
  });
  const [excludedPieceIds, setExcludedPieceIds] = useState<Record<string, boolean>>({});
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(['trial-session']);
  const [familyMakeupCount, setFamilyMakeupCount] = useState<number>(0);
  const [bookedCeremonies, setBookedCeremonies] = useState<BookedCeremonyPackage[]>([]);

  // Favorites, saved lookbook, filter menu, roulette, booking form, toast
  const [favorites, setFavorites] = useState<string[]>([BRIDAL_ATELIER_LOOKS[0].id]);
  const [savedLooks, setSavedLooks] = useState<SavedLookSnapshot[]>([]);
  const [libraryOpen, setLibraryOpen] = useState<boolean>(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState<boolean>(false);
  const [saveShine, setSaveShine] = useState<boolean>(false);
  const [rouletteId, setRouletteId] = useState<string | null>(null);
  const [diceSpin, setDiceSpin] = useState<number>(0);
  const [isRouletting, setIsRouletting] = useState<boolean>(false);

  // Booking form fields & confirmation state
  const [bridePhone, setBridePhone] = useState<string>('');
  const [weddingDate, setWeddingDate] = useState<string>('');
  const [timeSlot, setTimeSlot] = useState<string>(BRIDAL_TIME_SLOTS[0]);
  const [venueMode, setVenueMode] = useState<'salon' | 'venue'>('salon');
  const [phoneNote, setPhoneNote] = useState<string>('');
  const [bookingConfirmedCode, setBookingConfirmedCode] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  // Auto-typed bridal brief in Summary tab
  const [storyTyped, setStoryTyped] = useState<string>('');
  const [storySeed, setStorySeed] = useState<number>(0);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const rouletteTimerRef = useRef<number | null>(null);

  const activeLook = BRIDAL_ATELIER_LOOKS[lookIndex];
  const activeFilter = LIGHTING_FILTERS[filterIndex];
  const activeBrideMeta = SAMPLE_BRIDES[brideIdx];
  const activeLipTone =
    LIP_TONE_SWATCHES.find((s) => s.id === lipToneId) ?? LIP_TONE_SWATCHES[0];

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  // Preload all 6 bridal cutouts cleanly on mount
  useEffect(() => {
    BRIDAL_ATELIER_LOOKS.forEach((look) => {
      const img = new window.Image();
      img.src = look.image;
    });
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rouletteTimerRef.current) window.clearTimeout(rouletteTimerRef.current);
    };
  }, []);

  // Trigger horizontal scan-line feedback without changing look
  const triggerRescan = useCallback(() => {
    setScanKey((k) => k + 1);
  }, []);

  // Push immutable history snapshot
  const pushHistory = useCallback(
    (next: HistorySnapshot) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyPos + 1);
        const last = sliced[sliced.length - 1];
        if (
          last &&
          last.lookIndex === next.lookIndex &&
          last.filterIndex === next.filterIndex &&
          last.glow === next.glow
        ) {
          return prev;
        }
        const updated = [...sliced, next].slice(-24);
        setHistoryPos(updated.length - 1);
        return updated;
      });
    },
    [historyPos]
  );

  // Swap center standing bridal look with signature top-to-bottom clip-path wipe + scan beam
  const selectLook = useCallback(
    (
      nextIdx: number,
      options?: {
        recordHistory?: boolean;
        nextFilter?: number;
        nextGlow?: number;
        silent?: boolean;
      }
    ) => {
      const clampedIdx =
        (nextIdx + BRIDAL_ATELIER_LOOKS.length) % BRIDAL_ATELIER_LOOKS.length;
      const target = BRIDAL_ATELIER_LOOKS[clampedIdx];
      const shouldRecord = options?.recordHistory ?? true;

      if (clampedIdx !== lookIndex) {
        layerSeqRef.current += 1;
        const incomingId = layerSeqRef.current;
        setLayers((prev) => [
          ...prev.slice(-1),
          { id: incomingId, image: target.image, isIncoming: true },
        ]);
        setScanKey((k) => k + 1);
      } else {
        setScanKey((k) => k + 1);
      }

      setLookIndex(clampedIdx);
      setMakeupFinish(target.defaultMakeup);
      setHairStyle(target.defaultHair);
      setDrapingStyle(target.defaultDraping);

      const resolvedFilter = options?.nextFilter ?? filterIndex;
      const resolvedGlow = options?.nextGlow ?? glow;
      if (options?.nextFilter !== undefined) setFilterIndex(options.nextFilter);
      if (options?.nextGlow !== undefined) setGlow(options.nextGlow);

      if (shouldRecord) {
        pushHistory({
          lookIndex: clampedIdx,
          filterIndex: resolvedFilter,
          glow: resolvedGlow,
        });
      }

      if (!options?.silent) {
        showToast(`${target.name} · ${target.occasion}`);
      }
    },
    [filterIndex, glow, lookIndex, pushHistory, showToast]
  );

  const handleWipeEnd = useCallback((completedId: number) => {
    setLayers((prev) => {
      const target = prev.find((l) => l.id === completedId);
      if (!target) return prev;
      return [{ id: target.id, image: target.image, isIncoming: false }];
    });
  }, []);

  // Undo / Redo / Reset handlers
  const canUndo = historyPos > 0;
  const canRedo = historyPos < history.length - 1;

  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    const nextPos = historyPos - 1;
    const snap = history[nextPos];
    setHistoryPos(nextPos);
    selectLook(snap.lookIndex, {
      recordHistory: false,
      nextFilter: snap.filterIndex,
      nextGlow: snap.glow,
      silent: true,
    });
    showToast('Reverted to previous look');
  }, [canUndo, history, historyPos, selectLook, showToast]);

  const handleRedo = useCallback(() => {
    if (!canRedo) return;
    const nextPos = historyPos + 1;
    const snap = history[nextPos];
    setHistoryPos(nextPos);
    selectLook(snap.lookIndex, {
      recordHistory: false,
      nextFilter: snap.filterIndex,
      nextGlow: snap.glow,
      silent: true,
    });
    showToast('Restored styling edit');
  }, [canRedo, history, historyPos, selectLook, showToast]);

  const handleReset = useCallback(() => {
    setPose('full');
    setCategory('all');
    setActiveServiceGroup('all');
    setEyeDrama(62);
    setBlushTint(54);
    setExcludedPieceIds({});
    setSelectedAddonIds(['trial-session']);
    setFamilyMakeupCount(0);
    setBookedCeremonies([]);
    setBookingConfirmedCode(null);
    selectLook(0, {
      recordHistory: true,
      nextFilter: 0,
      nextGlow: 74,
      silent: true,
    });
    showToast('Atelier studio reset');
  }, [selectLook, showToast]);

  const handleCyclePose = useCallback(() => {
    setPose((prev) => {
      const next =
        POSE_SEQUENCE[(POSE_SEQUENCE.indexOf(prev) + 1) % POSE_SEQUENCE.length];
      showToast(`Framing: ${POSE_LABELS[next]}`);
      return next;
    });
  }, [showToast]);

  // Scoped keyboard shortcuts when #bridals is visible in viewport
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inView =
        rect.top < window.innerHeight * 0.75 &&
        rect.bottom > window.innerHeight * 0.25;
      if (!inView) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectLook(lookIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectLook(lookIndex - 1);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, lookIndex, selectLook]);

  // Subtle pointer parallax on the architectural stage & bride
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      el.style.setProperty('--bx', `${(-nx * 10).toFixed(2)}px`);
      el.style.setProperty('--by', `${(-ny * 6).toFixed(2)}px`);
      el.style.setProperty('--mx', `${(nx * 5).toFixed(2)}px`);
    },
    []
  );

  const handlePointerLeave = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.style.setProperty('--bx', '0px');
    el.style.setProperty('--by', '0px');
    el.style.setProperty('--mx', '0px');
  }, []);

  // Filtered ceremony looks
  const filteredLooks = useMemo(() => {
    if (category === 'all') return BRIDAL_ATELIER_LOOKS;
    return BRIDAL_ATELIER_LOOKS.filter((l) => l.category === category);
  }, [category]);

  // Active selected pieces & pricing breakdown for current look
  const selectedPieces = useMemo(
    () => activeLook.pieces.filter((p) => !excludedPieceIds[p.id]),
    [activeLook.pieces, excludedPieceIds]
  );

  const selectedAddons = useMemo(
    () => BRIDAL_ADDONS.filter((a) => selectedAddonIds.includes(a.id)),
    [selectedAddonIds]
  );

  const currentLookRitualsTotal = useMemo(
    () => selectedPieces.reduce((sum, p) => sum + p.price, 0),
    [selectedPieces]
  );

  const bookedCeremoniesTotal = useMemo(
    () => bookedCeremonies.reduce((sum, c) => sum + c.subtotal, 0),
    [bookedCeremonies]
  );

  const isCurrentLookInItinerary = useMemo(
    () => bookedCeremonies.some((c) => c.lookId === activeLook.id),
    [activeLook.id, bookedCeremonies]
  );

  // If user has added ceremonies to their multi-ceremony itinerary, sum all booked ceremonies
  // (plus the active look if it isn't already in the itinerary, or strictly booked ceremonies when in book tab)
  const effectiveCeremoniesSubtotal = useMemo(() => {
    if (bookedCeremonies.length === 0) return currentLookRitualsTotal;
    if (isCurrentLookInItinerary) {
      // Replace the stored subtotal for current look with live edits if viewing it
      return bookedCeremonies.reduce(
        (sum, c) =>
          sum + (c.lookId === activeLook.id ? currentLookRitualsTotal : c.subtotal),
        0
      );
    }
    return bookedCeremoniesTotal;
  }, [
    activeLook.id,
    bookedCeremonies,
    bookedCeremoniesTotal,
    currentLookRitualsTotal,
    isCurrentLookInItinerary,
  ]);

  const addonsTotal = useMemo(
    () => selectedAddons.reduce((sum, a) => sum + a.price, 0),
    [selectedAddons]
  );

  const familyTotal = familyMakeupCount * FAMILY_MAKEUP_RATE;
  const estimatedTotal = effectiveCeremoniesSubtotal + addonsTotal + familyTotal;

  const bookingBagCount =
    (bookedCeremonies.length > 0
      ? bookedCeremonies.reduce((sum, c) => sum + c.selectedPieces.length, 0)
      : selectedPieces.length) +
    selectedAddons.length +
    familyMakeupCount;

  const isCurrentFavorite = favorites.includes(activeLook.id);

  // Add or update current ceremony look in the Multi-Ceremony Bridal Package
  const handleAddOrUpdateCeremonyInPackage = useCallback(() => {
    if (selectedPieces.length === 0) {
      showToast('Select at least one category service to add this ceremony');
      return;
    }

    const pkg: BookedCeremonyPackage = {
      id: `${activeLook.id}-${Date.now()}`,
      lookId: activeLook.id,
      lookName: activeLook.name,
      category: activeLook.category,
      occasion: activeLook.occasion,
      duration: activeLook.duration,
      image: activeLook.image,
      makeupFinish,
      lipTone: activeLipTone.label,
      hairStyle,
      drapingStyle,
      lightingLabel: activeFilter.label,
      glowPercent: glow,
      selectedPieces,
      subtotal: currentLookRitualsTotal,
    };

    setBookedCeremonies((prev) => {
      const existsIdx = prev.findIndex((c) => c.lookId === activeLook.id);
      if (existsIdx >= 0) {
        const next = [...prev];
        next[existsIdx] = pkg;
        return next;
      }
      return [...prev, pkg];
    });

    showToast(
      isCurrentLookInItinerary
        ? `Updated ${activeLook.name} in Bridal Package`
        : `Added ${activeLook.name} (${selectedPieces.length} services) to Bridal Package`
    );
  }, [
    activeFilter.label,
    activeLipTone.label,
    activeLook.category,
    activeLook.duration,
    activeLook.id,
    activeLook.image,
    activeLook.name,
    activeLook.occasion,
    currentLookRitualsTotal,
    drapingStyle,
    glow,
    hairStyle,
    isCurrentLookInItinerary,
    makeupFinish,
    selectedPieces,
    showToast,
  ]);

  const handleRemoveCeremonyFromPackage = useCallback(
    (lookId: string, name: string) => {
      setBookedCeremonies((prev) => prev.filter((c) => c.lookId !== lookId));
      showToast(`Removed ${name} from Bridal Package`);
    },
    [showToast]
  );

  // Category-level bulk actions: Select All in Category / Essential Only / Clear Category
  const handleSelectAllInCategory = useCallback(
    (groupKey: PieceGroupKey) => {
      const groupPieceIds = activeLook.pieces
        .filter((p) => p.group === groupKey)
        .map((p) => p.id);
      setExcludedPieceIds((prev) => {
        const next = { ...prev };
        groupPieceIds.forEach((id) => {
          delete next[id];
        });
        return next;
      });
      const meta = SERVICE_CATEGORY_META.find((m) => m.key === groupKey);
      showToast(`All ${meta?.label ?? groupKey} rituals selected`);
    },
    [activeLook.pieces, showToast]
  );

  const handleSelectEssentialOnlyInCategory = useCallback(
    (groupKey: PieceGroupKey) => {
      const groupPieces = activeLook.pieces.filter((p) => p.group === groupKey);
      setExcludedPieceIds((prev) => {
        const next = { ...prev };
        groupPieces.forEach((p) => {
          if (p.essential) {
            delete next[p.id];
          } else {
            next[p.id] = true;
          }
        });
        return next;
      });
      const meta = SERVICE_CATEGORY_META.find((m) => m.key === groupKey);
      showToast(`Set ${meta?.label ?? groupKey} to essential rituals`);
    },
    [activeLook.pieces, showToast]
  );

  const handleSelectAllCategoriesForLook = useCallback(() => {
    setExcludedPieceIds((prev) => {
      const next = { ...prev };
      activeLook.pieces.forEach((p) => {
        delete next[p.id];
      });
      return next;
    });
    showToast(`All ${activeLook.pieces.length} category rituals selected`);
  }, [activeLook.pieces, showToast]);

  const handleSelectEssentialForLook = useCallback(() => {
    setExcludedPieceIds((prev) => {
      const next = { ...prev };
      activeLook.pieces.forEach((p) => {
        if (p.essential) {
          delete next[p.id];
        } else {
          next[p.id] = true;
        }
      });
      return next;
    });
    showToast('Essential bridal rituals selected across all categories');
  }, [activeLook.pieces, showToast]);

  // Toggle favorite look
  const toggleFavorite = useCallback(
    (id: string, name?: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(id);
        showToast(
          exists
            ? `Removed ${name ?? 'look'} from favorites`
            : `Saved ${name ?? 'look'} to favorites`
        );
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [showToast]
  );

  // Toggle piece inclusion in booking bag
  const togglePiece = useCallback((pieceId: string) => {
    setExcludedPieceIds((prev) => ({
      ...prev,
      [pieceId]: !prev[pieceId],
    }));
  }, []);

  // Toggle add-on card
  const toggleAddon = useCallback((addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  }, []);

  // Shuffle sample bride persona
  const handleShuffleBride = useCallback(() => {
    setShuffleRot((r) => r + 180);
    setBrideIdx((prev) => {
      const next = (prev + 1) % SAMPLE_BRIDES.length;
      setBrideName(SAMPLE_BRIDES[next].name);
      showToast(`Bride dossier: ${SAMPLE_BRIDES[next].name}`);
      return next;
    });
  }, [showToast]);

  // Roulette "Surprise Edit"
  const handleSurpriseEdit = useCallback(() => {
    if (isRouletting) return;
    setIsRouletting(true);
    setDiceSpin((d) => d + 360);
    setActiveTab('looks');
    setActiveSideItem('looks');

    const pool =
      filteredLooks.length > 1 ? filteredLooks : BRIDAL_ATELIER_LOOKS;
    const totalSteps = 10;
    let step = 0;

    const runStep = () => {
      const picked = pool[step % pool.length];
      setRouletteId(picked.id);
      step += 1;

      if (step < totalSteps) {
        const delay = 65 + step * 18;
        rouletteTimerRef.current = window.setTimeout(runStep, delay);
      } else {
        const finalIdx =
          (lookIndex +
            1 +
            ((diceSpin / 360) % (BRIDAL_ATELIER_LOOKS.length - 1))) %
          BRIDAL_ATELIER_LOOKS.length;
        const nextFilterIdx =
          (filterIndex + 1 + (step % 3)) % LIGHTING_FILTERS.length;
        const nextGlow = 64 + ((finalIdx * 7) % 30);
        setRouletteId(null);
        setIsRouletting(false);
        selectLook(finalIdx, {
          recordHistory: true,
          nextFilter: nextFilterIdx,
          nextGlow,
        });
      }
    };

    runStep();
  }, [
    diceSpin,
    filterIndex,
    filteredLooks,
    isRouletting,
    lookIndex,
    selectLook,
  ]);

  // Filter selection
  const handleSelectFilter = useCallback(
    (idx: number) => {
      setFilterIndex(idx);
      setFilterMenuOpen(false);
      pushHistory({ lookIndex, filterIndex: idx, glow });
      showToast(`Lighting: ${LIGHTING_FILTERS[idx].label}`);
    },
    [glow, lookIndex, pushHistory, showToast]
  );

  // Hotspot click opens matching service category in Categories tab
  const handleHotspotClick = useCallback((group: PieceGroupKey) => {
    setActiveTab('categories');
    setActiveSideItem('categories');
    setActiveServiceGroup(group);
    setOpenGroups({
      makeup: group === 'makeup',
      hair: group === 'hair',
      draping: group === 'draping',
      nails: group === 'nails',
    });
  }, []);

  // Sidebar menu navigation
  const handleSideNav = useCallback((id: string) => {
    setActiveSideItem(id);
    if (id === 'looks') {
      setActiveTab('looks');
    } else if (id === 'categories') {
      setActiveTab('categories');
    } else if (id === 'glam') {
      setActiveTab('glam');
    } else if (id === 'addons') {
      setActiveTab('addons');
    } else if (id === 'summary') {
      setActiveTab('summary');
    } else if (id === 'book') {
      setActiveTab('book');
    }
  }, []);

  // Save current edit to Lookbook Drawer & advance to Booking tab
  const handleSaveAndBook = useCallback(() => {
    setSaveShine(true);
    window.setTimeout(() => setSaveShine(false), 900);

    const snapshot: SavedLookSnapshot = {
      id: `${activeLook.id}-${filterIndex}-${glow}-${savedLooks.length + 1}`,
      lookIndex,
      lookName: activeLook.name,
      image: activeLook.image,
      filterIndex,
      filterLabel: activeFilter.label,
      glow,
      makeupFinish,
      hairStyle,
      drapingStyle,
    };

    setSavedLooks((prev) => [snapshot, ...prev.slice(0, 7)]);

    // Also ensure current look is added/updated in the Bridal Package itinerary
    const pkg: BookedCeremonyPackage = {
      id: `${activeLook.id}-${Date.now()}`,
      lookId: activeLook.id,
      lookName: activeLook.name,
      category: activeLook.category,
      occasion: activeLook.occasion,
      duration: activeLook.duration,
      image: activeLook.image,
      makeupFinish,
      lipTone: activeLipTone.label,
      hairStyle,
      drapingStyle,
      lightingLabel: activeFilter.label,
      glowPercent: glow,
      selectedPieces,
      subtotal: currentLookRitualsTotal,
    };

    setBookedCeremonies((prev) => {
      const existsIdx = prev.findIndex((c) => c.lookId === activeLook.id);
      if (existsIdx >= 0) {
        const next = [...prev];
        next[existsIdx] = pkg;
        return next;
      }
      return [...prev, pkg];
    });

    setActiveTab('book');
    setActiveSideItem('book');
    showToast(`Added "${activeLook.name}" · Ready to confirm wedding booking`);
  }, [
    activeFilter.label,
    activeLipTone.label,
    activeLook.category,
    activeLook.duration,
    activeLook.id,
    activeLook.image,
    activeLook.name,
    activeLook.occasion,
    currentLookRitualsTotal,
    drapingStyle,
    filterIndex,
    glow,
    hairStyle,
    lookIndex,
    makeupFinish,
    savedLooks.length,
    selectedPieces,
    showToast,
  ]);

  // Load saved look from Lookbook drawer
  const handleLoadSaved = useCallback(
    (snap: SavedLookSnapshot) => {
      setMakeupFinish(snap.makeupFinish);
      setHairStyle(snap.hairStyle);
      setDrapingStyle(snap.drapingStyle);
      selectLook(snap.lookIndex, {
        recordHistory: true,
        nextFilter: snap.filterIndex,
        nextGlow: snap.glow,
      });
    },
    [selectLook]
  );

  // Live CSS realism/glow filter for the standing bride
  const modelRealismFilter = useMemo(() => {
    const contrast = (
      0.94 +
      (glow / 100) * 0.14 +
      (eyeDrama / 100) * 0.04
    ).toFixed(3);
    const saturate = (
      0.9 +
      (glow / 100) * 0.16 +
      (blushTint / 100) * 0.08
    ).toFixed(3);
    const brightness = (0.97 + (glow / 100) * 0.07).toFixed(3);
    return `contrast(${contrast}) saturate(${saturate}) brightness(${brightness})`;
  }, [blushTint, eyeDrama, glow]);

  // Summary 5-axis Radar scores (0–100)
  const radarMetrics = useMemo(() => {
    const radiance = Math.min(
      98,
      Math.round(52 + glow * 0.42 + blushTint * 0.08)
    );
    const longevity =
      makeupFinish === 'Airbrush Pro'
        ? 97
        : makeupFinish === 'HD Bridal'
          ? 91
          : makeupFinish === 'Soft Glam'
            ? 84
            : 86;
    const glam = Math.min(
      98,
      Math.round(48 + eyeDrama * 0.45 + selectedAddons.length * 4)
    );
    const tradition =
      activeLook.category === 'wedding'
        ? 96
        : activeLook.category === 'haldi' || activeLook.category === 'mehndi'
          ? 88
          : 78;
    const comfort = Math.min(
      96,
      Math.round(
        88 -
          (makeupFinish === 'Airbrush Pro' ? 4 : 0) +
          (venueMode === 'venue' ? 6 : 2)
      )
    );
    return [
      { label: 'Radiance', value: radiance },
      { label: 'Longevity', value: longevity },
      { label: 'Glam', value: glam },
      { label: 'Tradition', value: tradition },
      { label: 'Comfort', value: comfort },
    ];
  }, [
    activeLook.category,
    blushTint,
    eyeDrama,
    glow,
    makeupFinish,
    selectedAddons.length,
    venueMode,
  ]);

  // Full narrative brief for auto-typing in Summary tab
  const fullStoryBrief = useMemo(() => {
    const name = brideName.trim() || 'Our Bride';
    const ceremonyText =
      bookedCeremonies.length > 1
        ? `a ${bookedCeremonies.length}-ceremony bridal suite (${bookedCeremonies.map((c) => c.lookName).join(', ')})`
        : `her ${activeLook.occasion} with the ${activeLook.name} edit`;
    const addonNote =
      selectedAddons.length > 0
        ? ` Paired with ${selectedAddons.map((a) => a.name).join(' and ')} for complete bridal preparation.`
        : '';
    const familyNote =
      familyMakeupCount > 0
        ? ` Includes coordinated glam for ${familyMakeupCount} family / bridesmaid guest${familyMakeupCount > 1 ? 's' : ''}.`
        : '';
    const variants = [
      `Curated for ${name}: ${ceremonyText} featuring ${makeupFinish} complexion architecture, ${activeLipTone.label} lip couture, ${hairStyle}, and ${drapingStyle}. Tuned under ${activeFilter.label} lighting at ${glow}% bridal radiance.${addonNote}${familyNote} Estimated atelier investment: ${formatINR(estimatedTotal)}.`,
      `${name}'s bespoke Nita's Salon wedding dossier blends ${makeupFinish} skin perfection with ${hairStyle} and precision ${drapingStyle}. Designed to photograph flawlessly under ${activeFilter.label} illumination with ${glow}% luminosity.${addonNote}${familyNote} Total curated package: ${formatINR(estimatedTotal)}.`,
    ];
    return variants[storySeed % variants.length];
  }, [
    activeFilter.label,
    activeLipTone.label,
    activeLook.name,
    activeLook.occasion,
    bookedCeremonies,
    brideName,
    drapingStyle,
    estimatedTotal,
    familyMakeupCount,
    glow,
    hairStyle,
    makeupFinish,
    selectedAddons,
    storySeed,
  ]);

  // Auto-type effect when Summary tab is active
  useEffect(() => {
    if (activeTab !== 'summary') return;
    setStoryTyped('');
    let idx = 0;
    const interval = window.setInterval(() => {
      idx += 2;
      setStoryTyped(fullStoryBrief.slice(0, idx));
      if (idx >= fullStoryBrief.length) {
        window.clearInterval(interval);
      }
    }, 20);
    return () => window.clearInterval(interval);
  }, [activeTab, fullStoryBrief]);

  // Build live WhatsApp booking link
  const whatsappBookingUrl = useMemo(
    () =>
      buildAtelierBookingWhatsAppUrl({
        brideName,
        bridePhone,
        weddingDate,
        timeSlot,
        venueMode,
        phoneNote,
        look: activeLook,
        makeupFinish,
        lipTone: activeLipTone.label,
        hairStyle,
        drapingStyle,
        lightingLabel: activeFilter.label,
        glowPercent: glow,
        selectedPieces,
        selectedAddons,
        familyMakeupCount,
        bookedCeremonies,
        savedLookNames: savedLooks.map((s) => s.lookName),
        estimatedTotal,
      }),
    [
      activeFilter.label,
      activeLipTone.label,
      activeLook,
      bookedCeremonies,
      brideName,
      bridePhone,
      drapingStyle,
      estimatedTotal,
      familyMakeupCount,
      glow,
      hairStyle,
      makeupFinish,
      phoneNote,
      savedLooks,
      selectedAddons,
      selectedPieces,
      timeSlot,
      venueMode,
      weddingDate,
    ]
  );

  // Confirm in-app Bridal Dossier Booking Reference & Copy summary
  const handleConfirmInAppBooking = useCallback(() => {
    const code = `NITA-BR-${String(1040 + lookIndex * 17 + selectedPieces.length * 3)}`;
    setBookingConfirmedCode(code);
    showToast(`Bridal Package ${code} prepared · Ready for WhatsApp dispatch`);
  }, [lookIndex, selectedPieces.length, showToast]);

  const handleCopyBookingDossier = useCallback(() => {
    const summaryText = [
      `NITA'S SALON — BRIDAL ATELIER DOSSIER`,
      `Bride: ${brideName || 'Bridal Guest'} ${bridePhone ? `(${bridePhone})` : ''}`,
      `Date & Slot: ${weddingDate || 'TBD'} · ${timeSlot}`,
      `Location: ${venueMode === 'venue' ? 'On-Venue Bridal Suite' : "At Nita's Salon, Rajkot"}`,
      bookedCeremonies.length > 0
        ? `Ceremonies: ${bookedCeremonies.map((c) => `${c.lookName} (${formatINR(c.subtotal)})`).join(' + ')}`
        : `Look: ${activeLook.name} (${selectedPieces.length} rituals — ${formatINR(currentLookRitualsTotal)})`,
      selectedAddons.length > 0
        ? `Add-Ons: ${selectedAddons.map((a) => a.name).join(', ')}`
        : '',
      familyMakeupCount > 0 ? `Family Glam: ${familyMakeupCount} guests` : '',
      `Total Package Estimate: ${formatINR(estimatedTotal)}`,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(summaryText).then(() => {
        setCopiedSummary(true);
        showToast('Copied itemized bridal dossier to clipboard');
        window.setTimeout(() => setCopiedSummary(false), 2000);
      });
    }
  }, [
    activeLook.name,
    bookedCeremonies,
    brideName,
    bridePhone,
    currentLookRitualsTotal,
    estimatedTotal,
    familyMakeupCount,
    selectedAddons,
    selectedPieces.length,
    showToast,
    timeSlot,
    venueMode,
    weddingDate,
  ]);

  // Compute SVG polygon coordinates for the 5-axis Bridal Profile Radar chart
  const radarPolygon = useMemo(() => {
    const cx = 110;
    const cy = 96;
    const maxR = 64;
    return radarMetrics
      .map((m, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / radarMetrics.length;
        const r = (m.value / 100) * maxR;
        return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
      })
      .join(' ');
  }, [radarMetrics]);

  // Filtered service categories in Tab 2
  const visibleServiceGroups = useMemo(() => {
    if (activeServiceGroup === 'all') return SERVICE_CATEGORY_META;
    return SERVICE_CATEGORY_META.filter((g) => g.key === activeServiceGroup);
  }, [activeServiceGroup]);

  return (
    <section
      id="bridals"
      ref={sectionRef}
      className="ba-section"
      aria-label="Nita's Salon Interactive Bridal Atelier and Category-Wise Wedding Booking Studio"
    >
      <div
        ref={viewportRef}
        className="ba-viewport"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="ba-ambient" aria-hidden="true" />

        {/* Floating Toast Notification */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="ba-toast"
              className="ba-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              role="status"
              aria-live="polite"
            >
              <Sparkles size={14} color="#B9A36A" />
              <span>{toastMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Luxury Editorial Atelier Container */}
        <div className="ba-ui">
          {/* Editorial Section Masthead */}
          <div className="ba-masthead">
            <div className="ba-masthead__copy">
              <div className="ba-masthead__kicker">
                <span>03. HAUTE COUTURE BRIDAL SUITE</span>
                <span aria-hidden="true">·</span>
                <span>RAJKOT ATELIER</span>
              </div>
              <h2 className="ba-masthead__title">
                Nita&apos;s Bridal Atelier &amp; Category Booking Studio
              </h2>
            </div>

            <div className="ba-masthead__summary">
              <div className="ba-masthead__stat">
                <span className="ba-masthead__stat-label">Active Ceremony</span>
                <strong className="ba-masthead__stat-val">{activeLook.name}</strong>
              </div>
              <span className="ba-masthead__div" aria-hidden="true" />
              <div className="ba-masthead__stat">
                <span className="ba-masthead__stat-label">Selected Rituals</span>
                <strong className="ba-masthead__stat-val">
                  {bookedCeremonies.length > 0
                    ? `${bookedCeremonies.length} Ceremonies · ${bookingBagCount} Items`
                    : `${selectedPieces.length} of ${activeLook.pieces.length} Category Rituals`}
                </strong>
              </div>
              <span className="ba-masthead__div" aria-hidden="true" />
              <div className="ba-masthead__stat">
                <span className="ba-masthead__stat-label">Package Estimate</span>
                <strong className="ba-masthead__stat-price">{formatINR(estimatedTotal)}</strong>
              </div>
            </div>
          </div>

          {/* Top Studio Navigation Bar */}
          <header className="ba-topbar">
            <div className="ba-brand">
              <span className="ba-brand__word">NITA&apos;S</span>
              <span className="ba-brand__sep" aria-hidden="true">/</span>
              <span className="ba-brand__sub">BRIDAL ATELIER</span>
            </div>

            <nav
              className="ba-tabs"
              role="tablist"
              aria-label="Bridal studio workflow steps"
            >
              {TOP_TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className="ba-tab-btn"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setActiveSideItem(tab.id);
                    }}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="ba-top-tab"
                        className="ba-tab-ind"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    )}
                    <span className="ba-tab-btn__code">{tab.code}.</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="ba-top-icons">
              <button
                type="button"
                className="ba-bag-pill"
                data-active={activeTab === 'book'}
                onClick={() => {
                  setActiveTab('book');
                  setActiveSideItem('book');
                }}
                aria-label="Open bridal booking package"
              >
                <ShoppingBag size={15} />
                <span>Bridal Bag</span>
                <span className="ba-bag-pill__count">{bookingBagCount}</span>
              </button>

              <button
                type="button"
                className="ba-icon-btn"
                data-active={isCurrentFavorite}
                onClick={() => toggleFavorite(activeLook.id, activeLook.name)}
                aria-label="Favorite current bridal look"
                title="Favorite Look"
              >
                <Heart
                  size={16}
                  fill={isCurrentFavorite ? '#B9A36A' : 'none'}
                  color={isCurrentFavorite ? '#B9A36A' : 'currentColor'}
                />
                {favorites.length > 0 && (
                  <span className="ba-badge">{favorites.length}</span>
                )}
              </button>

              <button
                type="button"
                className="ba-icon-btn"
                data-active={libraryOpen}
                onClick={() => setLibraryOpen((o) => !o)}
                aria-label="Toggle saved bridal lookbook"
                title="Saved Lookbook"
              >
                <Bookmark size={16} />
                {savedLooks.length > 0 && (
                  <span className="ba-badge">{savedLooks.length}</span>
                )}
              </button>
            </div>
          </header>

          {/* Middle 3-Column Editorial Studio Workspace */}
          <div className="ba-middle">
            {/* Left Column: Bride Dossier + 6-Step Editorial Menu + Multi-Ceremony Package Itinerary */}
            <div className="ba-left-col">
              {/* Bride Dossier Card */}
              <div className="ba-profile ba-card">
                <div
                  className="ba-avatar"
                  style={{
                    backgroundImage: `url(${activeLook.image})`,
                    backgroundPosition: activeLook.facePosition,
                  }}
                  aria-hidden="true"
                />

                <div className="ba-profile__info">
                  <div className="ba-profile__eyebrow">BRIDE DOSSIER</div>
                  <div className="ba-profile__name-row">
                    {editingName ? (
                      <input
                        type="text"
                        className="ba-profile__input"
                        value={brideName}
                        onChange={(e) => setBrideName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setEditingName(false);
                        }}
                        aria-label="Edit bride name"
                        autoFocus
                      />
                    ) : (
                      <span className="ba-profile__name">
                        {brideName || 'Bridal Guest'}
                      </span>
                    )}

                    <button
                      type="button"
                      className="ba-mini-btn"
                      onClick={() => setEditingName((e) => !e)}
                      aria-label={
                        editingName ? 'Save bride name' : 'Edit bride name'
                      }
                      title={editingName ? 'Save Name' : 'Edit Bride Name'}
                    >
                      {editingName ? <Check size={13} /> : <Pencil size={12} />}
                    </button>

                    <button
                      type="button"
                      className="ba-mini-btn"
                      onClick={handleShuffleBride}
                      style={{ transform: `rotate(${shuffleRot}deg)` }}
                      aria-label="Shuffle sample bride profile"
                      title="Switch Sample Bride"
                    >
                      <Shuffle size={12} />
                    </button>
                  </div>

                  <div className="ba-profile__meta">
                    <span>{activeBrideMeta.city}</span>
                    <span className="ba-profile__meta-sep">·</span>
                    <span>{activeBrideMeta.season}</span>
                  </div>
                </div>
              </div>

              {/* Editorial Craft Navigation */}
              <div className="ba-side-wrap">
                <div
                  className="ba-side-menu ba-card"
                  role="navigation"
                  aria-label="Bridal studio navigation"
                >
                  {[
                    {
                      id: 'looks',
                      code: '01',
                      label: 'Ceremony Looks',
                      meta: activeLook.subtitle,
                      icon: Crown,
                    },
                    {
                      id: 'categories',
                      code: '02',
                      label: 'Category Services',
                      meta: `${selectedPieces.length}/${activeLook.pieces.length} rituals`,
                      icon: Layers,
                    },
                    {
                      id: 'glam',
                      code: '03',
                      label: 'Glam & Draping',
                      meta: makeupFinish,
                      icon: Sparkles,
                    },
                    {
                      id: 'addons',
                      code: '04',
                      label: 'Pre-Bridal & Add-Ons',
                      meta: `${selectedAddons.length} selected`,
                      icon: Gift,
                    },
                    {
                      id: 'summary',
                      code: '05',
                      label: 'Bridal Dossier',
                      meta: `${glow}% radiance`,
                      icon: Compass,
                    },
                    {
                      id: 'book',
                      code: '06',
                      label: 'Confirm Booking',
                      meta: formatINR(estimatedTotal),
                      icon: CalendarCheck,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSideItem === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="ba-side-btn"
                        data-active={isActive}
                        onClick={() => handleSideNav(item.id)}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="ba-side-ind"
                            className="ba-side-ind"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 34,
                            }}
                          />
                        )}
                        <span className="ba-side-btn__left">
                          <Icon size={14} />
                          <span className="ba-side-btn__code">{item.code}.</span>
                          <span className="ba-side-btn__label">{item.label}</span>
                        </span>
                        <span className="ba-side-btn__meta">{item.meta}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Multi-Ceremony Wedding Package Itinerary Card */}
                <div className="ba-itinerary-card ba-card">
                  <div className="ba-itinerary-card__head">
                    <div>
                      <div className="ba-itinerary-card__kicker">
                        WEDDING ITINERARY
                      </div>
                      <div className="ba-itinerary-card__title">
                        {bookedCeremonies.length === 0
                          ? 'Single Ceremony Mode'
                          : `${bookedCeremonies.length} Ceremon${bookedCeremonies.length > 1 ? 'ies' : 'y'} in Package`}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="ba-itinerary-add-btn"
                      data-added={isCurrentLookInItinerary}
                      onClick={handleAddOrUpdateCeremonyInPackage}
                    >
                      {isCurrentLookInItinerary ? (
                        <>
                          <Check size={12} />
                          <span>Update</span>
                        </>
                      ) : (
                        <>
                          <Plus size={12} />
                          <span>Add Event</span>
                        </>
                      )}
                    </button>
                  </div>

                  {bookedCeremonies.length === 0 ? (
                    <p className="ba-itinerary-card__empty">
                      Planning multiple events (Haldi, Sangeet, Phera)? Customize
                      a look and tap <strong>+ Add Event</strong> to bundle
                      multiple ceremonies into one booking.
                    </p>
                  ) : (
                    <div className="ba-itinerary-list">
                      {bookedCeremonies.map((item) => {
                        const isCurrent = item.lookId === activeLook.id;
                        return (
                          <div
                            key={item.id}
                            className="ba-itinerary-item"
                            data-current={isCurrent}
                          >
                            <button
                              type="button"
                              className="ba-itinerary-item__main"
                              onClick={() => {
                                const idx = BRIDAL_ATELIER_LOOKS.findIndex(
                                  (l) => l.id === item.lookId
                                );
                                if (idx >= 0) selectLook(idx);
                              }}
                            >
                              <span className="ba-itinerary-item__name">
                                {item.lookName}
                              </span>
                              <span className="ba-itinerary-item__sub">
                                {item.selectedPieces.length} rituals ·{' '}
                                {formatINR(item.subtotal)}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="ba-itinerary-item__del"
                              onClick={() =>
                                handleRemoveCeremonyFromPackage(
                                  item.lookId,
                                  item.lookName
                                )
                              }
                              aria-label={`Remove ${item.lookName} from package`}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Surprise Edit Button */}
                <button
                  type="button"
                  className="ba-rand-btn ba-card"
                  onClick={handleSurpriseEdit}
                  disabled={isRouletting}
                >
                  <Dices
                    size={15}
                    style={{
                      transform: `rotate(${diceSpin}deg)`,
                      transition:
                        'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                  <span>{isRouletting ? 'Curating Look...' : 'Surprise Editorial Look'}</span>
                </button>
              </div>
            </div>

            {/* Center Architectural Botanical Arch Stage + Full-Body Standing Bride */}
            <div className="ba-stage-cell">
              <div className="ba-stage-arch">
                <div
                  className="ba-stage-grade"
                  style={{ filter: activeFilter.gradeFilter }}
                  aria-hidden="true"
                />
                <div
                  className="ba-stage-tint"
                  style={{ background: activeFilter.tintBg }}
                  aria-hidden="true"
                />

                {/* Editorial Top Stage Caption (Zero-Pill Clean Metadata) */}
                <div className="ba-stage-header">
                  <div className="ba-stage-caption">
                    <span>{activeLook.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeLook.occasion}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeFilter.label}</span>
                  </div>
                </div>

                <div className="ba-model-wrap" data-pose={pose}>
                  <div className="ba-model-shadow" aria-hidden="true" />
                  <div className="ba-model-inner">
                    <div className="ba-breath">
                      <div
                        className="ba-figs"
                        style={{ filter: activeFilter.gradeFilter }}
                      >
                        {layers.map((layer) => (
                          <div
                            key={layer.id}
                            className={
                              layer.isIncoming ? 'ba-fig is-in' : 'ba-fig'
                            }
                            style={
                              {
                                backgroundImage: `url(${layer.image})`,
                                '--ba-real': modelRealismFilter,
                              } as React.CSSProperties
                            }
                            onAnimationEnd={
                              layer.isIncoming
                                ? () => handleWipeEnd(layer.id)
                                : undefined
                            }
                            role="img"
                            aria-label={`${activeLook.name} bridal styling preview`}
                          />
                        ))}
                      </div>

                      {/* Signature Glowing Champagne-Brass Scan Beam */}
                      {scanKey > 0 && (
                        <div
                          key={scanKey}
                          className="ba-scan is-go"
                          aria-hidden="true"
                        />
                      )}

                      {/* Interactive Service Hotspots (visible in Full framing) */}
                      <div className="ba-hotspots">
                        {activeLook.hotspots.map((spot) => {
                          const groupInfo = SERVICE_CATEGORY_META.find(
                            (g) => g.key === spot.group
                          );
                          const matchingPiece = activeLook.pieces.find(
                            (p) => p.group === spot.group && !excludedPieceIds[p.id]
                          ) ?? activeLook.pieces.find((p) => p.group === spot.group);
                          return (
                            <button
                              key={`${activeLook.id}-${spot.group}`}
                              type="button"
                              className="ba-hotspot"
                              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                              onClick={() => handleHotspotClick(spot.group)}
                              aria-label={`Customize ${groupInfo?.label ?? spot.group}`}
                            >
                              <span className="ba-hotspot-dot" />
                              <span className="ba-hotspot-tip">
                                <strong>{groupInfo?.label}</strong>
                                {matchingPiece ? (
                                  <>
                                    {' · '}
                                    <span>{matchingPiece.name}</span>
                                  </>
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stage Bottom Floating Category Pill Bar for Instant Inspection */}
                <div className="ba-stage-quickcats">
                  {SERVICE_CATEGORY_META.map((cat) => {
                    const items = activeLook.pieces.filter((p) => p.group === cat.key);
                    const activeCount = items.filter((p) => !excludedPieceIds[p.id]).length;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        className="ba-stage-quickcat"
                        data-active={activeTab === 'categories' && activeServiceGroup === cat.key}
                        onClick={() => handleHotspotClick(cat.key)}
                      >
                        <span>{cat.label.split(' ')[0]}</span>
                        <span className="ba-stage-quickcat__count">
                          {activeCount}/{items.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Atelier Customization & Category-Wise Booking Panel */}
            <aside
              className="ba-panel ba-card"
              aria-label="Bridal customization and category booking panel"
            >
              <AnimatePresence mode="wait">
                {/* 1. CEREMONY LOOKS TAB */}
                {activeTab === 'looks' && (
                  <motion.div
                    key="panel-looks"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-panel-inner"
                  >
                    <div className="ba-panel__head">
                      <div>
                        <div className="ba-panel__eyebrow">01. CEREMONY PORTFOLIO</div>
                        <h3 className="ba-panel__title">Select Bridal Ceremony</h3>
                      </div>
                      <span className="ba-panel__note">
                        {filteredLooks.length} signature edits · {activeLook.duration}
                      </span>
                    </div>

                    {/* All 6 Ceremony Category Filter Tabs */}
                    <div className="ba-chips" role="tablist" aria-label="Filter bridal looks by ceremony">
                      {CEREMONY_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={category === cat.id}
                          className="ba-chip"
                          data-active={category === cat.id}
                          onClick={() => {
                            setCategory(cat.id);
                            if (cat.id !== 'all') {
                              const matchIdx = BRIDAL_ATELIER_LOOKS.findIndex(
                                (l) => l.category === cat.id
                              );
                              if (matchIdx >= 0 && matchIdx !== lookIndex) {
                                selectLook(matchIdx);
                              }
                            }
                          }}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* 3x2 Bridal Look Grid */}
                    <div className="ba-look-grid">
                      {filteredLooks.map((look) => {
                        const globalIdx = BRIDAL_ATELIER_LOOKS.findIndex(
                          (l) => l.id === look.id
                        );
                        const isSelected = globalIdx === lookIndex;
                        const isFav = favorites.includes(look.id);
                        const isInPkg = bookedCeremonies.some(
                          (c) => c.lookId === look.id
                        );
                        return (
                          <button
                            key={look.id}
                            type="button"
                            className="ba-look-card"
                            data-active={isSelected}
                            data-roulette={rouletteId === look.id}
                            onClick={() => selectLook(globalIdx)}
                            onDoubleClick={() =>
                              toggleFavorite(look.id, look.name)
                            }
                            title={`${look.name} (${formatINR(look.basePrice)}) — double-click to favorite`}
                          >
                            <div
                              className="ba-look-card__img"
                              style={{ backgroundImage: `url(${look.image})` }}
                            />
                            {isInPkg && (
                              <span
                                className="ba-look-card__pkg"
                                title="Added to Wedding Itinerary"
                              >
                                <Check size={10} />
                              </span>
                            )}
                            {isFav && (
                              <span
                                className="ba-look-card__fav"
                                aria-label="Favorited"
                              >
                                <Heart size={10} fill="#B9A36A" />
                              </span>
                            )}
                            <div className="ba-look-card__footer">
                              <span className="ba-look-card__tag">
                                {look.name}
                              </span>
                              <span className="ba-look-card__price">
                                {formatINR(look.basePrice)}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Look Overview & Quick Category Summary */}
                    <div className="ba-look-summary-card">
                      <div className="ba-look-summary-card__top">
                        <div>
                          <div className="ba-look-summary-card__occ">
                            {activeLook.occasion}
                          </div>
                          <div className="ba-look-summary-card__name">
                            {activeLook.name}
                          </div>
                        </div>
                        <div className="ba-look-summary-card__price-col">
                          <span className="ba-look-summary-card__price">
                            {formatINR(currentLookRitualsTotal)}
                          </span>
                          <span className="ba-look-summary-card__sub">
                            {selectedPieces.length} of {activeLook.pieces.length} rituals
                          </span>
                        </div>
                      </div>

                      <div className="ba-look-cat-breakdown">
                        {SERVICE_CATEGORY_META.map((cat) => {
                          const catItems = activeLook.pieces.filter(
                            (p) => p.group === cat.key
                          );
                          const included = catItems.filter(
                            (p) => !excludedPieceIds[p.id]
                          );
                          const catSum = included.reduce((s, i) => s + i.price, 0);
                          return (
                            <button
                              key={cat.key}
                              type="button"
                              className="ba-look-cat-row"
                              onClick={() => {
                                setActiveTab('categories');
                                setActiveSideItem('categories');
                                setActiveServiceGroup(cat.key);
                                setOpenGroups((prev) => ({
                                  ...prev,
                                  [cat.key]: true,
                                }));
                              }}
                            >
                              <span className="ba-look-cat-row__left">
                                <span className="ba-look-cat-row__code">
                                  {cat.code}.
                                </span>
                                <span className="ba-look-cat-row__name">
                                  {cat.label}
                                </span>
                              </span>
                              <span className="ba-look-cat-row__right">
                                <span>
                                  {included.length}/{catItems.length}
                                </span>
                                <span aria-hidden="true">·</span>
                                <strong>{formatINR(catSum)}</strong>
                                <ChevronRight size={13} />
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="ba-panel-cta-row">
                        <button
                          type="button"
                          className="ba-secondary-cta"
                          onClick={() => {
                            setActiveTab('categories');
                            setActiveSideItem('categories');
                            setActiveServiceGroup('all');
                          }}
                        >
                          <Layers size={14} />
                          <span>Customize by Category</span>
                        </button>
                        <button
                          type="button"
                          className="ba-primary-cta"
                          onClick={handleAddOrUpdateCeremonyInPackage}
                        >
                          {isCurrentLookInItinerary ? (
                            <>
                              <Check size={14} />
                              <span>Update in Package</span>
                            </>
                          ) : (
                            <>
                              <Plus size={14} />
                              <span>Add Ceremony</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* 2. CATEGORY-WISE SERVICE SELECTOR TAB */}
                {activeTab === 'categories' && (
                  <motion.div
                    key="panel-categories"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-panel-inner"
                  >
                    <div className="ba-panel__head">
                      <div>
                        <div className="ba-panel__eyebrow">
                          02. BESPOKE SERVICE ARCHITECTURE
                        </div>
                        <h3 className="ba-panel__title">
                          Select by Bridal Category
                        </h3>
                      </div>
                      <span className="ba-panel__note">
                        {selectedPieces.length}/{activeLook.pieces.length} selected
                      </span>
                    </div>

                    {/* Category Filter Segmented Control + Quick Presets */}
                    <div className="ba-cat-toolbar">
                      <div className="ba-chips" style={{ marginBottom: 0 }}>
                        <button
                          type="button"
                          className="ba-chip"
                          data-active={activeServiceGroup === 'all'}
                          onClick={() => setActiveServiceGroup('all')}
                        >
                          All Categories
                        </button>
                        {SERVICE_CATEGORY_META.map((cat) => (
                          <button
                            key={cat.key}
                            type="button"
                            className="ba-chip"
                            data-active={activeServiceGroup === cat.key}
                            onClick={() => {
                              setActiveServiceGroup(cat.key);
                              setOpenGroups((prev) => ({
                                ...prev,
                                [cat.key]: true,
                              }));
                            }}
                          >
                            {cat.label.split(' ')[0]}
                          </button>
                        ))}
                      </div>

                      <div className="ba-preset-bar">
                        <button
                          type="button"
                          className="ba-preset-link"
                          onClick={handleSelectAllCategoriesForLook}
                        >
                          Select Complete Couture Suite
                        </button>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          className="ba-preset-link"
                          onClick={handleSelectEssentialForLook}
                        >
                          Essential Rituals Only
                        </button>
                      </div>
                    </div>

                    {/* 4-Category Service Accordion with Per-Category Controls */}
                    <div className="ba-accordion">
                      {visibleServiceGroups.map((group) => {
                        const items = activeLook.pieces.filter(
                          (p) => p.group === group.key
                        );
                        if (items.length === 0) return null;
                        const isOpen =
                          activeServiceGroup !== 'all' || openGroups[group.key];
                        const includedItems = items.filter(
                          (p) => !excludedPieceIds[p.id]
                        );
                        const groupSubtotal = includedItems.reduce(
                          (sum, p) => sum + p.price,
                          0
                        );

                        return (
                          <div key={group.key} className="ba-acc-row">
                            <div className="ba-acc-header">
                              <button
                                type="button"
                                className="ba-acc-trigger"
                                aria-expanded={isOpen}
                                onClick={() =>
                                  setOpenGroups((prev) => ({
                                    ...prev,
                                    [group.key]: !prev[group.key],
                                  }))
                                }
                              >
                                <span className="ba-acc-trigger__left">
                                  <span className="ba-acc-code">
                                    {group.code}.
                                  </span>
                                  <span>{group.label}</span>
                                  <span className="ba-acc-count">
                                    {includedItems.length}/{items.length}
                                  </span>
                                </span>
                                <span className="ba-acc-trigger__right">
                                  <span className="ba-acc-subtotal">
                                    {formatINR(groupSubtotal)}
                                  </span>
                                  {isOpen ? (
                                    <ChevronUp size={14} />
                                  ) : (
                                    <ChevronDown size={14} />
                                  )}
                                </span>
                              </button>
                            </div>

                            {isOpen && (
                              <div className="ba-acc-body">
                                <div className="ba-acc-subbar">
                                  <span>{group.subtitle}</span>
                                  <div className="ba-acc-subbar__actions">
                                    <button
                                      type="button"
                                      className="ba-text-action"
                                      onClick={() =>
                                        handleSelectAllInCategory(group.key)
                                      }
                                    >
                                      All
                                    </button>
                                    <span aria-hidden="true">/</span>
                                    <button
                                      type="button"
                                      className="ba-text-action"
                                      onClick={() =>
                                        handleSelectEssentialOnlyInCategory(
                                          group.key
                                        )
                                      }
                                    >
                                      Essential
                                    </button>
                                  </div>
                                </div>

                                {items.map((piece) => {
                                  const isIncluded =
                                    !excludedPieceIds[piece.id];
                                  return (
                                    <div
                                      key={piece.id}
                                      className="ba-piece-line"
                                      data-included={isIncluded}
                                      onClick={() => togglePiece(piece.id)}
                                      role="button"
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          togglePiece(piece.id);
                                        }
                                      }}
                                    >
                                      <div className="ba-piece-copy">
                                        <div className="ba-piece-name">
                                          <span>{piece.name}</span>
                                          {piece.essential && (
                                            <span className="ba-piece-essential">
                                              · Core Ritual
                                            </span>
                                          )}
                                        </div>
                                        <div className="ba-piece-detail">
                                          {piece.detail}
                                        </div>
                                      </div>
                                      <span className="ba-piece-price">
                                        {formatINR(piece.price)}
                                      </span>
                                      <button
                                        type="button"
                                        className="ba-add-btn"
                                        data-added={isIncluded}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          togglePiece(piece.id);
                                        }}
                                        aria-label={
                                          isIncluded
                                            ? `Remove ${piece.name} from booking`
                                            : `Add ${piece.name} to booking`
                                        }
                                      >
                                        {isIncluded ? (
                                          <Check size={13} />
                                        ) : (
                                          <Plus size={13} />
                                        )}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="ba-panel-cta-row" style={{ marginTop: 12 }}>
                      <button
                        type="button"
                        className="ba-secondary-cta"
                        onClick={() => {
                          setActiveTab('glam');
                          setActiveSideItem('glam');
                        }}
                      >
                        <Sparkles size={14} />
                        <span>Tune Finish &amp; Drape</span>
                      </button>
                      <button
                        type="button"
                        className="ba-primary-cta"
                        onClick={() => {
                          setActiveTab('book');
                          setActiveSideItem('book');
                        }}
                      >
                        <CalendarCheck size={14} />
                        <span>Book {formatINR(estimatedTotal)}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* 3. GLAM & DRAPING TAB */}
                {activeTab === 'glam' && (
                  <motion.div
                    key="panel-glam"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-tune-block"
                  >
                    <div className="ba-panel__head" style={{ marginBottom: 4 }}>
                      <div>
                        <div className="ba-panel__eyebrow">03. ATELIER FINISH</div>
                        <h3 className="ba-panel__title">Glam &amp; Draping</h3>
                      </div>
                      <span className="ba-panel__note">
                        {activeLook.subtitle}
                      </span>
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Makeup Finish</span>
                        <span>{makeupFinish}</span>
                      </div>
                      <div className="ba-opt-row">
                        {MAKEUP_FINISH_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className="ba-opt-btn"
                            data-active={makeupFinish === opt}
                            onClick={() => {
                              setMakeupFinish(opt);
                              triggerRescan();
                              showToast(`Makeup finish: ${opt}`);
                            }}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Lip &amp; Cheek Palette</span>
                        <span>{activeLipTone.label}</span>
                      </div>
                      <div className="ba-swatch-row">
                        {LIP_TONE_SWATCHES.map((swatch) => (
                          <button
                            key={swatch.id}
                            type="button"
                            className="ba-swatch"
                            data-active={lipToneId === swatch.id}
                            style={{ backgroundColor: swatch.hex }}
                            onClick={() => {
                              setLipToneId(swatch.id);
                              triggerRescan();
                              showToast(`Lip shade: ${swatch.label}`);
                            }}
                            aria-label={swatch.label}
                            title={swatch.label}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Hair &amp; Floral Architecture</span>
                        <span>{hairStyle}</span>
                      </div>
                      <div className="ba-opt-row">
                        {HAIR_STYLE_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className="ba-opt-btn"
                            data-active={hairStyle === opt}
                            onClick={() => {
                              setHairStyle(opt);
                              triggerRescan();
                              showToast(`Hairstyle: ${opt}`);
                            }}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Dupatta &amp; Veil Draping</span>
                        <span>{drapingStyle}</span>
                      </div>
                      <div className="ba-opt-row">
                        {DRAPING_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className="ba-opt-btn"
                            data-active={drapingStyle === opt}
                            onClick={() => {
                              setDrapingStyle(opt);
                              triggerRescan();
                              showToast(`Draping: ${opt}`);
                            }}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Eye Sculpt Intensity</span>
                        <span>{eyeDrama}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        value={eyeDrama}
                        onChange={(e) => setEyeDrama(Number(e.target.value))}
                        onMouseUp={triggerRescan}
                        onTouchEnd={triggerRescan}
                        className="ba-slider"
                        style={{
                          background: `linear-gradient(90deg, #737B4C ${eyeDrama}%, var(--ba-track) ${eyeDrama}%)`,
                        }}
                        aria-label="Eye drama intensity"
                      />
                    </div>

                    <div>
                      <div className="ba-field-label">
                        <span>Blush &amp; Highlight Luminosity</span>
                        <span>{blushTint}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        value={blushTint}
                        onChange={(e) => setBlushTint(Number(e.target.value))}
                        onMouseUp={triggerRescan}
                        onTouchEnd={triggerRescan}
                        className="ba-slider"
                        style={{
                          background: `linear-gradient(90deg, #737B4C ${blushTint}%, var(--ba-track) ${blushTint}%)`,
                        }}
                        aria-label="Blush and highlight tint"
                      />
                    </div>

                    <div className="ba-panel-cta-row">
                      <button
                        type="button"
                        className="ba-secondary-cta"
                        onClick={() => {
                          setActiveTab('addons');
                          setActiveSideItem('addons');
                        }}
                      >
                        <Gift size={14} />
                        <span>Pre-Bridal Add-Ons</span>
                      </button>
                      <button
                        type="button"
                        className="ba-primary-cta"
                        onClick={() => {
                          setActiveTab('book');
                          setActiveSideItem('book');
                        }}
                      >
                        <CalendarCheck size={14} />
                        <span>Proceed to Book</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* 4. ADD-ONS & FAMILY TAB */}
                {activeTab === 'addons' && (
                  <motion.div
                    key="panel-addons"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-tune-block"
                  >
                    <div className="ba-panel__head" style={{ marginBottom: 4 }}>
                      <div>
                        <div className="ba-panel__eyebrow">04. PRE-BRIDAL &amp; GUESTS</div>
                        <h3 className="ba-panel__title">Bridal Add-Ons &amp; Family</h3>
                      </div>
                      <span className="ba-panel__note">
                        {selectedAddons.length} add-ons · {formatINR(addonsTotal + familyTotal)}
                      </span>
                    </div>

                    <div className="ba-addons-list">
                      {BRIDAL_ADDONS.map((addon) => {
                        const isAdded = selectedAddonIds.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            className="ba-addon-card"
                            data-active={isAdded}
                            onClick={() => toggleAddon(addon.id)}
                          >
                            <div className="ba-piece-copy">
                              <div className="ba-piece-name">{addon.name}</div>
                              <div className="ba-piece-detail">{addon.note}</div>
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                              }}
                            >
                              <span className="ba-piece-price">
                                {formatINR(addon.price)}
                              </span>
                              <span
                                className="ba-add-btn"
                                data-added={isAdded}
                                aria-hidden="true"
                              >
                                {isAdded ? (
                                  <Check size={13} />
                                ) : (
                                  <Plus size={13} />
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="ba-stepper">
                      <div>
                        <div className="ba-piece-name">
                          Family &amp; Bridesmaid Glam Suite
                        </div>
                        <div className="ba-piece-detail">
                          {formatINR(FAMILY_MAKEUP_RATE)} per guest (HD makeup,
                          hairstyling &amp; saree drape)
                        </div>
                      </div>
                      <div className="ba-stepper__btns">
                        <button
                          type="button"
                          className="ba-stepper__btn"
                          onClick={() =>
                            setFamilyMakeupCount((c) => Math.max(0, c - 1))
                          }
                          aria-label="Decrease family makeup count"
                        >
                          <Minus size={14} />
                        </button>
                        <span
                          style={{
                            minWidth: 22,
                            textAlign: 'center',
                            fontWeight: 700,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {familyMakeupCount}
                        </span>
                        <button
                          type="button"
                          className="ba-stepper__btn"
                          onClick={() =>
                            setFamilyMakeupCount((c) => Math.min(15, c + 1))
                          }
                          aria-label="Increase family makeup count"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="ba-book-whatsapp"
                      onClick={() => {
                        setActiveTab('book');
                        setActiveSideItem('book');
                      }}
                    >
                      <CalendarCheck size={16} />
                      <span>
                        Review &amp; Book Package · {formatINR(estimatedTotal)}
                      </span>
                    </button>
                  </motion.div>
                )}

                {/* 5. SUMMARY DOSSIER TAB (5-Axis Radar + Auto-Typed Bridal Brief) */}
                {activeTab === 'summary' && (
                  <motion.div
                    key="panel-summary"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-tune-block"
                  >
                    <div className="ba-panel__head" style={{ marginBottom: 4 }}>
                      <div>
                        <div className="ba-panel__eyebrow">05. CURATED SPECIFICATION</div>
                        <h3 className="ba-panel__title">Editorial Bridal Dossier</h3>
                      </div>
                      <span className="ba-panel__note">
                        {activeLook.occasion}
                      </span>
                    </div>

                    {/* 5-Axis Bridal Profile Radar Chart */}
                    <div className="ba-radar-box">
                      <svg
                        viewBox="0 0 220 192"
                        width="220"
                        height="192"
                        role="img"
                        aria-label="Bridal look profile radar chart"
                      >
                        {[0.35, 0.68, 1].map((scale) => {
                          const pts = radarMetrics
                            .map((_, i) => {
                              const a =
                                -Math.PI / 2 +
                                (i * 2 * Math.PI) / radarMetrics.length;
                              const r = 64 * scale;
                              return `${(110 + Math.cos(a) * r).toFixed(1)},${(96 + Math.sin(a) * r).toFixed(1)}`;
                            })
                            .join(' ');
                          return (
                            <polygon
                              key={scale}
                              points={pts}
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity="0.18"
                              strokeWidth="1"
                            />
                          );
                        })}

                        {radarMetrics.map((m, i) => {
                          const a =
                            -Math.PI / 2 +
                            (i * 2 * Math.PI) / radarMetrics.length;
                          const x2 = 110 + Math.cos(a) * 64;
                          const y2 = 96 + Math.sin(a) * 64;
                          const lx = 110 + Math.cos(a) * 82;
                          const ly = 96 + Math.sin(a) * 78;
                          return (
                            <g key={m.label}>
                              <line
                                x1="110"
                                y1="96"
                                x2={x2}
                                y2={y2}
                                stroke="currentColor"
                                strokeOpacity="0.18"
                                strokeWidth="1"
                              />
                              <text
                                x={lx}
                                y={ly}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="currentColor"
                                fontSize="9.5"
                                fontWeight="600"
                              >
                                {m.label}
                              </text>
                            </g>
                          );
                        })}

                        <polygon
                          points={radarPolygon}
                          fill="rgba(115, 123, 76, 0.28)"
                          stroke="#737B4C"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>

                    {/* Auto-typed Editorial Bridal Brief */}
                    <div className="ba-story-box">
                      <span>{storyTyped}</span>
                      <span className="ba-caret" aria-hidden="true" />
                    </div>

                    <div className="ba-panel-cta-row">
                      <button
                        type="button"
                        className="ba-secondary-cta"
                        onClick={() => setStorySeed((s) => s + 1)}
                      >
                        <span>Rewrite Dossier</span>
                      </button>
                      <button
                        type="button"
                        className="ba-primary-cta"
                        onClick={() => {
                          setActiveTab('book');
                          setActiveSideItem('book');
                        }}
                      >
                        <CalendarCheck size={15} />
                        <span>Proceed to Booking</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* 6. DIRECT WEDDING PACKAGE BOOKING TAB */}
                {activeTab === 'book' && (
                  <motion.div
                    key="panel-book"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="ba-book-form"
                  >
                    <div className="ba-panel__head" style={{ marginBottom: 4 }}>
                      <div>
                        <div className="ba-panel__eyebrow">06. RESERVATION DESK</div>
                        <h3 className="ba-panel__title">Confirm Bridal Booking</h3>
                      </div>
                      <span className="ba-panel__note">
                        {bookedCeremonies.length > 0
                          ? `${bookedCeremonies.length} Ceremon${bookedCeremonies.length > 1 ? 'ies' : 'y'}`
                          : activeLook.duration}
                      </span>
                    </div>

                    <div className="ba-book-row-2">
                      <div>
                        <div className="ba-field-label">
                          <span>Bride Full Name</span>
                        </div>
                        <input
                          type="text"
                          className="ba-input"
                          value={brideName}
                          onChange={(e) => setBrideName(e.target.value)}
                          placeholder="Bride's full name"
                        />
                      </div>

                      <div>
                        <div className="ba-field-label">
                          <span>WhatsApp / Phone</span>
                        </div>
                        <input
                          type="tel"
                          className="ba-input"
                          value={bridePhone}
                          onChange={(e) => setBridePhone(e.target.value)}
                          placeholder="+91 98765 43210"
                        />
                      </div>
                    </div>

                    <div className="ba-book-row-2">
                      <div>
                        <div className="ba-field-label">
                          <span>Wedding / Event Date</span>
                        </div>
                        <input
                          type="date"
                          className="ba-input"
                          value={weddingDate}
                          onChange={(e) => setWeddingDate(e.target.value)}
                        />
                      </div>

                      <div>
                        <div className="ba-field-label">
                          <span>Service Location</span>
                        </div>
                        <div className="ba-opt-row" style={{ gap: 5 }}>
                          <button
                            type="button"
                            className="ba-opt-btn"
                            style={{
                              flex: 1,
                              padding: '8px 6px',
                              fontSize: 11.5,
                            }}
                            data-active={venueMode === 'salon'}
                            onClick={() => setVenueMode('salon')}
                          >
                            Salon Suite
                          </button>
                          <button
                            type="button"
                            className="ba-opt-btn"
                            style={{
                              flex: 1,
                              padding: '8px 6px',
                              fontSize: 11.5,
                            }}
                            data-active={venueMode === 'venue'}
                            onClick={() => setVenueMode('venue')}
                          >
                            Venue Visit
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="ba-book-row-2">
                      <div>
                        <div className="ba-field-label">
                          <span>Muhurat / Time Slot</span>
                        </div>
                        <select
                          className="ba-input"
                          value={timeSlot}
                          onChange={(e) => setTimeSlot(e.target.value)}
                          aria-label="Preferred bridal session time slot"
                        >
                          {BRIDAL_TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="ba-field-label">
                          <span>Outfit &amp; Jewelry Notes</span>
                        </div>
                        <input
                          type="text"
                          className="ba-input"
                          value={phoneNote}
                          onChange={(e) => setPhoneNote(e.target.value)}
                          placeholder="e.g., Red Panetar, Kundan set"
                        />
                      </div>
                    </div>

                    {/* Category-Wise Itemized Wedding Package Receipt */}
                    <div className="ba-book-summary">
                      <div className="ba-book-summary__head">
                        <span>ITEMIZED BRIDAL PACKAGE</span>
                        <button
                          type="button"
                          className="ba-copy-btn"
                          onClick={handleCopyBookingDossier}
                        >
                          <Copy size={11} />
                          <span>{copiedSummary ? 'Copied' : 'Copy Brief'}</span>
                        </button>
                      </div>

                      {bookedCeremonies.length > 0 ? (
                        bookedCeremonies.map((c) => (
                          <div key={c.id} className="ba-book-summary__row">
                            <span>
                              {c.lookName} ({c.selectedPieces.length} rituals)
                            </span>
                            <strong>{formatINR(c.subtotal)}</strong>
                          </div>
                        ))
                      ) : (
                        <>
                          <div className="ba-book-summary__row">
                            <span>
                              <strong>{activeLook.name}</strong> ({activeLook.occasion})
                            </span>
                            <strong>{formatINR(currentLookRitualsTotal)}</strong>
                          </div>
                          {SERVICE_CATEGORY_META.map((cat) => {
                            const items = selectedPieces.filter(
                              (p) => p.group === cat.key
                            );
                            if (items.length === 0) return null;
                            const catSum = items.reduce((s, i) => s + i.price, 0);
                            return (
                              <div
                                key={cat.key}
                                className="ba-book-summary__subrow"
                              >
                                <span>
                                  {cat.code}. {cat.label} ({items.length})
                                </span>
                                <span>{formatINR(catSum)}</span>
                              </div>
                            );
                          })}
                        </>
                      )}

                      <div className="ba-book-summary__row">
                        <span>
                          Finish: {makeupFinish} · {hairStyle}
                        </span>
                        <span>Included</span>
                      </div>

                      {selectedAddons.length > 0 && (
                        <div className="ba-book-summary__row">
                          <span>
                            Pre-Bridal &amp; Add-Ons ({selectedAddons.length})
                          </span>
                          <strong>{formatINR(addonsTotal)}</strong>
                        </div>
                      )}

                      {familyMakeupCount > 0 && (
                        <div className="ba-book-summary__row">
                          <span>
                            Family / Bridesmaid Glam ({familyMakeupCount})
                          </span>
                          <strong>{formatINR(familyTotal)}</strong>
                        </div>
                      )}

                      <div className="ba-book-summary__total">
                        <span>Estimated Package Total</span>
                        <span className="ba-book-summary__amount">
                          {formatINR(estimatedTotal)}
                        </span>
                      </div>
                    </div>

                    {bookingConfirmedCode && (
                      <div className="ba-confirm-banner" role="status">
                        <div>
                          <strong>Dossier {bookingConfirmedCode} Ready</strong>
                          <span>
                            {' · '}Your category-wise bridal package is locked
                            for consultation.
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="ba-book-actions">
                      <button
                        type="button"
                        className="ba-secondary-cta"
                        onClick={handleConfirmInAppBooking}
                      >
                        <Check size={14} />
                        <span>
                          {bookingConfirmedCode
                            ? `Ref: ${bookingConfirmedCode}`
                            : 'Lock Estimate'}
                        </span>
                      </button>

                      <a
                        href={whatsappBookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ba-book-whatsapp"
                        onClick={handleConfirmInAppBooking}
                      >
                        <MessageCircle size={16} />
                        <span>Book via WhatsApp</span>
                      </a>
                    </div>

                    <p className="ba-book-footnote">
                      Dispatches your complete category-wise bridal itinerary
                      directly to Nita&apos;s Salon Bridal Desk, Rajkot.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </aside>
          </div>

          {/* Bottom Studio Control Deck */}
          <div className="ba-bottom-stack">
            {/* Floating Saved Lookbook Drawer */}
            <AnimatePresence>
              {libraryOpen && (
                <motion.div
                  key="ba-library-drawer"
                  className="ba-library-drawer ba-card"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span className="ba-panel__title">
                      SAVED LOOKBOOK ({savedLooks.length})
                    </span>
                    <button
                      type="button"
                      className="ba-mini-btn"
                      onClick={() => setLibraryOpen(false)}
                      aria-label="Close saved lookbook"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {savedLooks.length === 0 ? (
                    <p
                      style={{
                        margin: '10px 0 2px',
                        fontSize: 12,
                        color: 'var(--ba-ink-2)',
                      }}
                    >
                      Tap &ldquo;Save &amp; Book Package&rdquo; to bookmark your
                      bridal edits here for side-by-side comparison.
                    </p>
                  ) : (
                    <div className="ba-library-row">
                      {savedLooks.map((snap) => (
                        <button
                          key={snap.id}
                          type="button"
                          className="ba-saved-card"
                          onClick={() => handleLoadSaved(snap)}
                          title={`${snap.lookName} · ${snap.filterLabel} (${snap.glow}% radiance)`}
                        >
                          <div
                            className="ba-saved-card__img"
                            style={{ backgroundImage: `url(${snap.image})` }}
                          />
                          <span
                            className="ba-look-card__tag"
                            style={{ fontSize: 9, padding: '3px 4px' }}
                          >
                            {snap.lookName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Unified Editorial Bottom Dock: History & Framing | Radiance | Ceremony Lighting | Primary Save & Book */}
            <div className="ba-bottom-row">
              {/* Studio Framing & History Controls + Radiance Slider */}
              <div className="ba-glow-panel ba-card">
                <div className="ba-ctrl-inline">
                  <button
                    type="button"
                    className="ba-ctrl-btn"
                    onClick={handleUndo}
                    disabled={!canUndo}
                    title="Undo"
                  >
                    <Undo2 size={13} />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    className="ba-ctrl-btn"
                    onClick={handleRedo}
                    disabled={!canRedo}
                    title="Redo"
                  >
                    <Redo2 size={13} />
                    <span>Redo</span>
                  </button>
                  <button
                    type="button"
                    className="ba-ctrl-btn ba-ctrl-btn--pose"
                    onClick={handleCyclePose}
                  >
                    <Focus size={13} />
                    <span>{POSE_LABELS[pose]}</span>
                  </button>
                  <button
                    type="button"
                    className="ba-ctrl-btn"
                    onClick={handleReset}
                    title="Reset Studio"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="ba-glow-slider-row">
                  <div className="ba-field-label" style={{ marginBottom: 4 }}>
                    <span>BRIDAL RADIANCE</span>
                    <span
                      style={{
                        color: 'var(--ba-brass-text)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {glow}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={glow}
                    onChange={(e) => setGlow(Number(e.target.value))}
                    onMouseUp={() =>
                      pushHistory({ lookIndex, filterIndex, glow })
                    }
                    onTouchEnd={() =>
                      pushHistory({ lookIndex, filterIndex, glow })
                    }
                    className="ba-slider"
                    style={{
                      background: `linear-gradient(90deg, #737B4C ${glow}%, var(--ba-track) ${glow}%)`,
                    }}
                    aria-label="Bridal radiance and skin clarity level"
                  />
                </div>
              </div>

              {/* Wedding Lighting Filter Strip with Face-Crop Previews */}
              <div className="ba-filter-panel ba-card">
                <div className="ba-filter-select-wrap">
                  <span className="ba-filter-kicker">CEREMONY LIGHTING</span>
                  <button
                    type="button"
                    className="ba-filter-trigger"
                    aria-expanded={filterMenuOpen}
                    onClick={() => setFilterMenuOpen((o) => !o)}
                  >
                    <span>{activeFilter.label}</span>
                    {filterMenuOpen ? (
                      <ChevronDown size={14} />
                    ) : (
                      <ChevronUp size={14} />
                    )}
                  </button>

                  {filterMenuOpen && (
                    <div className="ba-filter-menu ba-card" role="menu">
                      {LIGHTING_FILTERS.map((filt, idx) => (
                        <button
                          key={filt.id}
                          type="button"
                          role="menuitem"
                          className="ba-filter-menu-item"
                          data-active={idx === filterIndex}
                          onClick={() => handleSelectFilter(idx)}
                        >
                          {filt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="ba-thumbs">
                  {LIGHTING_FILTERS.map((filt, idx) => (
                    <button
                      key={filt.id}
                      type="button"
                      className="ba-thumb"
                      data-active={idx === filterIndex}
                      onClick={() => handleSelectFilter(idx)}
                      title={filt.label}
                      aria-label={`Apply ${filt.label} wedding lighting`}
                    >
                      <span
                        className="ba-thumb__face"
                        style={{
                          backgroundImage: `url(${activeLook.image})`,
                          backgroundPosition: activeLook.facePosition,
                          filter: filt.gradeFilter,
                        }}
                      />
                      <span
                        className="ba-thumb__tint"
                        style={{ background: filt.tintBg }}
                      />
                    </button>
                  ))}

                  <button
                    type="button"
                    className="ba-mini-btn"
                    onClick={() =>
                      handleSelectFilter(
                        (filterIndex + 1) % LIGHTING_FILTERS.length
                      )
                    }
                    aria-label="Next lighting mood"
                    title="Next Lighting Mood"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Primary Save & Book CTA */}
              <div className="ba-save-panel ba-card">
                <button
                  type="button"
                  className="ba-save-btn"
                  data-shine={saveShine}
                  onClick={handleSaveAndBook}
                >
                  <Sparkles size={15} />
                  <div className="ba-save-btn__copy">
                    <span>SAVE &amp; BOOK PACKAGE</span>
                    <small>{formatINR(estimatedTotal)} · Instant Dispatch</small>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
