// Everything the player sees: the garden, the crops at every stage, the
// gardener with a watering can in hand, the beetles, the HUD (hearts, score,
// season calendar, seed inventory with next-seed preview), the title screen
// and the game-over screen. Plain canvas 2D, no images, no fonts from the net.
import { BED_H, BED_W, COLS, PLOT, ROWS, TOTAL_DAYS, VIEW_H, VIEW_W, seasonOf } from './world.js';
import { CROPS, CROP_ORDER, stageOf } from './crops.js';

const SEASON_GRASS = {
  Spring: ['#7ec850', '#6db844'],
  Summer: ['#69b83e', '#57a832'],
  Autumn: ['#a8a04a', '#93883c'],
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

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.7, y - s * 0.9, x, y - s * 0.2);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 0.9, x + s * 1.2, y + s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  heartPath(ctx, x, y, s);
  ctx.fillStyle = filled ? '#e2453c' : 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// A seed packet icon: a little pouch with the crop's colour dot.
function drawSeedIcon(ctx, x, y, s, type) {
  const def = CROPS[type];
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  roundRect(ctx, x - s / 2, y - s / 2, s, s, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = def.ripe;
  ctx.beginPath();
  ctx.arc(x, y - 2, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.leaf;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.22);
  ctx.lineTo(x - 4, y - s * 0.38);
  ctx.lineTo(x + 4, y - s * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = `bold ${Math.round(s * 0.26)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.short, x, y + s * 0.28);
}

function drawCrop(ctx, bed, time) {
  const crop = bed.crop;
  const { x, y } = bed;
  const stage = stageOf(crop);
  const sway = Math.sin(time * 1.6 + bed.col * 0.9 + bed.row * 0.5) * (stage === 'ripe' ? 2 : 1);
  if (crop.withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 8);
    ctx.quadraticCurveTo(x - 16, y - 14, x - 6, y - 22);
    ctx.moveTo(x + 10, y + 8);
    ctx.quadraticCurveTo(x + 14, y - 10, x + 4, y - 20);
    ctx.stroke();
    ctx.fillStyle = '#b08954';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', x, y + 26);
    return;
  }
  const def = crop.def;
  if (stage === 'seed') {
    ctx.fillStyle = def.seed;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a4632';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('seed', x, y + 24);
    return;
  }
  // Stem and leaves, taller as the crop grows.
  const height = stage === 'sprout' ? 16 : stage === 'growing' ? 30 : 38;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.quadraticCurveTo(x + sway, y - height / 2, x + sway, y - height);
  ctx.stroke();
  ctx.fillStyle = def.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * 12, y - height * 0.45, 11, 5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'sprout') {
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.arc(x + sway, y - height - 4, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 'growing') {
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.arc(x + sway, y - height - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.ripe;
    ctx.beginPath();
    ctx.arc(x + sway, y - height - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: each crop's own unmistakable art.
    if (crop.type === 'radish') {
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.arc(x + sway, y - 16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.ripeDark;
      ctx.beginPath();
      ctx.arc(x + sway - 5, y - 20, 4, 0, Math.PI * 2);
      ctx.arc(x + sway + 5, y - 12, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x + sway - 6, y - 22, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.type === 'sunflower') {
      ctx.fillStyle = def.ripe;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          x + sway + Math.cos(a) * 15,
          y - height - 2 + Math.sin(a) * 15,
          8,
          4,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(x + sway, y - height - 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d2b1a';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(x + sway + Math.cos(a) * 5, y - height - 2 + Math.sin(a) * 5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pumpkin: a glowing ribbed gourd.
      ctx.save();
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 18;
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.ellipse(x + sway, y - 14, 19, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = def.ripeDark;
      ctx.lineWidth = 2;
      for (const off of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.ellipse(x + sway + off * 0.4, y - 14, 5, 14, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + sway, y - 28);
      ctx.quadraticCurveTo(x + sway + 4, y - 34, x + sway + 8, y - 32);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff8d6';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIPE!', x, y - height - 26);
  }
  // Water drops: filled for each watering given, hollow for the rest.
  for (let i = 0; i < def.waterings; i++) {
    const dx = x - ((def.waterings - 1) * 14) / 2 + i * 14;
    const dy = y + 34;
    ctx.beginPath();
    ctx.arc(dx, dy, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < crop.water ? '#4aa8e0' : 'rgba(255,255,255,0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawBed(ctx, bed, time) {
  const { x, y } = bed;
  ctx.fillStyle = '#6b4a2f';
  roundRect(ctx, x - BED_W / 2, y - BED_H / 2, BED_W, BED_H, 10);
  ctx.fill();
  ctx.fillStyle = '#7d5a38';
  roundRect(ctx, x - BED_W / 2 + 5, y - BED_H / 2 + 5, BED_W - 10, BED_H - 10, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const fy = y - BED_H / 2 + (i * BED_H) / 4;
    ctx.beginPath();
    ctx.moveTo(x - BED_W / 2 + 12, fy);
    ctx.lineTo(x + BED_W / 2 - 12, fy);
    ctx.stroke();
  }
  if (bed.crop) drawCrop(ctx, bed, time);
}

function drawPest(ctx, pest, time) {
  const wob = Math.sin(time * 12 + pest.wobble) * 2;
  ctx.save();
  ctx.translate(pest.x, pest.y + wob * 0.3);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.arc(11, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(s * 4 + i * 3 - 3, s * 7);
      ctx.lineTo(s * 8 + i * 3 - 3, s * 13);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#e2453c';
  ctx.beginPath();
  ctx.arc(-4, -4, 2.4, 0, Math.PI * 2);
  ctx.arc(4, -4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(12, -2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGardener(ctx, g, time) {
  const bob = g.moving ? Math.sin(g.walkPhase) * 2 : Math.sin(time * 2) * 1;
  const blink = g.blink > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.translate(g.x, g.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a5a2e';
  ctx.lineWidth = 6;
  const step = g.moving ? Math.sin(g.walkPhase) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.lineTo(-4 + step, 16);
  ctx.moveTo(4, 6);
  ctx.lineTo(4 - step, 16);
  ctx.stroke();
  // Body: overalls.
  ctx.fillStyle = '#4a7dd6';
  roundRect(ctx, -13, -8, 26, 20, 8);
  ctx.fill();
  // Shirt sleeves and arms.
  ctx.fillStyle = '#e2574c';
  ctx.beginPath();
  ctx.arc(-13, 0, 6, 0, Math.PI * 2);
  ctx.arc(13, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -22, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a93b';
  ctx.beginPath();
  ctx.arc(0, -24, 9, Math.PI, 0);
  ctx.fill();
  // The watering can, held out in front, tilting while watering.
  const tilt = g.canTilt > 0 ? -0.7 : -0.15;
  ctx.save();
  ctx.translate(g.facing * 15, 2);
  ctx.rotate(g.facing * tilt);
  ctx.fillStyle = '#7fae9e';
  roundRect(ctx, -8, -6, 16, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#5d8a7d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(g.facing * 8, -2);
  ctx.lineTo(g.facing * 18, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-g.facing * 8, -4);
  ctx.quadraticCurveTo(-g.facing * 15, -4, -g.facing * 14, 2);
  ctx.stroke();
  if (g.canTilt > 0) {
    ctx.fillStyle = 'rgba(120,190,255,0.85)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(g.facing * (20 + i * 4), -2 + i * 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Hearts, top-left.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 44 + i * 36, 34, 13, i < world.hearts);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HEARTS', 32, 62);

  // Score, top-centre.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, VIEW_W / 2 - 110, 12, 220, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${world.score}`, VIEW_W / 2, 43);

  // Season calendar, top-right: season + day, day dots, day progress.
  const season = seasonOf(world.day);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, VIEW_W - 268, 12, 236, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${season} · Day ${world.day} of ${TOTAL_DAYS}`, VIEW_W - 48, 36);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    ctx.beginPath();
    ctx.arc(VIEW_W - 236 + (d - 1) * 22, 56, 6, 0, Math.PI * 2);
    ctx.fillStyle = d < world.day ? '#8fd07a' : d === world.day ? '#ffe066' : 'rgba(255,255,255,0.35)';
    ctx.fill();
  }
  const frac = world.state === 'playing' ? world.dayTime / 40 : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(VIEW_W - 214, 52, 150, 5);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(VIEW_W - 214, 52, 150 * Math.min(1, frac), 5);

  // Seed inventory, bottom-left: three seed slots and the next-seed preview.
  const panelY = VIEW_H - 92;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 24, panelY, 430, 76, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS  (1/2/3 to select)', 38, panelY + 20);
  CROP_ORDER.forEach((type, i) => {
    const sx = 58 + i * 78;
    const sy = panelY + 48;
    if (world.selected === type) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      roundRect(ctx, sx - 26, sy - 24, 52, 48, 8);
      ctx.stroke();
    }
    drawSeedIcon(ctx, sx, sy, 34, type);
    ctx.fillStyle = world.seeds[type] > 0 ? '#ffffff' : '#ff9d9d';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${world.seeds[type]}`, sx, sy + 34);
  });
  // Next-seed preview.
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 288, panelY + 12, 150, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NEXT SEED', 300, panelY + 29);
  drawSeedIcon(ctx, 316, panelY + 46, 24, world.nextSeed);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(CROPS[world.nextSeed].name, 336, panelY + 50);

  // Controls hint, bottom-right.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD / arrows move · click a bed to work it', VIEW_W - 24, VIEW_H - 58);
  ctx.fillText('Space water · E harvest · Q plant · M mute', VIEW_W - 24, VIEW_H - 38);
}

function drawBackdrop(ctx, world) {
  const [top, bottom] = SEASON_GRASS[seasonOf(world.day)];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Decorative grass tufts and pebbles outside the fence.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 40; i++) {
    const px = ((i * 173) % 1240) + 20;
    const py = 84 + ((i * 97) % 560);
    if (px > PLOT.x - 20 && px < PLOT.x + PLOT.w + 20 && py > PLOT.y - 20 && py < PLOT.y + PLOT.h + 20) continue;
    ctx.beginPath();
    ctx.ellipse(px, py, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fence around the plot.
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(PLOT.x - 14, PLOT.y - 10, PLOT.w + 28, 8);
  ctx.fillRect(PLOT.x - 14, PLOT.y + PLOT.h + 2, PLOT.w + 28, 8);
  for (let x = PLOT.x - 14; x <= PLOT.x + PLOT.w + 14; x += 54) {
    ctx.fillRect(x, PLOT.y - 16, 8, 20);
    ctx.fillRect(x, PLOT.y + PLOT.h - 4, 8, 20);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
}

function drawBanner(ctx, world) {
  if (!world.banner || world.bannerT <= 0) return;
  const alpha = Math.min(1, world.bannerT);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW_W / 2 - 190, 84, 380, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.banner, VIEW_W / 2, 115);
  ctx.restore();
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px sans-serif';
  for (const p of world.popups) {
    ctx.save();
    ctx.globalAlpha = 1 - p.t / 1.1;
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - p.t * 34);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW_W / 2 - 360, 150, 720, 380, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 360, 150, 720, 380, 20);
  ctx.stroke();
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPROUT KEEPER', VIEW_W / 2, 232);
  ctx.fillStyle = '#cfe8b0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Grow a garden worth keeping — one watering at a time.', VIEW_W / 2, 272);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Move: WASD or arrows (or click)   ·   1/2/3 choose a seed', VIEW_W / 2, 330);
  ctx.fillText('Click a bed to plant   ·   Space to water   ·   E or walk over to harvest', VIEW_W / 2, 358);
  ctx.fillText('Squash beetles by walking into them — standing still gets you bitten!', VIEW_W / 2, 386);
  ctx.fillText('Radish 2 waterings · +15      Sunflower 3 · +25      Pumpkin 5 · +50', VIEW_W / 2, 424);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Click or press Enter to start', VIEW_W / 2, 486);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(30,16,8,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, VIEW_W / 2 - 360, 170, 720, 340, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2453c';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 360, 170, 720, 340, 20);
  ctx.stroke();
  ctx.fillStyle = '#ff9d9d';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GARDEN WITHERED', VIEW_W / 2, 248);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    world.overReason === 'season'
      ? 'The season has ended — the last day is done.'
      : 'The beetles won this time — your hearts ran out.',
    VIEW_W / 2,
    296,
  );
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW_W / 2, 356);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    `Day reached: ${world.dayReached} of ${TOTAL_DAYS}  ·  Harvests: ${world.harvests}  ·  Beetles squashed: ${world.squashes}`,
    VIEW_W / 2,
    398,
  );
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to play again', VIEW_W / 2, 462);
  ctx.restore();
}

export function drawWorld(ctx, world) {
  drawBackdrop(ctx, world);
  for (const bed of world.beds) drawBed(ctx, bed, world.time);
  for (const pest of world.pests) drawPest(ctx, pest, world.time);
  if (world.state !== 'title') drawGardener(ctx, world.gardener, world.time);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  drawPopups(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
}
