import { PRODUCT_ITEMS, ProductItem } from '../../data/barbershopData';

export type StudioModelKey = 'jar' | 'dropper' | 'spray' | 'tube' | 'mist' | 'pump' | 'bottle' | 'compact' | 'wand';

export interface StudioProductSpec {
  key: StudioModelKey;
  productId: string;
  product: ProductItem;
  /** Mockup bounding box in 1440x900 frame pixels: [left, right, top, bottom] */
  box: [number, number, number, number];
  labelLine1: string;
  labelLine2: string;
  /** Fraction of total H where the label starts and its height */
  labelBottomFrac: number;
  labelHeightFrac: number;
  /** Hotspot anchor height fraction of H on front surface (z = 0.98 r) */
  hotspotHeightFrac: number;
  /** Scene 2 cut-pose 3D tilt (radians) and offset (world units) */
  cutPose: {
    rx: number;
    ry: number;
    rz: number;
    dx: number;
    dy: number;
    dz: number;
  };
}


function getProductById(id: string, fallbackIndex: number): ProductItem {
  return PRODUCT_ITEMS.find((p) => p.id === id) ?? PRODUCT_ITEMS[fallbackIndex] ?? PRODUCT_ITEMS[0];
}

/**
 * Nine Nita’s Salon formulas calibrated to the exact 1440x900 studio stage silhouette lineup.
 * Default selected index is 1 (Moroccan Argan & Rose Hair Elixir).
 */
export const STUDIO_PRODUCTS: StudioProductSpec[] = [
  {
    key: 'jar',
    productId: 'matte-molding-hair-clay',
    product: getProductById('matte-molding-hair-clay', 0),
    box: [193, 361, 553, 700],
    labelLine1: 'MATTE MOLDING',
    labelLine2: 'HAIR CLAY',
    labelBottomFrac: 0.2 * 0.72,
    labelHeightFrac: 0.62 * 0.72,
    hotspotHeightFrac: 0.7,
    cutPose: { rx: 0.28, ry: -0.55, rz: 0.32, dx: -0.55, dy: -0.9, dz: 0.4 },
  },
  {
    key: 'dropper',
    productId: 'argan-rose-hair-elixir',
    product: getProductById('argan-rose-hair-elixir', 1),
    box: [374, 563, 438, 698],
    labelLine1: 'ARGAN & ROSE',
    labelLine2: 'HAIR ELIXIR',
    labelBottomFrac: 0.33 * 0.86,
    labelHeightFrac: 0.38 * 0.86,
    hotspotHeightFrac: 0.55,
    cutPose: { rx: -0.18, ry: 0.6, rz: -0.22, dx: -0.25, dy: 0.25, dz: 0 },
  },
  {
    key: 'spray',
    productId: 'sea-salt-volume-spray',
    product: getProductById('sea-salt-volume-spray', 3),
    box: [593, 762, 348, 700],
    labelLine1: 'SEA SALT',
    labelLine2: 'VOLUME PRE-STYLER',
    labelBottomFrac: 0.17,
    labelHeightFrac: 0.25,
    hotspotHeightFrac: 0.66,
    cutPose: { rx: 0.12, ry: -0.4, rz: 0.18, dx: 0, dy: 0.5, dz: -0.3 },
  },
  {
    key: 'tube',
    productId: 'charcoal-detan-face-scrub',
    product: getProductById('charcoal-detan-face-scrub', 2),
    box: [771, 909, 373, 697],
    labelLine1: 'CHARCOAL DE-TAN',
    labelLine2: 'FACE SCRUB',
    labelBottomFrac: 0.47,
    labelHeightFrac: 0.25,
    hotspotHeightFrac: 0.68,
    cutPose: { rx: -0.22, ry: 0.35, rz: -0.3, dx: 0.25, dy: 0.15, dz: 0.2 },
  },
  {
    key: 'mist',
    productId: 'rose-glow-soothing-mist',
    product: getProductById('rose-glow-soothing-mist', 4),
    box: [924, 1046, 465, 697],
    labelLine1: 'ROSE GLOW',
    labelLine2: 'BOTANICAL MIST',
    labelBottomFrac: 0.26,
    labelHeightFrac: 0.34,
    hotspotHeightFrac: 0.62,
    cutPose: { rx: 0.3, ry: 0.7, rz: 0.25, dx: 0.4, dy: -0.2, dz: 0.3 },
  },
  {
    key: 'pump',
    productId: 'keratin-repair-hair-serum',
    product: getProductById('keratin-repair-hair-serum', 5),
    box: [1074, 1262, 446, 698],
    labelLine1: 'PRO-KERATIN',
    labelLine2: 'HAIR SERUM',
    labelBottomFrac: 0.24 * 0.69,
    labelHeightFrac: 0.5 * 0.69,
    hotspotHeightFrac: 0.7,
    cutPose: { rx: -0.15, ry: -0.5, rz: 0.2, dx: 0.5, dy: 0.35, dz: -0.2 },
  },
  {
    key: 'bottle',
    productId: 'silk-repair-shampoo',
    product: getProductById('silk-repair-shampoo', 6),
    box: [1292, 1428, 352, 698],
    labelLine1: 'SILK REPAIR',
    labelLine2: 'SHAMPOO',
    labelBottomFrac: 0.36,
    labelHeightFrac: 0.3,
    hotspotHeightFrac: 0.6,
    cutPose: { rx: 0.1, ry: -0.35, rz: 0.15, dx: -0.3, dy: 0.2, dz: 0.2 },
  },
  {
    key: 'compact',
    productId: '24k-radiance-day-cream',
    product: getProductById('24k-radiance-day-cream', 7),
    box: [1452, 1598, 560, 700],
    labelLine1: '24K RADIANCE',
    labelLine2: 'DAY CREAM',
    labelBottomFrac: 0.24,
    labelHeightFrac: 0.3,
    hotspotHeightFrac: 0.55,
    cutPose: { rx: -0.2, ry: 0.45, rz: -0.2, dx: 0.2, dy: 0.1, dz: 0.3 },
  },
  {
    key: 'wand',
    productId: 'brow-sculpt-setting-gel',
    product: getProductById('brow-sculpt-setting-gel', 8),
    box: [1622, 1742, 430, 697],
    labelLine1: 'BROW SCULPT',
    labelLine2: 'SETTING GEL',
    labelBottomFrac: 0.38,
    labelHeightFrac: 0.3,
    hotspotHeightFrac: 0.65,
    cutPose: { rx: 0.18, ry: 0.55, rz: 0.22, dx: 0.35, dy: -0.15, dz: 0.25 },
  },
];

export const DEFAULT_PRODUCT_INDEX = 1; // Argan & Rose Hair Elixir (dropper bottle)

/** Sphere and floor balls in 1440x900 frame pixels */
export const BIG_SPHERE_SPEC = { cx: 490, cy: 470, rPx: 172 };
export const FLOOR_BALLS_SPEC: ReadonlyArray<{
  id: 'left' | 'right' | 'small';
  cx: number;
  cy: number;
  rPx: number;
  inCluster: boolean;
}> = [
  { id: 'left', cx: 140, cy: 668, rPx: 36, inCluster: true },
  { id: 'right', cx: 1300, cy: 657, rPx: 51, inCluster: false },
  { id: 'small', cx: 1054, cy: 693, rPx: 19, inCluster: true },
];
