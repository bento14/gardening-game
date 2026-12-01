// Sprout Keeper — the simulation. One fixed step, one seeded generator, no
// dependence on the display: the same seed and the same inputs always give
// the same run. The renderer only reads `state`.

import {
  BED, BEDS, CROP, CROP_KIND_ORDER, CROP_KINDS, DAY_SECONDS, FIELD,
  GARDENER, LIVES, PEST, POOL_SIZE, SEASONS, SEEDS_START, SEED_INTERVAL,
  SPORE, bedCenter,
} from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_HARVEST = 4;
export const EVENT_PLANT = 8;
export const EVENT_SQUASH = 16;
export const EVENT_DAY = 32;

/** Growth bands, from the fraction of the way to ripe: 1 seed, 2 sprout, 3 young, 4 budding, 5 ripe. */
export function stageOf(crop) {
  const kind = CROP_KINDS[crop.kind];
  const f = crop.growth / kind.ripeAt;
  if (f >= 1) return 5;
  if (f >= 0.75) return 4;
  if (f >= 0.5) return 3;
  if (f >= 0.25) return 2;
  return 1;
}

/** True once the crop has grown enough to pick. */
export function isRipe(crop) {
  return crop.growth >= CROP_KINDS[crop.kind].ripeAt;
}

export function makeWorld(seed) {
  let rng = makeRandom(seed);
  const state = {
    seed,
    elapsed: 0,
    score: 0,
    combo: 0,
    multiplier: 1,
    lives: LIVES,
    day: 1,
    season: SEASONS[0],
    gardener: {
      x: FIELD.width / 2 - GARDENER.width / 2,
      y: GARDENER.maxY,
      width: GARDENER.width,
      height: GARDENER.height,
      invulnerable: 0,
      watering: false,
      facing: 1,
    },
    beds: [],
    pests: [],
    spores: [],
    particles: [],
    seeds: SEEDS_START,
    nextKind: 'sunflower',
    harvested: 0,
    seedTimer: SEED_INTERVAL,
    pestTimer: 4,
    sporeTimer: 3,
    shake: 0,
    flashes: 0,
    withered: 0,
    squashed: 0,
  };
  for (let i = 0; i < BEDS; i += 1) state.beds.push({ crop: null });
  for (let i = 0; i < POOL_SIZE; i += 1) {
    state.pests.push({ active: false, x: 0, y: 0, target: 0, speed: 0 });
    state.spores.push({ active: false, x: 0, y: 0, target: 0, speed: 0, drift: 0 });
  }

  function reset(nextSeed) {
    rng = makeRandom(nextSeed === undefined ? seed : nextSeed);
    state.seed = nextSeed === undefined ? seed : nextSeed;
    state.elapsed = 0;
    state.score = 0;
    state.combo = 0;
    state.multiplier = 1;
    state.lives = LIVES;
    state.day = 1;
    state.season = SEASONS[0];
    state.gardener = {
      x: FIELD.width / 2 - GARDENER.width / 2,
      y: GARDENER.maxY,
      width: GARDENER.width,
      height: GARDENER.height,
      invulnerable: 0,
      watering: false,
      facing: 1,
    };
    state.particles = [];
    state.seeds = SEEDS_START;
    state.nextKind = pick(rng, CROP_KIND_ORDER);
    state.harvested = 0;
    state.seedTimer = SEED_INTERVAL;
    state.pestTimer = 4;
    state.sporeTimer = 3;
    state.shake = 0;
    state.flashes = 0;
    state.withered = 0;
    state.squashed = 0;
    for (const bed of state.beds) bed.crop = null;
    for (const p of state.pests) p.active = false;
    for (const s of state.spores) s.active = false;
    // Three crops already growing, one of each kind at a different stage,
    // so the garden never opens on empty soil.
    state.beds[0].crop = { kind: 'radish', growth: 35, moisture: 0.7 };
    state.beds[2].crop = { kind: 'sunflower', growth: 60, moisture: 0.7 };
    state.beds[4].crop = { kind: 'pumpkin', growth: 92, moisture: 0.7 };
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const v = range(rng, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: range(rng, 0.35, 0.7),
        maxLife: 0.7,
        color,
        size: range(rng, 2, 5),
      });
    }
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  /** The bed nearest the gardener, when it is within watering reach. */
  function nearBed() {
    const g = state.gardener;
    const cx = g.x + g.width / 2;
    let best = -1;
    let bestDist = GARDENER.waterReach;
    for (let i = 0; i < BEDS; i += 1) {
      const d = Math.abs(bedCenter(i) - cx);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  /** A crop whose growth fell to zero withers: the bed empties, a heart is lost. */
  function wither(bedIndex, events) {
    const bed = state.beds[bedIndex];
    bed.crop = null;
    state.withered += 1;
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.shake = 0.45;
    burst(bedCenter(bedIndex), FIELD.soilY + 30, '#8d6e63', 14, 180);
    events |= EVENT_HIT;
    if (state.lives <= 0) events |= EVENT_OVER;
    return events;
  }

  /** Advance one fixed step. `input` is {x, y, water, action, mouseX}; returns an event mask. */
  function step(dt, input) {
    let events = EVENT_NONE;
    const g = state.gardener;
    state.elapsed += dt;

    const day = Math.floor(state.elapsed / DAY_SECONDS) + 1;
    if (day !== state.day) {
      state.day = day;
      state.season = SEASONS[Math.floor((day - 1) / 3) % SEASONS.length];
      events |= EVENT_DAY;
    }
    if (g.invulnerable > 0) g.invulnerable -= dt;
    if (state.shake > 0) state.shake -= dt;

    // Walking: keys win; otherwise glide toward the pointer.
    let mx = input.x;
    let my = input.y;
    if (mx === 0 && input.mouseX !== null && input.mouseX !== undefined) {
      const centre = g.x + g.width / 2;
      mx = input.mouseX > centre + 8 ? 1 : input.mouseX < centre - 8 ? -1 : 0;
    }
    g.x = Math.min(FIELD.width - g.width, Math.max(0, g.x + mx * GARDENER.speedX * dt));
    g.y = Math.min(GARDENER.maxY, Math.max(GARDENER.minY, g.y + my * GARDENER.speedY * dt));
    if (mx !== 0) g.facing = mx;

    // Watering: the nearest bed in reach gets soaked.
    g.watering = Boolean(input.water);
    if (input.water) {
      const bedIndex = nearBed();
      if (bedIndex >= 0) {
        const crop = state.beds[bedIndex].crop;
        if (crop) {
          crop.moisture = 1;
          burst(bedCenter(bedIndex), FIELD.soilY + 10, '#7fe7ff', 1, 60);
        }
      }
    }

    // E: harvest a ripe crop, or plant the next seed in an empty bed.
    if (input.action) {
      const bedIndex = nearBed();
      if (bedIndex >= 0) {
        const bed = state.beds[bedIndex];
        if (bed.crop && isRipe(bed.crop)) {
          state.harvested += 1;
          state.combo += 1;
          state.multiplier = Math.min(CROP.maxMultiplier, 1 + Math.floor(state.combo / CROP.comboStep));
          state.score += CROP_KINDS[bed.crop.kind].points * state.multiplier;
          state.seeds += 1;
          burst(bedCenter(bedIndex), FIELD.soilY, '#ff9f43', 14, 200);
          bed.crop = null;
          events |= EVENT_HARVEST;
        } else if (!bed.crop && state.seeds > 0) {
          state.seeds -= 1;
          bed.crop = { kind: state.nextKind, growth: 0, moisture: 0.6 };
          state.nextKind = pick(rng, CROP_KIND_ORDER);
          burst(bedCenter(bedIndex), FIELD.soilY + 20, '#7ed957', 8, 120);
          events |= EVENT_PLANT;
        }
      }
    }

    // Crops grow while their soil is moist; winter grows half as fast.
    const winter = state.season === 'Winter';
    for (const bed of state.beds) {
      if (!bed.crop) continue;
      const kind = CROP_KINDS[bed.crop.kind];
      bed.crop.moisture = Math.max(0, bed.crop.moisture - CROP.dryRate * dt);
      if (bed.crop.moisture > 0.3) {
        bed.crop.growth = Math.min(
          kind.ripeAt,
          bed.crop.growth + kind.growthRate * (winter ? 0.5 : 1) * dt,
        );
      }
    }

    // A seed packet arrives now and then.
    state.seedTimer -= dt;
    if (state.seedTimer <= 0) {
      state.seeds += 1;
      state.seedTimer = SEED_INTERVAL;
    }

    // Pests crawl in from the edges toward a bed with a crop.
    state.pestTimer -= dt;
    if (state.pestTimer <= 0) {
      for (const pest of state.pests) {
        if (pest.active) continue;
        const withCrops = state.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
        pest.target = withCrops.length > 0
          ? withCrops[Math.floor(rng() * withCrops.length)]
          : Math.floor(rng() * BEDS);
        const fromLeft = rng() < 0.5;
        pest.x = fromLeft ? -30 : FIELD.width + 30;
        pest.y = FIELD.soilY + 44;
        pest.speed = PEST.speed + (state.day - 1) * PEST.speedPerDay;
        pest.active = true;
        break;
      }
      const gap = Math.max(PEST.minInterval, PEST.interval * Math.pow(PEST.intervalScale, state.day - 1));
      state.pestTimer = gap * range(rng, 0.8, 1.2);
    }

    // Blight spores drift down onto a random bed.
    state.sporeTimer -= dt;
    if (state.sporeTimer <= 0) {
      for (const spore of state.spores) {
        if (spore.active) continue;
        spore.target = Math.floor(rng() * BEDS);
        spore.x = bedCenter(spore.target) + range(rng, -40, 40);
        spore.y = -SPORE.size;
        spore.speed = SPORE.speed;
        spore.drift = range(rng, -14, 14);
        spore.active = true;
        break;
      }
      const gap = Math.max(SPORE.minInterval, SPORE.interval * Math.pow(SPORE.intervalScale, state.day - 1));
      state.sporeTimer = gap * range(rng, 0.8, 1.2);
    }

    // Pests: crawl, eat, or get squashed underfoot.
    for (const pest of state.pests) {
      if (!pest.active) continue;
      const targetX = bedCenter(pest.target);
      const dir = targetX > pest.x ? 1 : -1;
      pest.x += dir * pest.speed * dt;
      if (Math.abs(pest.x - targetX) < 12) {
        pest.active = false;
        const bed = state.beds[pest.target];
        if (bed.crop) {
          bed.crop.growth -= CROP.pestDamage;
          burst(targetX, FIELD.soilY + 30, '#8d6e63', 10, 150);
          if (bed.crop.growth <= 0) events = wither(pest.target, events);
        }
        continue;
      }
      const gx = g.x + g.width / 2;
      const gy = g.y + g.height / 2;
      if (Math.abs(pest.x - gx) < 42 && Math.abs(pest.y - gy) < 52 && g.invulnerable <= 0) {
        pest.active = false;
        state.squashed += 1;
        state.score += PEST.squashPoints;
        g.invulnerable = GARDENER.invulnerable;
        burst(pest.x, pest.y, '#bcaaa4', 10, 160);
        events |= EVENT_SQUASH;
      }
    }

    // Spores: fall, then blight the bed they land on.
    for (const spore of state.spores) {
      if (!spore.active) continue;
      spore.y += spore.speed * dt;
      spore.x += spore.drift * dt;
      if (spore.y >= FIELD.soilY + 24) {
        spore.active = false;
        const bed = state.beds[spore.target];
        burst(spore.x, FIELD.soilY + 24, '#b388eb', 10, 140);
        if (bed.crop) {
          bed.crop.growth -= CROP.sporeDamage;
          if (bed.crop.growth <= 0) events = wither(spore.target, events);
        }
      }
    }

    // Particles.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
    }

    return events;
  }

  reset(seed);
  return { state, reset, step };
}
