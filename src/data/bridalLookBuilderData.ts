import { BUSINESS_INFO } from './barbershopData';
import { formatINR } from './bridalAtelierData';

export type BridalSlotKey = 'makeup' | 'hair' | 'draping' | 'nails';

export type BridalCeremonyId = 'royal' | 'reception' | 'sangeet' | 'haldi';

export type BridalCatalogTab = 'all' | BridalSlotKey | 'ceremonies';

export interface BridalLookItem {
  key: string;
  slot: BridalSlotKey;
  ceremony: BridalCeremonyId;
  ceremonyLabel: string;
  name: string;
  detail: string;
  price: number;
  thumb: string;
  thumbPosition: string;
  stageImage: string;
  /** Subtle tonal grade applied to the standing bride when this piece is active */
  grade: {
    brightness: number;
    contrast: number;
    saturate: number;
    warmth: number; // subtle sepia/golden shift 0..0.12
  };
  tags: string[];
}

export interface BridalLookSelection {
  makeup: string;
  hair: string;
  draping: string;
  nails: string;
}

export interface BridalCeremonyTile {
  id: BridalCeremonyId;
  name: string;
  label: string;
  styleVariant: 'tracked' | 'italic' | 'serif' | 'stacked';
  preset: BridalLookSelection;
}

export interface CuratedStylistLook {
  name: string;
  subtitle: string;
  selection: BridalLookSelection;
}

export const AR_BRIDAL_SUITE_BACKDROP =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261113_132845_2fe30a71-4937-4877-b8df-92bba80bbabe.png&w=1800&q=88';

export const SLOT_ORDER: BridalSlotKey[] = ['makeup', 'hair', 'draping', 'nails'];

export const SLOT_META: Record<
  BridalSlotKey,
  {
    label: string;
    shortLabel: string;
    sweepRange: [number, number];
  }
> = {
  makeup: {
    label: 'Bridal Makeup',
    shortLabel: 'Makeup',
    sweepRange: [0.04, 0.34],
  },
  hair: {
    label: 'Hairstyle',
    shortLabel: 'Hairstyle',
    sweepRange: [0.01, 0.38],
  },
  draping: {
    label: 'Draping & Veil',
    shortLabel: 'Draping',
    sweepRange: [0.24, 0.94],
  },
  nails: {
    label: 'Nails & Prep',
    shortLabel: 'Nails',
    sweepRange: [0.36, 0.86],
  },
};

export const CEREMONY_TILES: BridalCeremonyTile[] = [
  {
    id: 'royal',
    name: 'Royal Phera',
    label: 'ROYAL',
    styleVariant: 'tracked',
    preset: { makeup: 'm1', hair: 'h1', draping: 'd1', nails: 'n1' },
  },
  {
    id: 'reception',
    name: 'Grand Reception',
    label: 'Reception',
    styleVariant: 'italic',
    preset: { makeup: 'm2', hair: 'h2', draping: 'd2', nails: 'n2' },
  },
  {
    id: 'sangeet',
    name: 'Sangeet Night',
    label: 'SANGEET',
    styleVariant: 'serif',
    preset: { makeup: 'm3', hair: 'h3', draping: 'd3', nails: 'n3' },
  },
  {
    id: 'haldi',
    name: 'Haldi & Mehndi',
    label: 'HALDI\nATELIER',
    styleVariant: 'stacked',
    preset: { makeup: 'm4', hair: 'h4', draping: 'd4', nails: 'n4' },
  },
];

export const BRIDAL_CATALOG_ITEMS: BridalLookItem[] = [
  // ── MAKEUP ────────────────────────────────────────────────────────────────
  {
    key: 'm1',
    slot: 'makeup',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'HD Airbrush Bridal Base',
    detail: '16-hr sweatproof kundan gold shimmer & crimson satin lip',
    price: 14500,
    thumb: '/assets/bridals/royal-maroon-bridal.webp',
    thumbPosition: '50% 8%',
    stageImage: '/assets/bridals/royal-maroon-bridal.webp',
    grade: { brightness: 1.0, contrast: 1.02, saturate: 1.03, warmth: 0.02 },
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'm2',
    slot: 'makeup',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Velvet Reception HD Glam',
    detail: 'Smoky bronze eye sculpt & velvet rosewood finish',
    price: 12500,
    thumb: '/assets/gallery/emerald-velvet-reception.webp',
    thumbPosition: '50% 18%',
    stageImage: '/assets/bridals/reception-couture-blowout.webp',
    grade: { brightness: 0.99, contrast: 1.06, saturate: 1.04, warmth: 0.0 },
    tags: ['editorial', 'glam'],
  },
  {
    key: 'm3',
    slot: 'makeup',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Caramel Bronze Sangeet Glam',
    detail: 'Sunlit champagne highlighter & diffused kajal wing',
    price: 9800,
    thumb: '/assets/bridals/sangeet-caramel-glam.webp',
    thumbPosition: '50% 9%',
    stageImage: '/assets/bridals/sangeet-caramel-glam.webp',
    grade: { brightness: 1.02, contrast: 1.04, saturate: 1.08, warmth: 0.05 },
    tags: ['glam', 'warm'],
  },
  {
    key: 'm4',
    slot: 'makeup',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Glass-Skin Dewy Botanical',
    detail: 'Sunlit sheer blush & waterproof floral radiance',
    price: 7500,
    thumb: '/assets/gallery/hydra-glow-glass-skin.webp',
    thumbPosition: '50% 24%',
    stageImage: '/assets/bridals/haldi-dewy-glow.webp',
    grade: { brightness: 1.04, contrast: 0.99, saturate: 1.05, warmth: 0.03 },
    tags: ['soft', 'luminous'],
  },

  // ── HAIRSTYLE ─────────────────────────────────────────────────────────────
  {
    key: 'h1',
    slot: 'hair',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Mogra Gajra Bridal Bun',
    detail: 'Fresh jasmine floral wrap with maang tikka lock',
    price: 3800,
    thumb: '/assets/gallery/mogra-gajra-bridal-bun.webp',
    thumbPosition: '50% 22%',
    stageImage: '/assets/bridals/royal-maroon-bridal.webp',
    grade: { brightness: 1.0, contrast: 1.01, saturate: 1.02, warmth: 0.01 },
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'h2',
    slot: 'hair',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Hollywood Sculpted Waves',
    detail: 'Glossy side-swept couture waves with silk shine',
    price: 4200,
    thumb: '/assets/gallery/curtain-bangs-soft-waves.webp',
    thumbPosition: '50% 20%',
    stageImage: '/assets/bridals/reception-couture-blowout.webp',
    grade: { brightness: 1.01, contrast: 1.04, saturate: 1.0, warmth: 0.0 },
    tags: ['editorial', 'glam'],
  },
  {
    key: 'h3',
    slot: 'hair',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Caramel Balayage Waves',
    detail: 'High-bounce layered curls built for dance nights',
    price: 3600,
    thumb: '/assets/gallery/caramel-balayage-waves.webp',
    thumbPosition: '50% 24%',
    stageImage: '/assets/bridals/sangeet-caramel-glam.webp',
    grade: { brightness: 1.02, contrast: 1.02, saturate: 1.06, warmth: 0.04 },
    tags: ['glam', 'warm'],
  },
  {
    key: 'h4',
    slot: 'hair',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Textured Floral High Bun',
    detail: 'Breezy soft crown bun pinned with fresh blossoms',
    price: 2900,
    thumb: '/assets/gallery/feather-layers-blowout.webp',
    thumbPosition: '50% 22%',
    stageImage: '/assets/bridals/haldi-dewy-glow.webp',
    grade: { brightness: 1.03, contrast: 1.0, saturate: 1.03, warmth: 0.02 },
    tags: ['soft', 'luminous'],
  },

  // ── DRAPING & VEIL ────────────────────────────────────────────────────────
  {
    key: 'd1',
    slot: 'draping',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Double Gujarati Panetar Veil',
    detail: 'Precision iron pleating & overhead sheer veil lock',
    price: 2600,
    thumb: '/assets/bridals/royal-maroon-bridal.webp',
    thumbPosition: '50% 42%',
    stageImage: '/assets/bridals/royal-maroon-bridal.webp',
    grade: { brightness: 1.0, contrast: 1.03, saturate: 1.04, warmth: 0.02 },
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'd2',
    slot: 'draping',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Sculpted Shoulder Fall Drape',
    detail: 'Invisible cocktail silhouette pinning for heavy embroidery',
    price: 2200,
    thumb: '/assets/bridals/reception-couture-blowout.webp',
    thumbPosition: '50% 44%',
    stageImage: '/assets/bridals/reception-couture-blowout.webp',
    grade: { brightness: 0.99, contrast: 1.05, saturate: 1.02, warmth: 0.0 },
    tags: ['editorial', 'glam'],
  },
  {
    key: 'd3',
    slot: 'draping',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Belted Couture Sangeet Drape',
    detail: 'Movement-proof waist pleat & wrist-loop pinning',
    price: 1900,
    thumb: '/assets/bridals/sangeet-caramel-glam.webp',
    thumbPosition: '50% 42%',
    stageImage: '/assets/bridals/sangeet-caramel-glam.webp',
    grade: { brightness: 1.01, contrast: 1.03, saturate: 1.06, warmth: 0.03 },
    tags: ['glam', 'warm'],
  },
  {
    key: 'd4',
    slot: 'draping',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Airy Organza Floral Pinning',
    detail: 'Feather-light single-shoulder drape for daytime comfort',
    price: 1500,
    thumb: '/assets/bridals/engagement-sculpt.webp',
    thumbPosition: '50% 42%',
    stageImage: '/assets/bridals/engagement-sculpt.webp',
    grade: { brightness: 1.03, contrast: 0.99, saturate: 1.02, warmth: 0.01 },
    tags: ['soft', 'luminous'],
  },

  // ── NAILS & SKIN PREP ─────────────────────────────────────────────────────
  {
    key: 'n1',
    slot: 'nails',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'French Pearl Bridal Gel Nails',
    detail: 'Custom almond extensions with delicate pearl glaze',
    price: 2400,
    thumb: '/assets/gallery/french-pearl-nails.webp',
    thumbPosition: '50% 50%',
    stageImage: '/assets/bridals/royal-maroon-bridal.webp',
    grade: { brightness: 1.01, contrast: 1.01, saturate: 1.01, warmth: 0.01 },
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'n2',
    slot: 'nails',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Rose Chrome Nail Couture',
    detail: 'Mirror rose-gold chrome tips & bridal ring-finger art',
    price: 2600,
    thumb: '/assets/gallery/rose-chrome-nail-couture.webp',
    thumbPosition: '50% 50%',
    stageImage: '/assets/bridals/engagement-sculpt.webp',
    grade: { brightness: 1.0, contrast: 1.03, saturate: 1.03, warmth: 0.0 },
    tags: ['editorial', 'glam'],
  },
  {
    key: 'n3',
    slot: 'nails',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: '24K Gold Radiance Prep',
    detail: 'Pre-bridal luminous gold facial & collarbone strobing',
    price: 3500,
    thumb: '/assets/gallery/gold-radiance-facial.webp',
    thumbPosition: '50% 40%',
    stageImage: '/assets/bridals/mehndi-nail-couture.webp',
    grade: { brightness: 1.03, contrast: 1.02, saturate: 1.06, warmth: 0.04 },
    tags: ['glam', 'warm'],
  },
  {
    key: 'n4',
    slot: 'nails',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Pastel Blush Nail & Skin Ritual',
    detail: 'Botanical rose polish & soft sheer bridal manicure',
    price: 2200,
    thumb: '/assets/gallery/pastel-blush-bridal.webp',
    thumbPosition: '50% 30%',
    stageImage: '/assets/bridals/mehndi-nail-couture.webp',
    grade: { brightness: 1.03, contrast: 0.99, saturate: 1.02, warmth: 0.02 },
    tags: ['soft', 'luminous'],
  },
];

export const ITEM_BY_KEY: Record<string, BridalLookItem> = Object.fromEntries(
  BRIDAL_CATALOG_ITEMS.map((item) => [item.key, item])
);

export const ITEMS_BY_SLOT: Record<BridalSlotKey, BridalLookItem[]> = {
  makeup: BRIDAL_CATALOG_ITEMS.filter((i) => i.slot === 'makeup'),
  hair: BRIDAL_CATALOG_ITEMS.filter((i) => i.slot === 'hair'),
  draping: BRIDAL_CATALOG_ITEMS.filter((i) => i.slot === 'draping'),
  nails: BRIDAL_CATALOG_ITEMS.filter((i) => i.slot === 'nails'),
};

export const INITIAL_BRIDAL_LOOK: BridalLookSelection = {
  makeup: 'm1',
  hair: 'h1',
  draping: 'd1',
  nails: 'n1',
};

export const STYLIST_CURATED_LOOKS: CuratedStylistLook[] = [
  {
    name: 'Royal Phera Heritage',
    subtitle: 'Airbrush base · Mogra bun · Panetar veil',
    selection: { makeup: 'm1', hair: 'h1', draping: 'd1', nails: 'n1' },
  },
  {
    name: 'Emerald Velvet Reception',
    subtitle: 'Velvet HD glam · Hollywood waves · Shoulder fall',
    selection: { makeup: 'm2', hair: 'h2', draping: 'd2', nails: 'n2' },
  },
  {
    name: 'Caramel Sangeet Night',
    subtitle: 'Bronze glam · Balayage waves · Belted drape',
    selection: { makeup: 'm3', hair: 'h3', draping: 'd3', nails: 'n3' },
  },
  {
    name: 'Sunlit Haldi & Florals',
    subtitle: 'Glass-skin dewy · Floral high bun · Organza drape',
    selection: { makeup: 'm4', hair: 'h4', draping: 'd4', nails: 'n4' },
  },
  {
    name: 'Blush Couture Fusion',
    subtitle: 'Velvet glam · Mogra bun · Organza veil · Pearl nails',
    selection: { makeup: 'm2', hair: 'h1', draping: 'd4', nails: 'n1' },
  },
];

export interface HarmonyMetric {
  id: string;
  label: string;
  score: number;
  note: string;
}

export function computeBridalHarmonyScores(look: BridalLookSelection): HarmonyMetric[] {
  const items = SLOT_ORDER.map((s) => ITEM_BY_KEY[look[s]]).filter(Boolean);

  // Count most common mood tag across the 4 active bridal pieces
  const tagCounts: Record<string, number> = {};
  for (const item of items) {
    for (const tag of item.tags) {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    }
  }
  const maxTagCount = Math.max(1, ...Object.values(tagCounts));
  const styleScore = Math.min(99, 56 + 9 * maxTagCount);

  const drapeBonus =
    look.draping === 'd1' ? 14 : look.draping === 'd2' ? 12 : look.draping === 'd3' ? 10 : 8;
  const hairBonus = look.hair === 'h1' || look.hair === 'h2' ? 6 : 4;
  const balanceScore = Math.min(99, 78 + drapeBonus + hairBonus);

  return [
    {
      id: 'longevity',
      label: 'Fits your ceremony',
      score: 100,
      note: 'Humidity-proof 16-hr finish tailored for Rajkot weddings',
    },
    {
      id: 'harmony',
      label: 'Matches your bridal style',
      score: styleScore,
      note: 'Calculated across your 4 selected makeup, hair, drape & nail choices',
    },
    {
      id: 'balance',
      label: 'Complements your silhouette',
      score: balanceScore,
      note: `${ITEM_BY_KEY[look.hair]?.name ?? 'Hairstyle'} pairs seamlessly with ${ITEM_BY_KEY[look.draping]?.name ?? 'your drape'}`,
    },
  ];
}

/**
 * Resolves the standing bride image and subtle combined photographic grade
 * so every single change (makeup, hair, draping, nails) visibly updates the stage.
 */
export function resolveStageVisual(
  look: BridalLookSelection,
  lastChangedSlot: BridalSlotKey
): {
  image: string;
  filterCss: string;
  activeBadge: string;
} {
  const activeItem = ITEM_BY_KEY[look[lastChangedSlot]] ?? ITEM_BY_KEY[look.makeup];
  const makeupItem = ITEM_BY_KEY[look.makeup];
  const hairItem = ITEM_BY_KEY[look.hair];
  const drapeItem = ITEM_BY_KEY[look.draping];
  const nailItem = ITEM_BY_KEY[look.nails];

  // Primary silhouette comes from the most recently changed piece if it defines a distinct bride cutout,
  // falling back gracefully to makeup/draping silhouette.
  const image = activeItem?.stageImage || makeupItem?.stageImage || '/assets/bridals/royal-maroon-bridal.webp';

  const grades = [makeupItem, hairItem, drapeItem, nailItem]
    .filter(Boolean)
    .map((item) => item.grade);

  const avg = (fn: (g: BridalLookItem['grade']) => number) =>
    grades.reduce((acc, g) => acc + fn(g), 0) / Math.max(1, grades.length);

  const brightness = avg((g) => g.brightness).toFixed(3);
  const contrast = avg((g) => g.contrast).toFixed(3);
  const saturate = avg((g) => g.saturate).toFixed(3);
  const warmth = avg((g) => g.warmth).toFixed(3);

  return {
    image,
    filterCss: `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) sepia(${warmth})`,
    activeBadge: `${SLOT_META[lastChangedSlot].shortLabel} · ${activeItem.name}`,
  };
}

export function buildDynamicBridalWhatsAppUrl(
  look: BridalLookSelection,
  savedKeys: string[],
  brideProfileNote?: string
): string {
  const makeup = ITEM_BY_KEY[look.makeup];
  const hair = ITEM_BY_KEY[look.hair];
  const draping = ITEM_BY_KEY[look.draping];
  const nails = ITEM_BY_KEY[look.nails];
  const total = [makeup, hair, draping, nails].reduce((sum, i) => sum + (i?.price ?? 0), 0);

  const savedNames = savedKeys
    .map((k) => ITEM_BY_KEY[k]?.name)
    .filter(Boolean) as string[];

  const lines = [
    "*NITA'S BRIDAL ATELIER — CUSTOM LOOK BOOKING*",
    '━━━━━━━━━━━━━━━━━━━━━━',
    `• Bridal Makeup: ${makeup.name} (${formatINR(makeup.price)})`,
    `• Hairstyle: ${hair.name} (${formatINR(hair.price)})`,
    `• Draping & Veil: ${draping.name} (${formatINR(draping.price)})`,
    `• Nails & Skin Prep: ${nails.name} (${formatINR(nails.price)})`,
    brideProfileNote ? `• Bride Profile: ${brideProfileNote}` : '',
    savedNames.length > 0 ? `• Saved Wishlist: ${savedNames.join(', ')}` : '',
    '━━━━━━━━━━━━━━━━━━━━━━',
    `Estimated Bridal Look Total: ${formatINR(total)}`,
    "Hi Nita's Salon! I built my custom bridal look on your Bridal Atelier Studio. Please confirm availability & trial consultation.",
  ].filter(Boolean);

  return `${BUSINESS_INFO.bookingUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}
