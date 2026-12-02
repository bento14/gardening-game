// The three deterministic screenshot scenes behind ?shot=start|play|end&seed=N.
// Each scene replays the real rules with a seeded RNG, so the same seed always
// gives the same frame. The play and end scenes fast-forward the simulation
// instead of waiting in real time: the state on screen is exactly what the
// autopilot reached by playing. The autopilot plays to keep the garden full
// of growing crops — it waters before it plants, and it only picks a ripe
// crop once another is ready behind it.
import { CROP_ORDER, stageOf } from './crops.js';
import { seedPrice } from './market.js';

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
// wateringsSincePlant paces sowing against watering: after the first fill,
// one new seed per three waterings, so the garden is watered as fast as it
// is sown and never fills with seeds nobody waters.
let lastPlantAt = -99;
let lastWaterAt = -99;
let plantCount = 0;
let wateringsSincePlant = 99;

// The busy autopilot: defend crops from chewing beetles, harvest ripe crops,
// plant the empty beds first — a full garden beats a bare one — then water
// what is thirsty, and buy more seeds when the pouches run dry.
// Exported for the local sweep tool, which samples the stage mix over time.
export function autopilotPlay(world) {
  const g = world.gardener;
  // A beetle at a planted crop is about to chew it: chase it off first.
  const threat = world.pests.find((p) =>
    world.beds.some((b) => b.crop && !b.crop.withered && dist(p.x, p.y, b.x, b.y) < 90),
  );
  if (threat) {
    workPest(world, threat);
    return;
  }
  const ripeBeds = world.beds.filter(
    (b) => b.crop && !b.crop.withered && stageOf(b.crop) === 'ripe',
  );
  // Harvest only when the garden can spare it: three ripe at once, or one
  // that has stood ripe a while. A full garden beats a bare one — and a
  // couple of ripe crops standing makes the garden read as ready.
  const ripe =
    ripeBeds.length >= 3
      ? nearestOf(world, ripeBeds)
      : ripeBeds.find((b) => world.time - (b.crop.ripeAt ?? 0) > 15);
  if (ripe) {
    workBed(world, ripe, 'harvest');
    return;
  }
  // Out of seeds entirely: spend the harvest coins at the market.
  const totalSeeds = CROP_ORDER.reduce((n, t) => n + world.seeds[t], 0);
  if (totalSeeds === 0) {
    const affordable = CROP_ORDER.find((t) => world.coins >= seedPrice(t));
    if (affordable) {
      world.selected = affordable;
      world.buySelectedSeeds();
    }
    return;
  }
  // Sow a new seed: freely while the garden is mostly bare, then one seed
  // per two waterings once it is growing, so sowing never outruns watering.
  const emptyBeds = world.beds.filter((b) => !b.crop);
  const thirstyNow = world.beds.filter(
    (b) => b.crop && !b.crop.withered && stageOf(b.crop) !== 'ripe',
  );
  if (
    emptyBeds.length > 0 &&
    (emptyBeds.length >= 8 || thirstyNow.length === 0 || wateringsSincePlant >= 2)
  ) {
    const bed = nearestOf(world, emptyBeds);
    const wanted = CROP_ORDER[plantCount % CROP_ORDER.length];
    world.selected = world.seeds[wanted] > 0 ? wanted : CROP_ORDER.find((t) => world.seeds[t] > 0) ?? 'radish';
    // Walk to the bed and wait there; plant once the pacing gap has passed.
    g.tx = bed.x;
    g.ty = bed.y + 30;
    if (dist(g.x, g.y, bed.x, bed.y) < 90 && world.time - lastPlantAt >= 1.0) {
      if (world.plantAt(bed)) {
        lastPlantAt = world.time;
        plantCount++;
        wateringsSincePlant = 0;
      }
    }
    return;
  }
  const thirsty = thirstyNow;
  if (thirsty.length > 0) {
    // Water the thirstiest crop first — the one with the fewest waterings,
    // nearest on a tie — so the whole garden advances together instead of
    // one bed racing to ripe while the rest sit as seeds.
    let bed = thirsty[0];
    for (const b of thirsty) {
      if (
        b.crop.water < bed.crop.water ||
        (b.crop.water === bed.crop.water &&
          dist(g.x, g.y, b.x, b.y) < dist(g.x, g.y, bed.x, bed.y))
      ) {
        bed = b;
      }
    }
    // Walk to the crop and water it once, then come back later: a watering
    // takes a moment, like a real player raising the can.
    g.tx = bed.x;
    g.ty = bed.y + 30;
    if (dist(g.x, g.y, bed.x, bed.y) < 90 && world.time - lastWaterAt >= 0.35) {
      if (world.waterBed(bed)) {
        lastWaterAt = world.time;
        wateringsSincePlant++;
      }
    }
    return;
  }
  // Nothing to do: stroll to the middle of the garden.
  g.tx = 640;
  g.ty = 330;
}

// The bed nearest the gardener, among a list.
function nearestOf(world, beds) {
  const g = world.gardener;
  let best = beds[0];
  let bestD = Infinity;
  for (const bed of beds) {
    const d = dist(g.x, g.y, bed.x, bed.y);
    if (d < bestD) {
      bestD = d;
      best = bed;
    }
  }
  return best;
}

export function fastForward(world, seconds, drive, stopWhen) {
  const input = { left: false, right: false, up: false, down: false, pending: null };
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (stopWhen && stopWhen(world)) break;
    drive(world);
    world.update(STEP, input);
    if (world.state === 'over') break;
  }
}

// Pose the gardener mid-watering beside a growing crop, can tilted and
// droplets in the air, so the frame shows the watering can at work.
function poseWatering(world) {
  const bed = world.beds.find(
    (b) => b.crop && !b.crop.withered && stageOf(b.crop) !== 'ripe',
  );
  if (!bed) return;
  const g = world.gardener;
  g.x = bed.x - 70;
  g.y = bed.y + 30;
  g.tx = g.x;
  g.ty = g.y;
  g.facing = 1;
  g.canTilt = 0.5;
  world.burst(bed.x - 10, bed.y - 20, 'drop', 7);
}

// Run one shot scene on a fresh world. Returns nothing; the caller renders.
export function runShot(world, mode) {
  lastPlantAt = -99;
  lastWaterAt = -99;
  plantCount = 0;
  wateringsSincePlant = 99;
  if (mode === 'start') {
    world.reset(true);
    world.compactTitle = true;
    // The gardener, mid-garden with the can raised beside a growing sunflower.
    const bed = world.bedAt(2, 1);
    const g = world.gardener;
    g.x = bed.x - 70;
    g.y = bed.y + 30;
    g.tx = g.x;
    g.ty = g.y;
    g.facing = 1;
    g.canTilt = 0.5;
    world.burst(bed.x - 10, bed.y - 20, 'drop', 7);
    world.spawnPest();
    world.spawnPest();
    world.popups = [];
    return;
  }
  world.reset(false);
  world.start();
  if (mode === 'play') {
    fastForward(world, 130, autopilotPlay);
    world.popups = [];
    poseWatering(world);
  } else if (mode === 'end') {
    world.endMode = true;
    fastForward(world, 1200, autopilotPlay, (w) => w.state === 'over');
    world.popups = [];
  }
}
