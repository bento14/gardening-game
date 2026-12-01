// The garden's state and rules: beds, crops, the gardener, beetles, days and
// seasons, scoring and hearts. Rendering lives in render.js; input in main.js;
// deterministic replays in shots.js. Nothing here touches the DOM or the clock:
// time only advances through update(dt).
import { CROPS, CROP_ORDER, newCrop, stageOf } from './crops.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DAY_SECONDS = 40;
export const TOTAL_DAYS = 5;
export const COLS = 5;
export const ROWS = 4;
export const REACH = 130; // How close the gardener must be to work a bed.
export const SEASONS = ['Spring', 'Spring', 'Summer', 'Summer', 'Autumn'];
export const PLOT = { x: 150, y: 104, w: 980, h: 492 };

// Bed geometry, derived from the plot so render and logic agree.
export const BED_W = 176;
export const BED_H = 104;
export const GAP_X = 20;
export const GAP_Y = 14;
const GRID_W = COLS * BED_W + (COLS - 1) * GAP_X;
const GRID_H = ROWS * BED_H + (ROWS - 1) * GAP_Y;
const GRID_X = PLOT.x + (PLOT.w - GRID_W) / 2;
const GRID_Y = PLOT.y + (PLOT.h - GRID_H) / 2;

export function bedCenter(col, row) {
  return {
    x: GRID_X + col * (BED_W + GAP_X) + BED_W / 2,
    y: GRID_Y + row * (BED_H + GAP_Y) + BED_H / 2,
  };
}

export function seasonOf(day) {
  return SEASONS[Math.max(1, Math.min(TOTAL_DAYS, day)) - 1];
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset(false);
  }

  reset(demo) {
    this.state = 'title'; // title | playing | over
    this.time = 0;
    this.day = 1;
    this.dayTime = 0;
    this.score = 0;
    this.hearts = 3;
    this.seeds = { radish: 8, sunflower: 6, pumpkin: 4 };
    this.selected = 'radish';
    this.nextSeed = this.drawBonusSeed();
    this.beds = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const c = bedCenter(col, row);
        this.beds.push({ col, row, x: c.x, y: c.y, crop: null });
      }
    }
    this.gardener = {
      x: VIEW_W / 2,
      y: 592,
      tx: VIEW_W / 2,
      ty: 592,
      speed: 235,
      moving: false,
      facing: 1,
      blink: 0,
      canTilt: 0,
      walkPhase: 0,
    };
    this.pests = [];
    this.spawnTimer = 4;
    this.popups = [];
    this.banner = null;
    this.bannerT = 0;
    this.overReason = '';
    this.dayReached = 1;
    this.endMode = false; // Lazy autopilot: pests come faster, for the end shot.
    this.harvests = 0;
    this.squashes = 0;
    if (demo) this.plantDemoGarden();
  }

  // A show garden behind the title screen: every crop at a different stage.
  plantDemoGarden() {
    const demo = [
      [0, 0, 'radish', 2],
      [1, 0, 'sunflower', 2],
      [2, 0, 'pumpkin', 4],
      [3, 0, 'radish', 1],
      [4, 0, 'sunflower', 3],
      [0, 1, 'pumpkin', 2],
      [1, 1, 'radish', 0],
      [2, 1, 'sunflower', 1],
      [3, 1, 'pumpkin', 5],
      [4, 1, 'radish', 2],
      [0, 2, 'sunflower', 0],
      [1, 2, 'pumpkin', 1],
      [2, 2, 'radish', 2],
      [4, 2, 'sunflower', 2],
      [1, 3, 'pumpkin', 3],
      [3, 3, 'sunflower', 3],
    ];
    for (const [col, row, type, water] of demo) {
      const bed = this.bedAt(col, row);
      if (!bed) continue;
      bed.crop = newCrop(type);
      bed.crop.water = water;
    }
  }

  drawBonusSeed() {
    return this.rng.pick(CROP_ORDER);
  }

  bedAt(col, row) {
    return this.beds.find((b) => b.col === col && b.row === row) ?? null;
  }

  bedAtPoint(x, y) {
    return (
      this.beds.find(
        (b) => Math.abs(x - b.x) <= BED_W / 2 && Math.abs(y - b.y) <= BED_H / 2,
      ) ?? null
    );
  }

  nearestBed(x, y, want) {
    let best = null;
    let bestD = Infinity;
    for (const bed of this.beds) {
      if (want && !want(bed)) continue;
      const d = dist(x, y, bed.x, bed.y);
      if (d < bestD) {
        bestD = d;
        best = bed;
      }
    }
    return best && bestD <= REACH ? best : null;
  }

  start() {
    // A real game starts from bare soil: clear the title screen's demo garden.
    for (const bed of this.beds) bed.crop = null;
    this.seeds = { radish: 8, sunflower: 6, pumpkin: 4 };
    this.state = 'playing';
    this.day = 1;
    this.dayTime = 0;
    this.score = 0;
    this.hearts = 3;
    this.pests = [];
    this.popups = [];
    this.spawnTimer = 4;
    this.showBanner(`Spring — Day 1`);
  }

  showBanner(text) {
    this.banner = text;
    this.bannerT = 2.6;
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color: color ?? '#ffffff', t: 0 });
  }

  addScore(n, x, y) {
    this.score += n;
    if (x !== undefined) this.popup(x, y, `+${n}`, '#ffe066');
  }

  selectSeed(type) {
    if (CROPS[type]) this.selected = type;
  }

  // Plant the selected seed in a bed the gardener can reach. Returns true on success.
  plantAt(bed) {
    if (!bed || bed.crop) return false;
    if (this.seeds[this.selected] <= 0) return false;
    if (dist(this.gardener.x, this.gardener.y, bed.x, bed.y) > REACH) return false;
    bed.crop = newCrop(this.selected);
    this.seeds[this.selected]--;
    this.gardener.canTilt = 0.35;
    this.popup(bed.x, bed.y - 30, CROPS[this.selected].name, '#cfe8b0');
    return true;
  }

  // Water the nearest planted crop that still needs water. Returns true on success.
  waterNearest() {
    const bed = this.nearestBed(this.gardener.x, this.gardener.y, (b) =>
      b.crop && !b.crop.withered && stageOf(b.crop) !== 'ripe',
    );
    if (!bed) return false;
    bed.crop.water = Math.min(bed.crop.water + 1, bed.crop.def.waterings);
    if (bed.crop.water >= bed.crop.def.waterings && bed.crop.ripeAt === null) {
      bed.crop.ripeAt = this.time;
    }
    this.gardener.canTilt = 0.5;
    this.addScore(1, bed.x, bed.y - 34);
    return true;
  }

  // Water one specific bed (mouse click). Returns true on success.
  waterBed(bed) {
    if (!bed || !bed.crop || bed.crop.withered || stageOf(bed.crop) === 'ripe') return false;
    if (dist(this.gardener.x, this.gardener.y, bed.x, bed.y) > REACH) return false;
    bed.crop.water = Math.min(bed.crop.water + 1, bed.crop.def.waterings);
    if (bed.crop.water >= bed.crop.def.waterings && bed.crop.ripeAt === null) {
      bed.crop.ripeAt = this.time;
    }
    this.gardener.canTilt = 0.5;
    this.addScore(1, bed.x, bed.y - 34);
    return true;
  }

  harvestBed(bed) {
    if (!bed || !bed.crop || bed.crop.withered || stageOf(bed.crop) !== 'ripe') return false;
    if (dist(this.gardener.x, this.gardener.y, bed.x, bed.y) > REACH + 20) return false;
    const pts = bed.crop.def.points;
    this.addScore(pts, bed.x, bed.y - 40);
    this.popup(bed.x, bed.y - 62, bed.crop.def.name, '#ffe066');
    bed.crop = null;
    this.harvests++;
    return true;
  }

  // Harvest the nearest ripe crop in reach. Returns true on success.
  harvestNearest() {
    const bed = this.nearestBed(this.gardener.x, this.gardener.y, (b) =>
      b.crop && !b.crop.withered && stageOf(b.crop) === 'ripe',
    );
    return bed ? this.harvestBed(bed) : false;
  }

  squashPest(pest) {
    const i = this.pests.indexOf(pest);
    if (i < 0) return false;
    this.pests.splice(i, 1);
    this.squashes++;
    this.gardener.blink = 2.5;
    this.addScore(5, pest.x, pest.y - 16);
    this.popup(pest.x, pest.y - 34, 'Squashed!', '#ffb3b3');
    return true;
  }

  loseHeart(reason) {
    this.hearts--;
    this.dayReached = this.day;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.gameOver(reason);
    }
  }

  gameOver(reason) {
    this.state = 'over';
    this.overReason = reason;
    this.dayReached = this.day;
    this.pests = [];
  }

  // Dawn: fresh pests are gone, fresh seeds arrive, and the season moves on.
  dawn() {
    this.pests = [];
    this.day++;
    this.dayTime = 0;
    this.spawnTimer = 4;
    const grant = { radish: 4, sunflower: 3, pumpkin: 2 };
    grant[this.nextSeed] += 1;
    for (const key of CROP_ORDER) this.seeds[key] += grant[key];
    this.nextSeed = this.drawBonusSeed();
    this.addScore(10);
    this.showBanner(`${seasonOf(this.day)} — Day ${this.day}`);
  }

  spawnPest() {
    const edge = this.rng.int(4);
    let x;
    let y;
    if (edge === 0) {
      x = this.rng.range(PLOT.x, PLOT.x + PLOT.w);
      y = PLOT.y + 6;
    } else if (edge === 1) {
      x = this.rng.range(PLOT.x, PLOT.x + PLOT.w);
      y = PLOT.y + PLOT.h - 6;
    } else if (edge === 2) {
      x = PLOT.x + 6;
      y = this.rng.range(PLOT.y, PLOT.y + PLOT.h);
    } else {
      x = PLOT.x + PLOT.w - 6;
      y = this.rng.range(PLOT.y, PLOT.y + PLOT.h);
    }
    this.pests.push({
      x,
      y,
      speed: 52 + this.day * 6,
      chew: 0,
      target: null,
      wobble: this.rng.range(0, Math.PI * 2),
    });
  }

  // A beetle's target: the nearest living crop, or the gardener when the beds are bare.
  pestTarget(pest) {
    let best = null;
    let bestD = Infinity;
    for (const bed of this.beds) {
      if (!bed.crop || bed.crop.withered) continue;
      const d = dist(pest.x, pest.y, bed.x, bed.y);
      if (d < bestD) {
        bestD = d;
        best = bed;
      }
    }
    return best;
  }

  updatePest(pest, dt) {
    const g = this.gardener;
    const bed = this.pestTarget(pest);
    let tx;
    let ty;
    if (bed) {
      tx = bed.x;
      ty = bed.y;
    } else {
      tx = g.x;
      ty = g.y;
    }
    const d = dist(pest.x, pest.y, tx, ty);
    const wob = Math.sin(this.time * 3 + pest.wobble) * 0.4;
    if (d > 26) {
      const step = (pest.speed * dt) / d;
      pest.x += (tx - pest.x) * step + Math.cos(wob) * 6 * dt;
      pest.y += (ty - pest.y) * step + Math.sin(wob) * 6 * dt;
    } else if (bed) {
      // Chewing a crop: three chews and it withers, costing a heart.
      pest.chew += dt;
      if (pest.chew >= 1.8) {
        pest.chew = 0;
        bed.crop.damage++;
        this.popup(bed.x, bed.y - 30, 'Chomp!', '#ff9d9d');
        if (bed.crop.damage >= 3) {
          bed.crop.withered = true;
          this.popup(bed.x, bed.y - 52, 'Withered!', '#d8b48f');
          this.loseHeart('wither');
          this.pests.splice(this.pests.indexOf(pest), 1);
          return;
        }
      }
    }
    // Touching the gardener: a moving gardener squashes the beetle; a still
    // one gets bitten. While blinking, every touch is a free squash.
    const gd = dist(pest.x, pest.y, g.x, g.y);
    if (gd < 30) {
      if (g.blink > 0 || g.moving) {
        this.squashPest(pest);
      } else {
        this.pests.splice(this.pests.indexOf(pest), 1);
        g.blink = 3;
        this.loseHeart('bite');
      }
    }
  }

  update(dt, input) {
    this.time += dt;
    for (const p of this.popups) p.t += dt;
    this.popups = this.popups.filter((p) => p.t < 1.1);
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.state !== 'playing') return;

    const g = this.gardener;
    if (g.blink > 0) g.blink -= dt;
    if (g.canTilt > 0) g.canTilt -= dt;

    // Movement: arrow/WASD keys, or walking toward a click target.
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      g.x += (mx / len) * g.speed * dt;
      g.y += (my / len) * g.speed * dt;
      g.facing = mx !== 0 ? Math.sign(mx) : g.facing;
      g.moving = true;
      g.walkPhase += dt * 10;
      g.tx = g.x;
      g.ty = g.y;
    } else if (dist(g.x, g.y, g.tx, g.ty) > 6) {
      const d = dist(g.x, g.y, g.tx, g.ty);
      const step = Math.min(g.speed * dt, d);
      g.x += ((g.tx - g.x) / d) * step;
      g.y += ((g.ty - g.y) / d) * step;
      g.facing = g.tx > g.x ? 1 : g.tx < g.x ? -1 : g.facing;
      g.moving = true;
      g.walkPhase += dt * 10;
    } else {
      g.moving = false;
    }
    g.x = Math.max(PLOT.x + 14, Math.min(PLOT.x + PLOT.w - 14, g.x));
    g.y = Math.max(PLOT.y + 14, Math.min(PLOT.y + PLOT.h - 6, g.y));

    // A pending click action fires once the gardener arrives.
    if (input.pending) {
      const p = input.pending;
      const target = p.bed ?? p.pest;
      if (target && dist(g.x, g.y, target.x, target.y) < 56) {
        input.pending = null;
        if (p.kind === 'plant') this.plantAt(p.bed);
        else if (p.kind === 'water') this.waterBed(p.bed);
        else if (p.kind === 'harvest') this.harvestBed(p.bed);
        else if (p.kind === 'squash') this.squashPest(p.pest);
      } else if (!target) {
        input.pending = null;
      }
    }

    // Walking over a ripe crop harvests it (nearly standing on it).
    for (const bed of this.beds) {
      if (bed.crop && !bed.crop.withered && stageOf(bed.crop) === 'ripe') {
        if (dist(g.x, g.y, bed.x, bed.y) < 24) this.harvestBed(bed);
      }
    }

    // Pests.
    this.spawnTimer -= dt;
    const interval = this.endMode ? 2.2 : Math.max(2.6, 4.6 - this.day * 0.5);
    if (this.spawnTimer <= 0) {
      this.spawnTimer = interval;
      this.spawnPest();
    }
    for (const pest of this.pests.slice()) {
      if (this.state !== 'playing') break;
      this.updatePest(pest, dt);
    }

    // The day clock.
    this.dayTime += dt;
    if (this.dayTime >= DAY_SECONDS) {
      if (this.day >= TOTAL_DAYS) {
        this.gameOver('season');
      } else {
        this.dawn();
      }
    }
  }
}
