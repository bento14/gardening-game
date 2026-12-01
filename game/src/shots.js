// The three deterministic screenshot scenes behind ?shot=start|play|end&seed=N.
// Each scene replays the real rules with a seeded RNG, so the same seed always
// gives the same frame. The play and end scenes fast-forward the simulation
// instead of waiting in real time: the state on screen is exactly what the
// autopilot reached by playing.
import { CROP_ORDER } from './crops.js';
import { stageOf } from './crops.js';

const STEP = 1 / 60;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Drive the gardener toward a bed, then do the action once close enough.
function workBed(world, bed, action) {
  const g = world.gardener;
  g.tx = bed.x;
  g.ty = bed.y + 30;
  if (dist(g.x, g.y, bed.x, bed.y) < 90) {
    if (action === 'plant') world.plantAt(bed);
    else if (action === 'water') world.waterBed(bed);
    else if (action === 'harvest') world.harvestBed(bed);
  }
}

// Drive the gardener toward a pest, then squash it once close enough.
function workPest(world, pest) {
  const g = world.gardener;
  g.tx = pest.x;
  g.ty = pest.y;
  if (dist(g.x, g.y, pest.x, pest.y) < 40) world.squashPest(pest);
}

// When the autopilot last planted and last watered: it paces itself so the
// garden stays full of growing crops instead of being harvested bare, and so
// watering takes real time — one watering per visit, not one per frame.
// plantCount rotates the planting across the beds so every crop gets a turn.
let lastPlantAt = -99;
let lastWaterAt = -99;
let plantCount = 0;

// The busy autopilot: defend crops from chewing beetles, harvest ripe crops,
// water thirsty ones, plant the rest.
function autopilotPlay(world) {
  const g = world.gardener;
  // A beetle at a planted crop is about to chew it: chase it off first.
  const threat = world.pests.find((p) =>
    world.beds.some((b) => b.crop && !b.crop.withered && dist(p.x, p.y, b.x, b.y) < 130),
  );
  if (threat) {
    workPest(world, threat);
    return;
  }
  const ripe = world.beds.find(
    (b) =>
      b.crop &&
      !b.crop.withered &&
      stageOf(b.crop) === 'ripe' &&
      // Let a ripe crop stand a few seconds before picking it, so the garden
      // is never harvested bare the moment something ripens.
      world.time - (b.crop.ripeAt ?? 0) > 5,
  );
  if (ripe) {
    workBed(world, ripe, 'harvest');
    return;
  }
  const thirsty = world.beds.find(
    (b) => b.crop && !b.crop.withered && stageOf(b.crop) !== 'ripe',
  );
  if (thirsty) {
    // Walk to the crop and water it once, then come back later: a watering
    // takes a moment, like a real player raising the can.
    g.tx = thirsty.x;
    g.ty = thirsty.y + 30;
    if (dist(g.x, g.y, thirsty.x, thirsty.y) < 90 && world.time - lastWaterAt >= 1.2) {
      if (world.waterBed(thirsty)) lastWaterAt = world.time;
    }
    return;
  }
  const emptyBeds = world.beds.filter((b) => !b.crop);
  if (emptyBeds.length > 0) {
    // Rotate across the empty beds so the garden grows a mix, not one crop.
    const bed = emptyBeds[plantCount % emptyBeds.length];
    const idx = world.beds.indexOf(bed);
    const wanted = CROP_ORDER[idx % CROP_ORDER.length];
    world.selected = world.seeds[wanted] > 0 ? wanted : CROP_ORDER.find((t) => world.seeds[t] > 0) ?? 'radish';
    // Walk to the bed and wait there; plant once the pacing gap has passed.
    g.tx = bed.x;
    g.ty = bed.y + 30;
    if (dist(g.x, g.y, bed.x, bed.y) < 90 && world.time - lastPlantAt >= 3.5) {
      if (world.plantAt(bed)) {
        lastPlantAt = world.time;
        plantCount++;
      }
    }
    return;
  }
  // Nothing to do: stroll to the middle of the garden.
  g.tx = 640;
  g.ty = 330;
}

// The lazy autopilot: stand still and let the beetles come.
function autopilotLazy(world) {
  world.gardener.tx = world.gardener.x;
  world.gardener.ty = world.gardener.y;
}

function fastForward(world, seconds, drive, stopWhen) {
  const input = { left: false, right: false, up: false, down: false, pending: null };
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (stopWhen && stopWhen(world)) break;
    drive(world);
    world.update(STEP, input);
    if (world.state === 'over') break;
  }
}

// Run one shot scene on a fresh world. Returns nothing; the caller renders.
export function runShot(world, mode) {
  lastPlantAt = -99;
  lastWaterAt = -99;
  plantCount = 0;
  if (mode === 'start') {
    world.reset(true);
    return;
  }
  world.reset(false);
  world.start();
  if (mode === 'play') {
    fastForward(world, 26, autopilotPlay);
  } else if (mode === 'end') {
    world.endMode = true;
    fastForward(world, 900, autopilotLazy, (w) => w.state === 'over');
  }
}
