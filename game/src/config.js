// Sprout Keeper — tuning numbers, colours and crop kinds, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// fit the window, so nothing below depends on the screen size.

export const FIELD = { width: 1280, height: 720, soilY: 560 };

/** One simulation step, in seconds: 60 updates a second at any display rate. */
export const STEP = 1 / 60;

/** Five beds, evenly spaced across the soil strip. */
export const BEDS = 5;
export const BED = { width: 190, height: 96, gap: 52 };

export function bedCenter(i) {
  const total = BEDS * BED.width + (BEDS - 1) * BED.gap;
  const x0 = (FIELD.width - total) / 2;
  return x0 + i * (BED.width + BED.gap) + BED.width / 2;
}

export const GARDENER = {
  width: 56,
  height: 74,
  speedX: 540,
  speedY: 360,
  minY: 440,
  maxY: 620,
  /** Watering reaches this far either side of the gardener's centre. */
  waterReach: 90,
  invulnerable: 1.2,
};

export const LIVES = 3;

/** A day lasts this long; every three days the season turns. */
export const DAY_SECONDS = 12;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/**
 * Three crops, each on its own schedule — the heart of the planting choice.
 * Radishes are quick and cheap, sunflowers steady, pumpkins slow but rich.
 * `ripeAt` is the growth a crop needs before it can be harvested.
 */
export const CROP_KINDS = {
  radish: { label: 'Radish', ripeAt: 60, growthRate: 6.0, points: 15 },
  sunflower: { label: 'Sunflower', ripeAt: 100, growthRate: 4.2, points: 25 },
  pumpkin: { label: 'Pumpkin', ripeAt: 100, growthRate: 2.6, points: 50 },
};
export const CROP_KIND_ORDER = ['radish', 'sunflower', 'pumpkin'];

export const CROP = {
  /** Moisture drains this much per second. */
  dryRate: 0.055,
  /** Growth a pest eats from a crop it reaches. */
  pestDamage: 20,
  /** Growth a blight spore eats from the crop it lands on. */
  sporeDamage: 15,
  /** Every 5 harvests in a row raises the multiplier by one, up to this. */
  comboStep: 5,
  maxMultiplier: 4,
};

export const SEEDS_START = 5;
/** A new seed packet arrives this often, in seconds. */
export const SEED_INTERVAL = 12;

export const PEST = {
  speed: 62,
  speedPerDay: 5,
  interval: 8,
  intervalScale: 0.94,
  minInterval: 3.2,
  squashPoints: 5,
};

export const SPORE = {
  speed: 120,
  interval: 5,
  intervalScale: 0.95,
  minInterval: 2.6,
  size: 20,
};

/** How many pests and spores can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 24;

export const PALETTE = {
  backdrop: '#101a12',
  text: '#f4f1e8',
  muted: '#dfe9dc',
  accent: '#8fd6a0',
  danger: '#ff6b6b',
  heart: '#ff5d73',
  heartEmpty: '#3a4157',
  soil: '#4a3220',
  soilDark: '#3a2718',
  soilLine: '#6b4a2e',
  sprout: '#7ed957',
  leaf: '#4caf50',
  stem: '#2e7d32',
  flower: '#ff8fab',
  ripe: '#ff9f43',
  pest: '#8d6e63',
  spore: '#b388eb',
};
