import { BUSINESS_INFO } from './barbershopData';

export type CeremonyCategory =
  | 'all'
  | 'wedding'
  | 'reception'
  | 'sangeet'
  | 'haldi'
  | 'mehndi'
  | 'engagement';

export type PieceGroupKey = 'makeup' | 'hair' | 'draping' | 'nails';

export interface BridalPiece {
  id: string;
  group: PieceGroupKey;
  name: string;
  detail: string;
  price: number;
  essential?: boolean;
}

export interface BridalHotspot {
  group: PieceGroupKey;
  x: number;
  y: number;
}

export interface BridalAtelierLook {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<CeremonyCategory, 'all'>;
  occasion: string;
  duration: string;
  basePrice: number;
  image: string;
  /** Face crop vertical center % for avatar & filter thumbnails */
  facePosition: string;
  defaultMakeup: string;
  defaultHair: string;
  defaultDraping: string;
  pieces: BridalPiece[];
  hotspots: BridalHotspot[];
}

export interface LightingFilterOption {
  id: string;
  label: string;
  gradeFilter: string;
  tintBg: string;
}

export interface BridalAddonItem {
  id: string;
  name: string;
  note: string;
  category: 'prep' | 'styling' | 'nails' | 'trial';
  price: number;
}

export interface BookedCeremonyPackage {
  id: string;
  lookId: string;
  lookName: string;
  category: Exclude<CeremonyCategory, 'all'>;
  occasion: string;
  duration: string;
  image: string;
  makeupFinish: string;
  lipTone: string;
  hairStyle: string;
  drapingStyle: string;
  lightingLabel: string;
  glowPercent: number;
  selectedPieces: BridalPiece[];
  subtotal: number;
}

export const CEREMONY_CATEGORIES: { id: CeremonyCategory; label: string; code: string }[] = [
  { id: 'all', label: 'All Ceremonies', code: '00' },
  { id: 'wedding', label: 'Wedding Phera', code: '01' },
  { id: 'reception', label: 'Grand Reception', code: '02' },
  { id: 'sangeet', label: 'Sangeet Night', code: '03' },
  { id: 'haldi', label: 'Haldi & Pithi', code: '04' },
  { id: 'mehndi', label: 'Mehndi Couture', code: '05' },
  { id: 'engagement', label: 'Ring Ceremony', code: '06' },
];

export const SERVICE_CATEGORY_META: {
  key: PieceGroupKey;
  code: string;
  label: string;
  subtitle: string;
}[] = [
  {
    key: 'makeup',
    code: '01',
    label: 'Makeup Architecture',
    subtitle: 'Complexion base, eye sculpt & lip couture',
  },
  {
    key: 'hair',
    code: '02',
    label: 'Hair & Floral Styling',
    subtitle: 'Buns, waves, real florals & ornament lock',
  },
  {
    key: 'draping',
    code: '03',
    label: 'Dupatta & Saree Draping',
    subtitle: 'Veil pinning, pleating & silhouette structure',
  },
  {
    key: 'nails',
    code: '04',
    label: 'Nail Couture & Skin Prep',
    subtitle: 'Gel extensions, chrome art & bridal polish',
  },
];

export const BRIDAL_ATELIER_LOOKS: BridalAtelierLook[] = [
  {
    id: 'royal-maroon-phera',
    name: 'Royal Maroon Phera',
    subtitle: 'Heritage Bridal',
    category: 'wedding',
    occasion: 'Wedding Phera & Hast Milap',
    duration: '150–180 mins',
    basePrice: 28900,
    image: '/assets/bridals/royal-maroon-bridal.webp',
    facePosition: '50% 8%',
    defaultMakeup: 'Airbrush Pro',
    defaultHair: 'Mogra Gajra Bun',
    defaultDraping: 'Double Gujarati Veil',
    pieces: [
      { id: 'rm-m1', group: 'makeup', name: 'HD Airbrush Bridal Base', detail: '16-hr sweat & tear-proof luminous finish', price: 14500, essential: true },
      { id: 'rm-m2', group: 'makeup', name: 'Soft Kundan Eye Sculpt & Mink Lash', detail: 'Hand-layered gold shimmer & rosewood lip', price: 3200, essential: true },
      { id: 'rm-m3', group: 'makeup', name: 'Collarbone & Shoulder Strobing', detail: '24K body luminosity veil for blouse neckline', price: 1800 },
      { id: 'rm-h1', group: 'hair', name: 'Fresh Mogra Gajra Architectural Bun', detail: 'Maang tikka, matha patti & passaa lock', price: 3800, essential: true },
      { id: 'rm-h2', group: 'hair', name: 'Real Rose Petal & Zari Braid Wrap', detail: 'Hand-woven Madurai jasmine & crimson rose', price: 1600 },
      { id: 'rm-d1', group: 'draping', name: 'Double Dupatta Gujarati Panetar Pin', detail: 'Crown veil + precision pleated lehenga fall', price: 2200, essential: true },
      { id: 'rm-d2', group: 'draping', name: 'Waist Belt & Latkan Symmetry Lock', detail: 'Crease-free posture pinning for phera rituals', price: 900 },
      { id: 'rm-n1', group: 'nails', name: 'Bridal Pearl Gel Nail Extensions', detail: 'Rose-gold chrome tip & ring-shot finish', price: 1800, essential: true },
      { id: 'rm-n2', group: 'nails', name: 'Cryo Ice-Globe Under-Eye Depuff', detail: 'Pre-makeup lymphatic glow awakening ritual', price: 1400 },
    ],
    hotspots: [
      { group: 'makeup', x: 52, y: 11 },
      { group: 'hair', x: 41, y: 8 },
      { group: 'draping', x: 35, y: 34 },
      { group: 'nails', x: 56, y: 38 },
    ],
  },
  {
    id: 'emerald-velvet-reception',
    name: 'Emerald Reception',
    subtitle: 'Evening Couture',
    category: 'reception',
    occasion: 'Grand Reception & Cocktail',
    duration: '120–150 mins',
    basePrice: 21500,
    image: '/assets/bridals/reception-couture-blowout.webp',
    facePosition: '48% 8%',
    defaultMakeup: 'HD Bridal',
    defaultHair: 'Hollywood Waves',
    defaultDraping: 'Classic Shoulder Fall',
    pieces: [
      { id: 'er-m1', group: 'makeup', name: 'Velvet HD Reception Glam Base', detail: 'Stage flash-proof sculpted contour & highlight', price: 11500, essential: true },
      { id: 'er-m2', group: 'makeup', name: 'Smoky Emerald Wing & Satin Lip', detail: 'Individual silk lash clusters & lip lock', price: 2600, essential: true },
      { id: 'er-h1', group: 'hair', name: 'Glossy Hollywood Sculpted Waves', detail: 'Volume blowout, diamond clip & tikka set', price: 3600, essential: true },
      { id: 'er-h2', group: 'hair', name: 'Human Hair Volume Extension Blend', detail: 'Seamless clip-in density for waist-length waves', price: 1900 },
      { id: 'er-d1', group: 'draping', name: 'Sculpted Cocktail Shoulder Pleat', detail: 'Emerald net precision pin & trail fold', price: 1800, essential: true },
      { id: 'er-n1', group: 'nails', name: 'Champagne Shimmer Almond Gel Tips', detail: 'Soft cat-eye velvet reflection overlay', price: 1600, essential: true },
      { id: 'er-n2', group: 'nails', name: '24K Gold Leaf Sheet Mask Prep', detail: '15-min pore smoothing primer infusion', price: 1300 },
    ],
    hotspots: [
      { group: 'makeup', x: 49, y: 10 },
      { group: 'hair', x: 38, y: 14 },
      { group: 'draping', x: 64, y: 32 },
      { group: 'nails', x: 51, y: 44 },
    ],
  },
  {
    id: 'sangeet-caramel-glam',
    name: 'Sangeet Caramel',
    subtitle: 'Shimmer Night',
    category: 'sangeet',
    occasion: 'Sangeet & Dance Night',
    duration: '90–120 mins',
    basePrice: 16800,
    image: '/assets/bridals/sangeet-caramel-glam.webp',
    facePosition: '47% 8%',
    defaultMakeup: 'Soft Glam',
    defaultHair: 'Hollywood Waves',
    defaultDraping: 'Belted Couture Drape',
    pieces: [
      { id: 'sc-m1', group: 'makeup', name: 'Bronze Shimmer Dance-Proof Base', detail: 'Humidity-locked cut-crease & caramel glow', price: 8900, essential: true },
      { id: 'sc-m2', group: 'makeup', name: 'Champagne Foil Lid & Gloss Lock', detail: 'High-energy spotlight reflective eye detail', price: 2100 },
      { id: 'sc-h1', group: 'hair', name: 'Side-Swept Caramel Waves', detail: 'Anti-frizz silk mist & dance-secure pinning', price: 2900, essential: true },
      { id: 'sc-h2', group: 'hair', name: 'Crystal Hair Chain & Parandi Weave', detail: 'Lightweight dance-ready hair jewelry lock', price: 1400 },
      { id: 'sc-d1', group: 'draping', name: 'Free-Flow Sangeet Dance Drape', detail: 'Hidden waist belt & zero-slip shoulder lock', price: 1400, essential: true },
      { id: 'sc-n1', group: 'nails', name: 'Nude Glaze Gel Polish & Chrome', detail: 'Chip-resistant mirror top coat', price: 1300, essential: true },
    ],
    hotspots: [
      { group: 'makeup', x: 46, y: 10 },
      { group: 'hair', x: 35, y: 16 },
      { group: 'draping', x: 62, y: 36 },
      { group: 'nails', x: 46, y: 42 },
    ],
  },
  {
    id: 'haldi-sunlit-dewy',
    name: 'Haldi Sunlit Dewy',
    subtitle: 'Daylight Glow',
    category: 'haldi',
    occasion: 'Morning Haldi & Pithi',
    duration: '60–90 mins',
    basePrice: 11200,
    image: '/assets/bridals/haldi-dewy-glow.webp',
    facePosition: '50% 8%',
    defaultMakeup: 'Glass Skin',
    defaultHair: 'Messy Floral Bun',
    defaultDraping: 'Light Pleat Drape',
    pieces: [
      { id: 'hd-m1', group: 'makeup', name: 'Glass-Skin Sunlit Water-Resistant Base', detail: 'Turmeric & splash-resistant breathable tint', price: 5800, essential: true },
      { id: 'hd-m2', group: 'makeup', name: 'Peach Water-Tint Cheek & Lip Stain', detail: 'Fresh morning daylight flush', price: 1400 },
      { id: 'hd-h1', group: 'hair', name: 'Textured Floral High Bun', detail: 'Real baby-breath, marigold & jasmine petals', price: 2200, essential: true },
      { id: 'hd-d1', group: 'draping', name: 'Airy Organza Dupatta Pin', detail: 'Easy shoulder movement for pithi ceremony', price: 1000, essential: true },
      { id: 'hd-n1', group: 'nails', name: 'Sheer Milk-Bath Manicure & Barrier', detail: 'Anti-stain turmeric protective top glaze', price: 1100, essential: true },
    ],
    hotspots: [
      { group: 'makeup', x: 51, y: 10 },
      { group: 'hair', x: 46, y: 6 },
      { group: 'draping', x: 64, y: 34 },
      { group: 'nails', x: 52, y: 43 },
    ],
  },
  {
    id: 'mehndi-floral-couture',
    name: 'Mehndi Couture',
    subtitle: 'Botanical Glam',
    category: 'mehndi',
    occasion: 'Mehndi & Sangeet Afternoon',
    duration: '90–120 mins',
    basePrice: 13800,
    image: '/assets/bridals/mehndi-nail-couture.webp',
    facePosition: '48% 8%',
    defaultMakeup: 'Soft Glam',
    defaultHair: 'Half-Up Crown Waves',
    defaultDraping: 'Classic Shoulder Fall',
    pieces: [
      { id: 'mc-m1', group: 'makeup', name: 'Rose-Dewy Botanical Glam Base', detail: 'Petal cheek, soft wing & satin berry lip', price: 6800, essential: true },
      { id: 'mc-h1', group: 'hair', name: 'Half-Up Braided Floral Crown', detail: 'Emerald tikka setting & cascading soft curls', price: 2600, essential: true },
      { id: 'mc-h2', group: 'hair', name: 'Fresh Orchid & Gypsophila Accents', detail: 'Wired botanical hair pins along braid', price: 1200 },
      { id: 'mc-d1', group: 'draping', name: 'Hands-Free Mehndi Wrist & Waist Drape', detail: 'Keeps both arms completely clear for henna artist', price: 1200, essential: true },
      { id: 'mc-n1', group: 'nails', name: 'Bridal French Gel Extensions', detail: 'Custom floral gold-foil detail prior to henna', price: 2100, essential: true },
    ],
    hotspots: [
      { group: 'makeup', x: 48, y: 10 },
      { group: 'hair', x: 57, y: 12 },
      { group: 'draping', x: 62, y: 32 },
      { group: 'nails', x: 50, y: 44 },
    ],
  },
  {
    id: 'blush-rose-engagement',
    name: 'Blush Engagement',
    subtitle: 'Pastel Romance',
    category: 'engagement',
    occasion: 'Ring Ceremony & Pre-Wedding',
    duration: '90–120 mins',
    basePrice: 15800,
    image: '/assets/bridals/engagement-sculpt.webp',
    facePosition: '50% 8%',
    defaultMakeup: 'Glass Skin',
    defaultHair: 'Hollywood Waves',
    defaultDraping: 'Belted Couture Drape',
    pieces: [
      { id: 'be-m1', group: 'makeup', name: 'Pastel Satin HD Complexion', detail: 'Diamond-lit highlight, feathered brow & rose lip', price: 8200, essential: true },
      { id: 'be-m2', group: 'makeup', name: 'Rose-Quartz Tear-Duct Shimmer', detail: 'Close-up ring exchange portrait enhancement', price: 1600 },
      { id: 'be-h1', group: 'hair', name: 'Soft Sculpted Side Waves', detail: 'High-shine argan serum blowout & pearl pin', price: 2800, essential: true },
      { id: 'be-d1', group: 'draping', name: 'Sheer Pastel Gown / Saree Veil Drape', detail: 'Invisible couture pinning with structured waist', price: 1400, essential: true },
      { id: 'be-n1', group: 'nails', name: 'Blush Chrome Almond Nail Couture', detail: 'Close-up ring photography perfection finish', price: 1700, essential: true },
    ],
    hotspots: [
      { group: 'makeup', x: 50, y: 10 },
      { group: 'hair', x: 58, y: 14 },
      { group: 'draping', x: 35, y: 30 },
      { group: 'nails', x: 52, y: 38 },
    ],
  },
];

export const LIGHTING_FILTERS: LightingFilterOption[] = [
  {
    id: 'daylight',
    label: 'Atelier Daylight',
    gradeFilter: 'none',
    tintBg: 'transparent',
  },
  {
    id: 'mandap',
    label: 'Golden Mandap',
    gradeFilter: 'saturate(1.08) brightness(1.02) contrast(1.02)',
    tintBg: 'linear-gradient(180deg, rgba(185, 163, 106, 0.36), rgba(121, 84, 60, 0.22))',
  },
  {
    id: 'candle',
    label: 'Candlelight',
    gradeFilter: 'contrast(1.06) saturate(1.1) brightness(0.95)',
    tintBg: 'linear-gradient(180deg, rgba(224, 174, 104, 0.42), rgba(121, 84, 60, 0.34))',
  },
  {
    id: 'editorial',
    label: 'Royal Film',
    gradeFilter: 'contrast(0.94) saturate(0.88) brightness(1.04)',
    tintBg: 'linear-gradient(180deg, rgba(163, 172, 150, 0.28), rgba(57, 70, 56, 0.24))',
  },
  {
    id: 'twilight',
    label: 'Sangeet Dusk',
    gradeFilter: 'brightness(0.88) contrast(1.1) saturate(1.08)',
    tintBg: 'linear-gradient(180deg, rgba(57, 70, 56, 0.52), rgba(185, 163, 106, 0.28))',
  },
  {
    id: 'mono',
    label: 'Timeless Mono',
    gradeFilter: 'grayscale(1) contrast(1.12) brightness(1.03)',
    tintBg: 'transparent',
  },
];

export const MAKEUP_FINISH_OPTIONS = ['HD Bridal', 'Airbrush Pro', 'Glass Skin', 'Soft Glam'] as const;
export const HAIR_STYLE_OPTIONS = [
  'Mogra Gajra Bun',
  'Hollywood Waves',
  'Half-Up Crown Waves',
  'Messy Floral Bun',
  'Sleek Low Bun',
] as const;
export const DRAPING_OPTIONS = [
  'Double Gujarati Veil',
  'Classic Shoulder Fall',
  'Belted Couture Drape',
  'Light Pleat Drape',
] as const;

export const LIP_TONE_SWATCHES = [
  { id: 'crimson', label: 'Royal Crimson', hex: '#8F2633' },
  { id: 'rosewood', label: 'Rosewood Satin', hex: '#B56B6E' },
  { id: 'terracotta', label: 'Warm Terracotta', hex: '#A4654B' },
  { id: 'nude', label: 'Peony Nude', hex: '#C78E82' },
  { id: 'berry', label: 'Velvet Berry', hex: '#753349' },
];

export const BRIDAL_ADDONS: BridalAddonItem[] = [
  {
    id: 'trial-session',
    name: 'Pre-Wedding Makeup & Hair Trial',
    note: 'Full look preview & skin consultation at Nita’s Salon',
    category: 'trial',
    price: 3500,
  },
  {
    id: 'gel-extensions',
    name: 'Bridal French & Chrome Gel Extensions',
    note: 'Custom length, pearl chrome & ring-finger 3D art',
    category: 'nails',
    price: 2200,
  },
  {
    id: 'fresh-florals',
    name: 'Fresh Mogra, Jasmine & Rose Florals',
    note: 'Curated real floral bun wrap & kaleera prep',
    category: 'styling',
    price: 1500,
  },
  {
    id: 'pre-pleating',
    name: 'Saree & Lehenga Couture Pre-Pleating',
    note: 'Steam-pressed ready-to-wear iron folding day before',
    category: 'styling',
    price: 1800,
  },
  {
    id: 'hydra-prep',
    name: 'Pre-Bridal 24K Hydra Glass-Skin Facial',
    note: 'Scheduled 3 days before wedding for luminous skin',
    category: 'prep',
    price: 4200,
  },
  {
    id: 'body-polishing',
    name: 'Full-Body Rose & Sandalwood Ubtan Polish',
    note: 'Exfoliating bridal glow ritual for back, arms & neck',
    category: 'prep',
    price: 5500,
  },
];

export const SAMPLE_BRIDES = [
  { name: 'Diya Patel', city: 'Rajkot, GJ', season: 'Winter Wedding' },
  { name: 'Aarohi Jadeja', city: 'Rajkot, GJ', season: 'Royal Phera' },
  { name: 'Meera Gohil', city: 'Jamnagar, GJ', season: 'Destination Bride' },
  { name: 'Kavya Mehta', city: 'Rajkot, GJ', season: 'Spring Bridal' },
  { name: 'Riya Shah', city: 'Ahmedabad, GJ', season: 'Sangeet & Phera' },
];

export const BRIDAL_TIME_SLOTS = [
  'Early Morning (05:00 AM – 08:00 AM)',
  'Morning Muhurat (08:30 AM – 11:30 AM)',
  'Afternoon Session (01:00 PM – 04:00 PM)',
  'Evening Reception (05:00 PM – 08:00 PM)',
] as const;

export interface BridalBookingPayload {
  brideName: string;
  bridePhone?: string;
  weddingDate: string;
  timeSlot?: string;
  venueMode: 'salon' | 'venue';
  phoneNote: string;
  look: BridalAtelierLook;
  makeupFinish: string;
  lipTone: string;
  hairStyle: string;
  drapingStyle: string;
  lightingLabel: string;
  glowPercent: number;
  selectedPieces: BridalPiece[];
  selectedAddons: BridalAddonItem[];
  familyMakeupCount: number;
  bookedCeremonies?: BookedCeremonyPackage[];
  savedLookNames: string[];
  estimatedTotal: number;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildAtelierBookingWhatsAppUrl(payload: BridalBookingPayload): string {
  const ceremonies = payload.bookedCeremonies ?? [];

  const ceremonyLines: string[] =
    ceremonies.length > 0
      ? ceremonies.flatMap((c, idx) => {
          const byGroup = SERVICE_CATEGORY_META.map((g) => {
            const items = c.selectedPieces.filter((p) => p.group === g.key);
            if (!items.length) return null;
            return `   • ${g.label}: ${items.map((i) => i.name).join(', ')}`;
          }).filter(Boolean) as string[];

          return [
            `*Ceremony ${idx + 1}: ${c.lookName}* (${c.occasion}) — ${formatINR(c.subtotal)}`,
            `   Style: ${c.makeupFinish} · Lip: ${c.lipTone} · Hair: ${c.hairStyle} · Drape: ${c.drapingStyle}`,
            ...byGroup,
          ];
        })
      : [
          `*Selected Ceremony Look: ${payload.look.name}* (${payload.look.occasion})`,
          `Makeup Finish: ${payload.makeupFinish} · Lip: ${payload.lipTone}`,
          `Hairstyle: ${payload.hairStyle} · Draping: ${payload.drapingStyle}`,
          `Lighting & Glow: ${payload.lightingLabel} (${payload.glowPercent}% radiance)`,
          ...SERVICE_CATEGORY_META.map((g) => {
            const items = payload.selectedPieces.filter((p) => p.group === g.key);
            if (!items.length) return '';
            return `• ${g.label}: ${items.map((p) => p.name).join(', ')}`;
          }).filter(Boolean),
        ];

  const lines = [
    "*NITA'S SALON — BRIDAL ATELIER BOOKING*",
    '━━━━━━━━━━━━━━━━━━━━━━',
    `Bride Name: ${payload.brideName.trim() || 'Bridal Guest'}`,
    payload.bridePhone?.trim() ? `Phone: ${payload.bridePhone.trim()}` : '',
    `Wedding Date: ${payload.weddingDate || 'To be confirmed'}`,
    payload.timeSlot ? `Preferred Slot: ${payload.timeSlot}` : '',
    `Location: ${payload.venueMode === 'venue' ? 'On-Venue Bridal Suite Visit' : "At Nita's Salon, Rajkot"}`,
    payload.phoneNote.trim() ? `Outfit & Notes: ${payload.phoneNote.trim()}` : '',
    '',
    ...ceremonyLines,
    '',
    payload.selectedAddons.length
      ? `Pre-Bridal & Add-ons: ${payload.selectedAddons.map((a) => `${a.name} (${formatINR(a.price)})`).join(', ')}`
      : '',
    payload.familyMakeupCount > 0
      ? `Family / Bridesmaid Glam: ${payload.familyMakeupCount} guest(s)`
      : '',
    payload.savedLookNames.length > 0
      ? `Saved Lookbook: ${payload.savedLookNames.join(' · ')}`
      : '',
    '━━━━━━━━━━━━━━━━━━━━━━',
    `Estimated Bridal Package Total: ${formatINR(payload.estimatedTotal)}`,
    "Hi Nita's Salon! Please confirm availability for my category-wise bridal booking & consultation.",
  ].filter(Boolean);

  return `${BUSINESS_INFO.bookingUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}
