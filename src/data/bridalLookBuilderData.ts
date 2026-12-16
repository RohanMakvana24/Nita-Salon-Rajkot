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
  photo: string;
  position: string;
  jewellery: string;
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
  }
> = {
  makeup: {
    label: 'Bridal Makeup',
    shortLabel: 'Makeup',
  },
  hair: {
    label: 'Hairstyle',
    shortLabel: 'Hairstyle',
  },
  draping: {
    label: 'Draping & Veil',
    shortLabel: 'Draping',
  },
  nails: {
    label: 'Nails & Prep',
    shortLabel: 'Nails',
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
    thumb: '/assets/bridals/try-on/m1-thumb.webp',
    thumbPosition: '50% 50%',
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
    thumb: '/assets/bridals/try-on/m2-thumb.webp',
    thumbPosition: '50% 50%',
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
    thumb: '/assets/bridals/try-on/m3-thumb.webp',
    thumbPosition: '50% 50%',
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
    thumb: '/assets/bridals/try-on/m4-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'luminous'],
  },

  {
    key: 'm5',
    slot: 'makeup',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Rose Gold Soft Glam',
    detail: 'Rose-gold lids, a soft wing and a rosy satin lip',
    price: 9800,
    thumb: '/assets/bridals/try-on/m5-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'warm'],
  },
  {
    key: 'm6',
    slot: 'makeup',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Burgundy Kohl Glam',
    detail: 'Intense kohl, gold highlights and a matte burgundy lip',
    price: 12500,
    thumb: '/assets/bridals/try-on/m6-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
  },
  {
    key: 'm7',
    slot: 'makeup',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Apricot Matte Makeup',
    detail: 'Soft peach lids, diffused apricot blush and a matte peach lip',
    price: 7500,
    thumb: '/assets/bridals/try-on/m7-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'warm'],
  },
  {
    key: 'm8',
    slot: 'makeup',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Champagne & Cherry Bridal',
    detail: 'Champagne shimmer, sharp winged liner and a bright cherry lip',
    price: 14500,
    thumb: '/assets/bridals/try-on/m8-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'm9',
    slot: 'makeup',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Lilac Shimmer Glam',
    detail: 'Cool lilac shimmer, soft cool-toned blush and muted plum lips',
    price: 9800,
    thumb: '/assets/bridals/try-on/m9-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'glam'],
  },
  {
    key: 'm10',
    slot: 'makeup',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Emerald Liner Glam',
    detail: 'Emerald liner, soft moss shadow, bronzed cheeks and a nude lip',
    price: 12500,
    thumb: '/assets/bridals/try-on/m10-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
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
    tags: ['soft', 'luminous'],
  },

  {
    key: 'h5',
    slot: 'hair',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Pearl Crown Braid',
    detail: 'A braided crown with pearl pins and a swept side braid',
    price: 4200,
    thumb: '/assets/bridals/try-on/h5-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
  },

  {
    key: 'h6',
    slot: 'hair',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Royal Rose Chignon',
    detail: 'A side-parted chignon finished with ivory roses',
    price: 3800,
    thumb: '/assets/bridals/try-on/h6-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['heritage', 'soft'],
  },
  {
    key: 'h7',
    slot: 'hair',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Gold Ring Fishtail Braid',
    detail: 'A full side fishtail braid threaded with small gold rings',
    price: 3800,
    thumb: '/assets/bridals/try-on/h7-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'h8',
    slot: 'hair',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Twisted Half-Up Curls',
    detail: 'Soft crown twists with loose curls over both shoulders',
    price: 3600,
    thumb: '/assets/bridals/try-on/h8-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['glam', 'warm'],
  },
  {
    key: 'h9',
    slot: 'hair',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Sleek Side Ponytail',
    detail: 'A polished side part and a low straight ponytail',
    price: 4200,
    thumb: '/assets/bridals/try-on/h9-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
  },
  {
    key: 'h10',
    slot: 'hair',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'Side-Parted Soft Bob',
    detail: 'Loose, softly sculpted waves in a shoulder-length bob',
    price: 3600,
    thumb: '/assets/bridals/try-on/h10-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'glam'],
  },
  {
    key: 'h11',
    slot: 'hair',
    ceremony: 'royal',
    ceremonyLabel: 'ROYAL PHERA',
    name: 'Pearl Topknot',
    detail: 'A sculpted high bun with a row of ivory pearls',
    price: 3800,
    thumb: '/assets/bridals/try-on/h11-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['heritage', 'luminous'],
  },
  {
    key: 'h12',
    slot: 'hair',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Auburn Side Waves',
    detail: 'Voluminous retro auburn waves swept over one shoulder',
    price: 4200,
    thumb: '/assets/bridals/try-on/h12-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'warm'],
  },
  {
    key: 'h13',
    slot: 'hair',
    ceremony: 'haldi',
    ceremonyLabel: 'HALDI & MEHNDI',
    name: 'Pink Blossom Halo Braid',
    detail: 'A braided halo dotted with small pink blossoms',
    price: 2900,
    thumb: '/assets/bridals/try-on/h13-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['soft', 'luminous'],
  },
  {
    key: 'h14',
    slot: 'hair',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Sleek Centre-Part Lengths',
    detail: 'Glossy straight lengths with a clean centre part',
    price: 4200,
    thumb: '/assets/bridals/try-on/h14-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
  },
  {
    key: 'h15',
    slot: 'hair',
    ceremony: 'sangeet',
    ceremonyLabel: 'SANGEET',
    name: 'High Spiral Ponytail',
    detail: 'A full crown and a high ponytail with bouncy spiral curls',
    price: 3600,
    thumb: '/assets/bridals/try-on/h15-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['glam', 'warm'],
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
    tags: ['soft', 'luminous'],
  },

  {
    key: 'd5',
    slot: 'draping',
    ceremony: 'reception',
    ceremonyLabel: 'RECEPTION',
    name: 'Sapphire Silver Chiffon Drape',
    detail: 'A royal-blue shoulder drape edged with silver embroidery',
    price: 2200,
    thumb: '/assets/bridals/try-on/d5-thumb.webp',
    thumbPosition: '50% 50%',
    tags: ['editorial', 'glam'],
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
  makeup: '',
  hair: '',
  draping: '',
  nails: '',
};

export const STYLIST_CURATED_LOOKS: CuratedStylistLook[] = [
  {
    name: 'Royal Gujarati Bride',
    photo: '/assets/bridals/looks/29368865.jpg',
    position: '50% 25%',
    jewellery: 'Kundan choker, emerald drops & maang tikka',
    selection: { makeup: 'm1', hair: 'h1', draping: 'd1', nails: 'n1' },
  },
  {
    name: 'Haldi Glow',
    photo: '/assets/bridals/looks/7875026.jpg',
    position: '65% 38%',
    jewellery: 'Marigold earrings & a floral hair garland',
    selection: { makeup: 'm4', hair: 'h4', draping: 'd4', nails: 'n3' },
  },
  {
    name: 'Mehendi Elegance',
    photo: '/assets/bridals/looks/31979899.jpg',
    position: '50% 22%',
    jewellery: 'Green floral earrings, tikka & wristlets',
    selection: { makeup: 'm10', hair: 'h7', draping: 'd2', nails: 'n2' },
  },
  {
    name: 'Pastel Wedding',
    photo: '/assets/bridals/looks/12985737.jpg',
    position: '50% 20%',
    jewellery: 'Blush stones, pearl choker & delicate nath',
    selection: { makeup: 'm5', hair: 'h13', draping: 'd4', nails: 'n4' },
  },
  {
    name: 'Reception Glam',
    photo: '/assets/bridals/looks/9344397.jpg',
    position: '50% 18%',
    jewellery: 'Layered gold necklaces & statement jhumkas',
    selection: { makeup: 'm2', hair: 'h5', draping: 'd5', nails: 'n1' },
  },
  {
    name: 'Sangeet Queen',
    photo: '/assets/bridals/looks/30155172.jpg',
    position: '50% 24%',
    jewellery: 'A slim choker & drop earrings',
    selection: { makeup: 'm9', hair: 'h8', draping: 'd3', nails: 'n2' },
  },
];

export function getCuratedLook(look: BridalLookSelection) {
  return STYLIST_CURATED_LOOKS.find(({ selection }) =>
    SLOT_ORDER.every((slot) => selection[slot] === look[slot])
  );
}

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
export function buildDynamicBridalWhatsAppUrl(
  look: BridalLookSelection,
  savedKeys: string[],
  brideProfileNote?: string
): string {
  const items = SLOT_ORDER.flatMap((slot) => {
    const item = ITEM_BY_KEY[look[slot]];
    return item ? [item] : [];
  });
  if (items.length === 0) return '';
  const total = items.reduce((sum, item) => sum + item.price, 0);

  const savedNames = savedKeys
    .map((k) => ITEM_BY_KEY[k]?.name)
    .filter(Boolean) as string[];

  const preset = getCuratedLook(look);
  const lines = [
    "*NITA'S BRIDAL ATELIER — CUSTOM LOOK BOOKING*",
    '━━━━━━━━━━━━━━━━━━━━━━',
    preset ? `Look: ${preset.name}` : '',
    preset ? `Jewellery inspiration (not included in total): ${preset.jewellery}` : '',
    ...items.map((item) => `• ${SLOT_META[item.slot].label}: ${item.name} (${formatINR(item.price)})`),
    brideProfileNote ? `• Bride Profile: ${brideProfileNote}` : '',
    savedNames.length > 0 ? `• Saved Wishlist: ${savedNames.join(', ')}` : '',
    '━━━━━━━━━━━━━━━━━━━━━━',
    `Estimated Bridal Look Total: ${formatINR(total)}`,
    "Hi Nita's Salon! I built my custom bridal look on your Bridal Atelier Studio. Please confirm availability & trial consultation.",
  ].filter(Boolean);

  return `${BUSINESS_INFO.bookingUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}
