// The sky above Sprout Keeper: every day dawns under one kind of weather,
// and the weather plays along — rain waters thirsty beds for free, a clear
// sky sweetens the harvest, and a gale hurries the beetles. The forecast is
// drawn from the world's seeded random source, so one seed always replays
// the same skies, and a screenshot scene never surprises the camera.
import { seasonOf } from './seasons.js';
import { stageOf } from './crops.js';

// One kind of sky: its face on the HUD, the promise it makes, how wet it
// is (0 dry, 1 light rain, 2 heavy rain), how much it hurries the beetles,
// and how often it waters a bed on its own (seconds between free waterings,
// 0 when the sky never waters).
const SKIES = [
  { kind: 'clear', face: '☀', title: 'Clear skies', hint: 'sun-ripened harvests pay +2', wet: 0, haste: 1, soakEvery: 0 },
  { kind: 'overcast', face: '☁', title: 'Overcast', hint: 'grey light, steady growing', wet: 0, haste: 1, soakEvery: 0 },
  { kind: 'drizzle', face: '🌦', title: 'Drizzle', hint: 'light rain waters the beds', wet: 1, haste: 1, soakEvery: 6 },
  { kind: 'downpour', face: '🌧', title: 'Downpour', hint: 'heavy rain soaks every bed', wet: 2, haste: 1, soakEvery: 3 },
  { kind: 'gale', face: '💨', title: 'Gale', hint: 'wind drives the beetles faster', wet: 0, haste: 1.35, soakEvery: 0 },
];

// How much each season loves each sky: Spring brings the rain, Summer the
// sun, Autumn the grey. Weights, not percentages — the bag decides.
const SKY_WEIGHTS = {
  Spring: { clear: 3, overcast: 3, drizzle: 4, downpour: 2, gale: 1 },
  Summer: { clear: 6, overcast: 2, drizzle: 2, downpour: 0, gale: 1 },
  Autumn: { clear: 2, overcast: 4, drizzle: 3, downpour: 2, gale: 1 },
};

// Draw one sky for a season: fill a bag with each kind repeated by its
// weight, then take one entry at random.
export function drawSky(rng, season) {
  const weights = SKY_WEIGHTS[season] ?? SKY_WEIGHTS.Spring;
  const bag = [];
  for (const sky of SKIES) {
    const repeats = weights[sky.kind] ?? 0;
    for (let n = 0; n < repeats; n++) bag.push(sky);
  }
  return { ...rng.pick(bag) };
}

// The forecast for a day number: the season sets the odds.
export function forecastFor(rng, day) {
  return drawSky(rng, seasonOf(day));
}

// One line for the dawn banner: the sky's face, name and promise.
export function skyBanner(sky) {
  if (!sky) return '';
  return `${sky.face} ${sky.title} — ${sky.hint}`;
}

// The short label the HUD badge shows for today's sky.
export function skyHud(sky) {
  if (!sky) return '';
  return `${sky.face} ${sky.title}`;
}

// The short label for tomorrow's sky, shown under today's.
export function skyNextHud(sky) {
  if (!sky) return '';
  return `Tomorrow: ${sky.face} ${sky.title}`;
}

// How much faster beetles move and spawn under this sky (1 when calm).
export function skyPestHaste(sky) {
  return sky ? sky.haste : 1;
}

// Extra points for a harvest gathered under a clear sky. A second clear
// day in a row doubles the bonus: the sun keeps its promise.
export function skyHarvestBonus(sky, streak) {
  if (!sky || sky.kind !== 'clear') return 0;
  return streak >= 2 ? 4 : 2;
}

// Is the sky raining hard enough to water the garden?
export function skyIsWet(sky) {
  return !!sky && sky.wet > 0;
}

// Seconds between the sky's free waterings (0 when the sky never waters).
export function skySoakEvery(sky) {
  return sky ? sky.soakEvery : 0;
}

// How many beds the rain waters on each tick: one, or two once the rain
// has kept up for a second day in a row.
export function skySoakCount(sky, streak) {
  if (!skyIsWet(sky)) return 0;
  return streak >= 2 ? 2 : 1;
}

// The streak count for a new day: one more when the sky holds, back to
// one when it changes.
export function skyStreakFor(kind, prevKind, prevStreak) {
  if (prevKind && prevKind === kind) return prevStreak + 1;
  return 1;
}

// A wet morning leaves every bed damp: the soil holds water like a fresh
// watering, so the night's growth carries further.
export function dampenBeds(world) {
  for (const bed of world.beds) bed.moisture = 2;
}

// Rain's slow work: one thirsty bed, picked at random, drinks a watering
// from the sky — droplets, a small popup, and the soil stays wet.
export function soakOneBed(world) {
  const thirsty = world.beds.filter(
    (bed) => bed.crop && !bed.crop.withered && stageOf(bed.crop) !== 'ripe',
  );
  if (thirsty.length === 0) return;
  const bed = world.rng.pick(thirsty);
  const watered = bed.crop.water + 1;
  bed.crop.water = watered > bed.crop.def.waterings ? bed.crop.def.waterings : watered;
  bed.moisture = Math.min(2, bed.moisture + 2);
  const nowRipe = bed.crop.water >= bed.crop.def.waterings;
  if (nowRipe && bed.crop.ripeAt === null) bed.crop.ripeAt = world.time;
  world.burst(bed.x, bed.y - 18, 'drop', 5);
  world.popup(bed.x, bed.y - 34, `Rain waters the ${bed.crop.def.name}`, '#a9c8ff');
}

// Dawn's rainy gift: when the morning sky is wet, a stray seedling
// volunteers in the morning grant — one extra of the bonus seed.
export function skyDawnGrant(sky, grant, bonusSeed) {
  if (!skyIsWet(sky)) return;
  grant[bonusSeed] = (grant[bonusSeed] ?? 0) + 1;
}

// The sky's per-frame work, called from the world's update: while it rains,
// a clock counts down to the next free watering, then resets to the sky's
// own rhythm — a drizzle now and then, a downpour twice as often.
export function updateSky(world, dt) {
  const sky = world.weather;
  if (!skyIsWet(sky)) return;
  world.skyClock -= dt;
  if (world.skyClock > 0) return;
  world.skyClock = sky.soakEvery;
  const count = skySoakCount(sky, world.skyStreak);
  for (let n = 0; n < count; n++) soakOneBed(world);
}

// Where the rain is falling right now: count streaks, each keeping its own
// lane across the sky while its height cycles as it falls, so a replay of
// a seed shows the same rain in the same place. The slant leans the drops
// sideways — a gale blows them over further than a drizzle.
export function skyRainDrops(time, count, width, height, slant) {
  const drops = [];
  for (let i = 0; i < count; i++) {
    const lane = (i * 263 + 41) % width;
    const fall = (i * 197 + time * 460) % height;
    drops.push({ x: lane, y: fall, lean: slant });
  }
  return drops;
}

// A gale's lightning: a brief flash early in a seven-second cycle, then
// darkness again. The renderer only asks during a gale.
export function skyLightningAt(time) {
  const cycle = time % 7;
  if (cycle < 0.12) return 0.22;
  if (cycle < 0.26) return 0.09;
  return 0;
}
