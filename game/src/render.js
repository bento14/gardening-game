// Sprout Keeper — everything the player sees, drawn on one canvas.
// The playfield is a fixed 1280x720 logical area; the canvas scales to fit
// the window, so the game looks the same at any window size.

import {
  BED, BEDS, CROP_KINDS, FIELD, GARDENER, LIVES, PALETTE, bedCenter,
} from './config.js';
import { isRipe, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

/** Sky and hill colours per season. */
const SEASON_SKY = {
  Spring: ['#2e7d5b', '#79bfa0'],
  Summer: ['#2568a0', '#6fb7dd'],
  Autumn: ['#a35a24', '#dd9455'],
  Winter: ['#54687e', '#93a9bc'],
};
const SEASON_HILL = {
  Spring: '#4c9a6c',
  Summer: '#3f8f4f',
  Autumn: '#b5722e',
  Winter: '#7d8ea0',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 3, 4, 3);
  ctx.bezierCurveTo(6, 3, 8, 5, 8, 6);
  ctx.bezierCurveTo(8, 5, 10, 3, 12, 3);
  ctx.bezierCurveTo(16, 3, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx, x, y, angle, len) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.leaf;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The ripe fruit or flower of each crop kind, drawn at (0, -h) on the stem. */
function drawRipeCrop(ctx, kind, h, t, x) {
  if (kind === 'radish') {
    // A red bulb half out of the soil, with a green top.
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.ellipse(0, -10, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.ellipse(-4, -12, 3, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    drawLeaf(ctx, 0, -h - 2, -0.6, 18);
    drawLeaf(ctx, 0, -h - 2, 0.6, 18);
    return;
  }
  if (kind === 'sunflower') {
    // A yellow flower head with a brown centre.
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, -h - 8 + Math.sin(a) * 14, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7b4a21';
    ctx.beginPath();
    ctx.arc(0, -h - 8, 11, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Pumpkin: a glowing orange fruit with a sparkle.
  const glow = ctx.createRadialGradient(0, -14, 2, 0, -14, 34);
  glow.addColorStop(0, 'rgba(255, 159, 67, 0.5)');
  glow.addColorStop(1, 'rgba(255, 159, 67, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -14, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ripe;
  ctx.beginPath();
  ctx.ellipse(0, -12, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d97b1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(3, -18, 0, -10);
  ctx.quadraticCurveTo(-3, -18, 0, -26);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  const tw = 0.5 + 0.5 * Math.sin(t * 4 + x);
  ctx.globalAlpha = tw;
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 16, -30);
  ctx.globalAlpha = 1;
}

/** One crop at its growth stage, rooted at (x, soilY). */
function drawCrop(ctx, x, soilY, crop, t) {
  const stage = stageOf(crop);
  const sway = Math.sin(t * 1.6 + x * 0.05) * 0.06;
  if (stage === 1) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8d8a0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(x + dx, soilY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const h = stage === 2 ? 20 : stage === 3 ? 36 : stage === 4 ? 48 : 52;
  ctx.save();
  ctx.translate(x, soilY);
  ctx.rotate(sway);
  // Stem.
  ctx.strokeStyle = PALETTE.stem;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -h * 0.6, 0, -h);
  ctx.stroke();
  if (stage === 2) {
    drawLeaf(ctx, 0, -h * 0.55, -0.7, 16);
    drawLeaf(ctx, 0, -h * 0.55, 0.7, 16);
  } else {
    drawLeaf(ctx, 0, -h * 0.35, -0.8, 22);
    drawLeaf(ctx, 0, -h * 0.5, 0.8, 22);
    drawLeaf(ctx, 0, -h * 0.7, -0.5, 18);
    drawLeaf(ctx, 0, -h * 0.7, 0.5, 18);
  }
  if (stage === 4) {
    // A bud about to open.
    ctx.fillStyle = PALETTE.flower;
    ctx.beginPath();
    ctx.arc(0, -h - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -h - 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 5) drawRipeCrop(ctx, crop.kind, h, t, x);
  ctx.restore();
}

function drawGardener(ctx, state, t) {
  const g = state.gardener;
  if (g.invulnerable > 0 && Math.floor(t * 12) % 2 === 0) return; // blink while invulnerable
  const cx = g.x + g.width / 2;
  const feet = g.y + g.height;
  const bob = Math.sin(t * 6) * 1.5;
  ctx.save();
  ctx.translate(cx, feet + bob);
  ctx.scale(g.facing, 1);
  // Legs.
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(-10, 0);
  ctx.moveTo(8, -26);
  ctx.lineTo(10, 0);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#3f6fb5';
  roundRect(ctx, -16, -58, 32, 34, 8);
  ctx.fill();
  // Shirt sleeves and arms; the right arm holds the watering can.
  ctx.strokeStyle = '#e8e0c8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.lineTo(-24, -34);
  ctx.moveTo(14, -52);
  ctx.lineTo(26, -36);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -66, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -74, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -76, 11, Math.PI, 0);
  ctx.fill();
  // Watering can in hand.
  ctx.fillStyle = '#7fb3d5';
  roundRect(ctx, 20, -44, 22, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a8aa8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(42, -40);
  ctx.lineTo(54, -30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -44);
  ctx.quadraticCurveTo(12, -40, 16, -30);
  ctx.stroke();
  // Droplets while watering.
  if (g.watering) {
    ctx.fillStyle = '#7fe7ff';
    for (let i = 0; i < 5; i += 1) {
      const fall = ((t * 90 + i * 14) % 56);
      ctx.beginPath();
      ctx.arc(56 + i * 3, -26 + fall, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPest(ctx, pest, t) {
  const wiggle = Math.sin(t * 10 + pest.x * 0.1) * 2;
  ctx.save();
  ctx.translate(pest.x, pest.y + wiggle);
  ctx.fillStyle = PALETTE.pest;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(13, -2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 2;
  for (const dy of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(-4, dy * 0.7);
    ctx.lineTo(-12, dy - 6);
    ctx.moveTo(4, dy * 0.7);
    ctx.lineTo(12, dy - 6);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5d4037';
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(20, -12, 24, -10);
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(18, -13, 14, -14);
  ctx.stroke();
  ctx.restore();
}

function drawSpore(ctx, spore, t) {
  const pulse = 1 + Math.sin(t * 6 + spore.x) * 0.12;
  ctx.save();
  ctx.translate(spore.x, spore.y);
  ctx.scale(pulse, pulse);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
  glow.addColorStop(0, 'rgba(179, 136, 235, 0.55)');
  glow.addColorStop(1, 'rgba(179, 136, 235, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.spore;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7e57c2';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.textBaseline = 'alphabetic';
  // Garden hearts, top left.
  for (let i = 0; i < LIVES; i += 1) {
    drawHeart(ctx, 28 + i * 34, 26, 22, i < state.lives);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GARDEN', 28, 62);

  // Score, top centre.
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score), FIELD.width / 2, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 74);
  if (state.combo >= 2) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.multiplier}  ·  ${state.combo} harvests in a row`, FIELD.width / 2, 100);
  }

  // Season calendar, top right: season, day, and the three days of the season.
  const dayInSeason = ((state.day - 1) % 3) + 1;
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`${state.season}`, FIELD.width - 28, 40);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day}`, FIELD.width - 28, 62);
  for (let i = 0; i < 3; i += 1) {
    const x = FIELD.width - 28 - (2 - i) * 34;
    const y = 72;
    ctx.fillStyle = i + 1 === dayInSeason ? PALETTE.accent : '#2c3550';
    roundRect(ctx, x - 13, y, 26, 22, 5);
    ctx.fill();
    ctx.fillStyle = i + 1 === dayInSeason ? '#10241a' : PALETTE.muted;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x, y + 16);
  }
  ctx.textAlign = 'left';

  // Inventory, bottom left: seeds, the next seed kind, and harvests.
  const next = CROP_KINDS[state.nextKind];
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(
    `Seeds ${state.seeds}  ·  Next: ${next.label} (+${next.points})  ·  Harvested ${state.harvested}`,
    28, FIELD.height - 18,
  );
  // Controls, bottom right.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('SPACE water · E plant / harvest · walk into pests to squash them', FIELD.width - 28, FIELD.height - 18);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 12, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText('SPROUT KEEPER', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Water the crops. Harvest them ripe. Keep the pests off.', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText('Arrows or WASD to walk · mouse to glide · SPACE to water · E to plant or harvest', FIELD.width / 2, 340);
  ctx.fillText('Radishes are quick, sunflowers steady, pumpkins slow but rich. Three withered crops end the run.', FIELD.width / 2, 372);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to start', FIELD.width / 2, 440);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(16, 26, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.fillText('THE GARDEN WITHERED', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} · ${state.harvested} crops harvested · best ${Math.max(best, state.score)}`, FIELD.width / 2, 388);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to plant again', FIELD.width / 2, 452);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16, 26, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 350);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', FIELD.width / 2, 392);
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.scale(dpr, dpr);

  function draw(state, screen, best, t) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 22);
    }
    // Sky, by season.
    const [skyTop, skyBottom] = SEASON_SKY[state.season];
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(1, skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-30, -30, FIELD.width + 60, FIELD.height + 60);
    // Sun, top left below the hearts so it never sits behind the calendar.
    ctx.fillStyle = 'rgba(255, 236, 160, 0.9)';
    ctx.beginPath();
    ctx.arc(170, 110, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 236, 160, 0.3)';
    ctx.beginPath();
    ctx.arc(170, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    // Rolling hills.
    ctx.fillStyle = SEASON_HILL[state.season];
    ctx.beginPath();
    ctx.moveTo(0, FIELD.soilY);
    ctx.quadraticCurveTo(320, FIELD.soilY - 90, 640, FIELD.soilY - 30);
    ctx.quadraticCurveTo(960, FIELD.soilY - 80, FIELD.width, FIELD.soilY - 20);
    ctx.lineTo(FIELD.width, FIELD.soilY);
    ctx.closePath();
    ctx.fill();

    // Soil strip and beds.
    ctx.fillStyle = PALETTE.soilDark;
    ctx.fillRect(0, FIELD.soilY, FIELD.width, FIELD.height - FIELD.soilY);
    for (let i = 0; i < BEDS; i += 1) {
      const cx = bedCenter(i);
      const bx = cx - BED.width / 2;
      const by = FIELD.soilY + 8;
      const crop = state.beds[i].crop;
      ctx.fillStyle = crop && crop.moisture > 0.3 ? '#5a3d26' : PALETTE.soil;
      roundRect(ctx, bx, by, BED.width, BED.height, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.soilLine;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      for (const fy of [by + 28, by + 56, by + 84]) {
        ctx.beginPath();
        ctx.moveTo(bx + 10, fy);
        ctx.lineTo(bx + BED.width - 10, fy);
        ctx.stroke();
      }
      if (crop) drawCrop(ctx, cx, by + BED.height - 12, crop, t);
    }

    // Spores drift above the soil, pests crawl on it.
    for (const spore of state.spores) {
      if (spore.active) drawSpore(ctx, spore, t);
    }
    for (const pest of state.pests) {
      if (pest.active) drawPest(ctx, pest, t);
    }
    // Particles.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawGardener(ctx, state, t);
    drawHud(ctx, state);

    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    ctx.restore();
  }

  return { draw };
}
