import { PRODUCT_ITEMS, ProductItem } from '../../data/barbershopData';

export type StudioModelKey = 'vanilla' | 'fig' | 'reed' | 'pillar' | 'votive' | 'tea';

export interface StudioProductSpec {
  key: StudioModelKey;
  productId: string;
  product: ProductItem;
  glbUrl: string | null;
  /** Mockup bounding box in 1440x900 frame pixels: [left, right, top, bottom] */
  box: [number, number, number, number];
  labelLine1: string;
  labelLine2: string;
  /** Fraction of total H where the label starts and its height */
  labelBottomFrac: number;
  labelHeightFrac: number;
  /** Hotspot anchor height fraction of H on front surface (z = 0.98 r) */
  hotspotHeightFrac: number;
  /** Whether this model uses brushed silver finish (votive tin) or procedural turned body (pillar) */
  materialKind: 'ceramic' | 'wax' | 'silver';
  hasReeds?: boolean;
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

const CDN_BASE = 'https://cdn.jsdelivr.net/gh/MahumSamar/ember-wick-models@v1';

function getProductById(id: string, fallbackIndex: number): ProductItem {
  return PRODUCT_ITEMS.find((p) => p.id === id) ?? PRODUCT_ITEMS[fallbackIndex] ?? PRODUCT_ITEMS[0];
}

/**
 * Six Joie Salon formulas calibrated to the exact 1440x900 studio stage silhouette lineup.
 * Default selected index is 1 ('fig' slot -> Moroccan Argan & Rose Hair Elixir).
 */
export const STUDIO_PRODUCTS: StudioProductSpec[] = [
  {
    key: 'vanilla',
    productId: 'matte-molding-hair-clay',
    product: getProductById('matte-molding-hair-clay', 0),
    glbUrl: `${CDN_BASE}/vanilla.glb`,
    box: [193, 361, 553, 700],
    labelLine1: 'MATTE MOLDING',
    labelLine2: 'HAIR CLAY',
    labelBottomFrac: 0.2 * 0.72,
    labelHeightFrac: 0.62 * 0.72,
    hotspotHeightFrac: 0.7,
    materialKind: 'ceramic',
    cutPose: { rx: 0.28, ry: -0.55, rz: 0.32, dx: -0.55, dy: -0.9, dz: 0.4 },
  },
  {
    key: 'fig',
    productId: 'argan-rose-hair-elixir',
    product: getProductById('argan-rose-hair-elixir', 1),
    glbUrl: `${CDN_BASE}/fig.glb`,
    box: [374, 563, 438, 698],
    labelLine1: 'ARGAN & ROSE',
    labelLine2: 'HAIR ELIXIR',
    labelBottomFrac: 0.33 * 0.86,
    labelHeightFrac: 0.38 * 0.86,
    hotspotHeightFrac: 0.82,
    materialKind: 'ceramic',
    cutPose: { rx: -0.18, ry: 0.6, rz: -0.22, dx: -0.25, dy: 0.25, dz: 0 },
  },
  {
    key: 'reed',
    productId: 'sea-salt-volume-spray',
    product: getProductById('sea-salt-volume-spray', 3),
    glbUrl: `${CDN_BASE}/reed.glb`,
    box: [593, 762, 348, 700],
    labelLine1: 'SEA SALT',
    labelLine2: 'VOLUME MIST',
    labelBottomFrac: 0.17,
    labelHeightFrac: 0.25,
    hotspotHeightFrac: 0.66,
    materialKind: 'ceramic',
    hasReeds: true,
    cutPose: { rx: 0.12, ry: -0.4, rz: 0.18, dx: 0, dy: 0.5, dz: -0.3 },
  },
  {
    key: 'pillar',
    productId: 'charcoal-detan-face-scrub',
    product: getProductById('charcoal-detan-face-scrub', 2),
    glbUrl: null, // Procedural smooth turned matte vessel
    box: [771, 909, 373, 697],
    labelLine1: 'CHARCOAL DE-TAN',
    labelLine2: 'FACE SCRUB',
    labelBottomFrac: 0.47,
    labelHeightFrac: 0.25,
    hotspotHeightFrac: 0.84,
    materialKind: 'wax',
    cutPose: { rx: -0.22, ry: 0.35, rz: -0.3, dx: 0.25, dy: 0.15, dz: 0.2 },
  },
  {
    key: 'votive',
    productId: 'rose-glow-soothing-mist',
    product: getProductById('rose-glow-soothing-mist', 4),
    glbUrl: `${CDN_BASE}/votive.glb`,
    box: [914, 1056, 572, 697],
    labelLine1: 'ROSE GLOW',
    labelLine2: 'BOTANICAL MIST',
    labelBottomFrac: 0.14 * 0.86,
    labelHeightFrac: 0.62 * 0.86,
    hotspotHeightFrac: 0.62,
    materialKind: 'silver',
    cutPose: { rx: 0.3, ry: 0.7, rz: 0.25, dx: 0.4, dy: -0.2, dz: 0.3 },
  },
  {
    key: 'tea',
    productId: 'keratin-repair-hair-serum',
    product: getProductById('keratin-repair-hair-serum', 5),
    glbUrl: `${CDN_BASE}/tea.glb`,
    box: [1074, 1262, 446, 698],
    labelLine1: 'PRO-KERATIN',
    labelLine2: 'HAIR SERUM',
    labelBottomFrac: 0.24 * 0.69,
    labelHeightFrac: 0.5 * 0.69,
    hotspotHeightFrac: 0.7,
    materialKind: 'ceramic',
    cutPose: { rx: -0.15, ry: -0.5, rz: 0.2, dx: 0.5, dy: 0.35, dz: -0.2 },
  },
];

export const DEFAULT_PRODUCT_INDEX = 1; // Argan & Rose Hair Elixir ('fig' tall ceramic jar)

/** Reeds tip targets in 1440x900 frame pixels */
export const REED_TIP_POINTS: ReadonlyArray<[number, number]> = [
  [606, 122],
  [630, 112],
  [660, 118],
  [694, 113],
  [720, 120],
  [747, 112],
  [758, 128],
  [640, 135],
  [706, 130],
];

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
