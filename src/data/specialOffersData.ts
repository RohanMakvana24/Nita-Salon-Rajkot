export type OfferCategory = 'all' | 'bridal' | 'hair' | 'skin' | 'welcome';

export interface OfferAddOn {
  id: string;
  label: string;
  price: number;
  regularPrice: number;
  note: string;
}

export interface OfferStationeryPalette {
  /** Primary luxury envelope paper color */
  envelopeBase: string;
  /** Deeper interior/flap shade for realistic 3D fold depth */
  envelopeDeep: string;
  /** Lighter upper flap tone catching studio light */
  envelopeFlap: string;
  /** Embossed wax seal crimson / antique brass / plum tone */
  waxBase: string;
  /** Wax seal highlight edge */
  waxHighlight: string;
  /** Foil accent ink on dark stationery */
  foilAccent: string;
  /** Character arch backdrop tint inside the unsealed ticket */
  archTintLight: string;
  archTintDark: string;
}

export interface SpecialOfferItem {
  id: string;
  index: string;
  category: Exclude<OfferCategory, 'all'>;
  categoryLabel: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  savingsHeadline: string;
  regularPrice: number;
  offerPrice: number;
  code: string;
  validityLabel: string;
  durationLabel: string;
  characterImage: string;
  characterAlt: string;
  stationery: OfferStationeryPalette;
  highlights: string[];
  addOns: OfferAddOn[];
}

export const OFFER_CATEGORIES: { id: OfferCategory; label: string }[] = [
  { id: 'all', label: 'All Offers' },
  { id: 'bridal', label: 'Bridal' },
  { id: 'hair', label: 'Hair Care' },
  { id: 'skin', label: 'Skin Rituals' },
  { id: 'welcome', label: 'First Visit' },
];

export const SPECIAL_OFFERS: SpecialOfferItem[] = [
  {
    id: 'bridal-prep-suite',
    index: '01',
    category: 'bridal',
    categoryLabel: 'Bridal',
    shortTitle: 'Pre-Bridal Glow',
    title: 'Pre-Bridal Glow Privilege',
    subtitle: 'Four-stage wedding preparation covering facial radiance, hair shine, and satin hands.',
    savingsHeadline: '27% OFF',
    regularPrice: 12400,
    offerPrice: 8999,
    code: 'NITASBRIDE26',
    validityLabel: 'Tue – Sun · Prior Booking',
    durationLabel: '3 hrs 30 min',
    characterImage: '/assets/characters/services/nitas/bridal-makeup.webp',
    characterAlt: 'Nita’s Salon bridal look illustration in traditional wine-red lehenga',
    stationery: {
      envelopeBase: '#273526',
      envelopeDeep: '#1A2419',
      envelopeFlap: '#314230',
      waxBase: '#9C3B2F',
      waxHighlight: '#C95A4B',
      foilAccent: '#E2CB92',
      archTintLight: '#EDE7DA',
      archTintDark: '#263125',
    },
    highlights: [
      'Luxe Radiance Facial with Hydra Mask',
      'Botanical Keratin Spa & Blowout Styling',
      'Full-Body Polishing with Essential Manicure & Pedicure',
      'Senior Artist Bridal Look & Shade Consultation',
    ],
    addOns: [
      {
        id: 'brow-shaping',
        label: 'Signature Brow Shaping & Upper Lip',
        price: 0,
        regularPrice: 350,
        note: 'Included free',
      },
      {
        id: 'gel-polish',
        label: 'French Gel Polish Upgrade',
        price: 499,
        regularPrice: 1100,
        note: 'Save ₹601',
      },
      {
        id: 'dupatta-preview',
        label: 'Dupatta & Jewellery Placement Preview',
        price: 699,
        regularPrice: 1500,
        note: 'Save ₹801',
      },
    ],
  },
  {
    id: 'nanoplastia-ritual',
    index: '02',
    category: 'hair',
    categoryLabel: 'Hair Care',
    shortTitle: 'Nanoplastia Gloss',
    title: 'Nanoplastia & Silk Gloss',
    subtitle: 'Humidity-resistant smoothing formulated for Rajkot weather with amino nourishment.',
    savingsHeadline: '30% OFF',
    regularPrice: 8500,
    offerPrice: 5999,
    code: 'SILKGLOSS30',
    validityLabel: 'All Lengths · Up to Mid-Back',
    durationLabel: '2 hrs 45 min',
    characterImage: '/assets/characters/services/nitas/hair-treatments-spa.webp',
    characterAlt: 'Nita’s Salon hair spa and smoothing treatment illustration',
    stationery: {
      envelopeBase: '#382C24',
      envelopeDeep: '#261D17',
      envelopeFlap: '#46372E',
      waxBase: '#B08944',
      waxHighlight: '#D6B16A',
      foilAccent: '#ECD7A3',
      archTintLight: '#F1E9DD',
      archTintDark: '#30261F',
    },
    highlights: [
      'Formaldehyde-Free Organic Nanoplastia Smoothing',
      'Deep Clarifying Pre-Wash & Amino Serum Infusion',
      'Split-End Dusting & Thermal Shine Seal',
      'Complimentary First Wash Follow-Up within 10 Days',
    ],
    addOns: [
      {
        id: 'scalp-mist',
        label: 'Botanical Scalp Detox Mist',
        price: 0,
        regularPrice: 500,
        note: 'Included free',
      },
      {
        id: 'home-serum',
        label: 'Keratin Gloss Home Serum (30ml)',
        price: 449,
        regularPrice: 950,
        note: 'Save ₹501',
      },
      {
        id: 'layer-cut',
        label: 'Layered Haircut Upgrade',
        price: 399,
        regularPrice: 850,
        note: 'Save ₹451',
      },
    ],
  },
  {
    id: 'skin-detan-ritual',
    index: '03',
    category: 'skin',
    categoryLabel: 'Skin Rituals',
    shortTitle: 'Glass-Skin Facial',
    title: 'Glass-Skin De-Tan & Facial',
    subtitle: 'Sun-recovery skincare pairing 4-step de-tanning with cooling lymphatic drainage.',
    savingsHeadline: '41% OFF',
    regularPrice: 4900,
    offerPrice: 2899,
    code: 'GLASSGLOW40',
    validityLabel: 'Mon – Fri · 10 AM – 5 PM',
    durationLabel: '1 hr 45 min',
    characterImage: '/assets/characters/services/nitas/skin-care-facial.webp',
    characterAlt: 'Nita’s Salon skincare and glass-skin facial illustration',
    stationery: {
      envelopeBase: '#283A35',
      envelopeDeep: '#1B2824',
      envelopeFlap: '#334943',
      waxBase: '#A6543E',
      waxHighlight: '#CF745B',
      foilAccent: '#E4CE98',
      archTintLight: '#E7EFEA',
      archTintDark: '#202E2A',
    },
    highlights: [
      '4-Step Botanical De-Tan for Face, Neck & Arms',
      'Customized Radiance Facial with Cooling Peel Mask',
      'Rose-Quartz Lymphatic Drainage Massage',
      'Under-Eye Revitalizing Collagen Patch',
    ],
    addOns: [
      {
        id: 'back-pack',
        label: 'Upper Back Brightening Pack',
        price: 0,
        regularPrice: 600,
        note: 'Included free',
      },
      {
        id: 'botanical-pedi',
        label: 'Essential Botanical Pedicure',
        price: 499,
        regularPrice: 900,
        note: 'Save ₹401',
      },
      {
        id: 'aroma-massage',
        label: '20-Min Warm Aroma Head Massage',
        price: 299,
        regularPrice: 650,
        note: 'Save ₹351',
      },
    ],
  },
  {
    id: 'sangeet-party-duo',
    index: '04',
    category: 'bridal',
    categoryLabel: 'Bridal',
    shortTitle: 'Sangeet Glam Duo',
    title: 'Sangeet & Celebration Duo',
    subtitle: 'Book together with a sister or friend for two HD makeup and hairstyling seats.',
    savingsHeadline: '2 GUESTS',
    regularPrice: 9600,
    offerPrice: 6999,
    code: 'DUOGLAM27',
    validityLabel: '2 Guests · Same-Day Slot',
    durationLabel: '2 hrs 15 min',
    characterImage: '/assets/characters/services/nitas/party-professional-makeup.webp',
    characterAlt: 'Nita’s Salon party and sangeet makeup illustration',
    stationery: {
      envelopeBase: '#3D2531',
      envelopeDeep: '#2A1821',
      envelopeFlap: '#4D303F',
      waxBase: '#B56E66',
      waxHighlight: '#D9938B',
      foilAccent: '#EBD3A0',
      archTintLight: '#F3E8EC',
      archTintDark: '#301E27',
    },
    highlights: [
      'Two HD Dewy Party Makeup Sessions with Lashes',
      'Two Custom Hairstyles (Waves, Low Bun or Braid)',
      'Saree or Lehenga Draping for Both Guests',
      'Touch-Up Lip & Blotting Kit Included',
    ],
    addOns: [
      {
        id: 'floral-pinning',
        label: 'Fresh Floral Gajra & Pinning',
        price: 0,
        regularPrice: 400,
        note: 'Included free',
      },
      {
        id: 'airbrush-upgrade',
        label: 'Airbrush Finish Upgrade (Per Guest)',
        price: 999,
        regularPrice: 1800,
        note: 'Save ₹801',
      },
    ],
  },
  {
    id: 'first-visit-trio',
    index: '05',
    category: 'welcome',
    categoryLabel: 'First Visit',
    shortTitle: 'Kotecha Welcome',
    title: 'First-Visit Kotecha Welcome',
    subtitle: 'Try Nita’s Salon at Kotecha Chowk with our signature haircut, hair spa, and blowout.',
    savingsHeadline: '47% OFF',
    regularPrice: 2850,
    offerPrice: 1499,
    code: 'WELCOMENITAS',
    validityLabel: 'New Guests · Kotecha Cir',
    durationLabel: '1 hr 30 min',
    characterImage: '/assets/characters/services/nitas/haircut-styling.webp',
    characterAlt: 'Nita’s Salon layered haircut and blowout styling illustration',
    stationery: {
      envelopeBase: '#272E35',
      envelopeDeep: '#1B2026',
      envelopeFlap: '#333C45',
      waxBase: '#7D874B',
      waxHighlight: '#A3AE6A',
      foilAccent: '#E2CC94',
      archTintLight: '#EAECEB',
      archTintDark: '#21272D',
    },
    highlights: [
      'Consultation & Precision Creative Haircut',
      'Nourishing Botanical Hair Spa with Steam',
      'Bouncy Salon Blowout & Shine Mist',
      'Complimentary Scalp Check & Herbal Tea',
    ],
    addOns: [
      {
        id: 'express-brow',
        label: 'Express Eyebrow Shaping',
        price: 0,
        regularPrice: 150,
        note: 'Included free',
      },
      {
        id: 'clean-mani',
        label: 'Express Clean Manicure',
        price: 299,
        regularPrice: 550,
        note: 'Save ₹251',
      },
    ],
  },
];

export const formatINR = (amount: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
