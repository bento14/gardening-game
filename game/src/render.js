// Everything the player sees: the garden, the crops at every stage, the
// gardener with a big watering can in hand, the beetles, the HUD (hearts and
// coins, score, the season calendar with the in-season bonus, the seed
// inventory with prices, the harvest basket), the title screen and the
// season-end screen. Plain canvas 2D, no images, no fonts from the net.
import { BED_H, BED_W, PLOT, VIEW_H, VIEW_W } from './world.js';
import { TOTAL_DAYS, seasonOf, inSeasonCrops } from './seasons.js';
import { CROPS, CROP_ORDER, stageOf } from './crops.js';
import { SEEDS_PER_BUY, seedPrice } from './market.js';
import { skyHud, skyNextHud, skyRainDrops, skyLightningAt } from './weather.js';

const SEASON_GRASS = {
  Spring: ['#7ec850', '#6db844'],
  Summer: ['#69b83e', '#57a832'],
  Autumn: ['#b3a44e', '#97883e'],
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

// A gold coin: a circle with a darker rim and a shine.
function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f7c531';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f1b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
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
  const sway = Math.sin(time * 1.6 + bed.col * 0.9 + bed.row * 0.5) * (stage === 'ripe' ? 2.5 : 1.2);
  if (crop.withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 8);
    ctx.quadraticCurveTo(x - 18, y - 16, x - 7, y - 26);
    ctx.moveTo(x + 12, y + 8);
    ctx.quadraticCurveTo(x + 16, y - 12, x + 5, y - 24);
    ctx.stroke();
    ctx.fillStyle = '#d8b48f';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', x, y + 28);
    return;
  }
  const def = crop.def;
  if (stage === 'seed') {
    ctx.fillStyle = def.seed;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a4632';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('seed', x, y + 26);
    return;
  }
  // Stem and leaves, taller as the crop grows.
  const height = stage === 'sprout' ? 20 : stage === 'growing' ? 38 : 46;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.quadraticCurveTo(x + sway, y - height / 2, x + sway, y - height);
  ctx.stroke();
  ctx.fillStyle = def.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * 14, y - height * 0.45, 13, 6, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'sprout') {
    // Two fresh leaves and the crop's own first colour.
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.arc(x + sway, y - height - 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.ellipse(x + sway - 8, y - height - 2, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + sway + 8, y - height - 2, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 'growing') {
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.arc(x + sway, y - height - 5, 11, 0, Math.PI * 2);
    ctx.fill();
    // Each crop's growing bud, so it is recognisable before it is ripe.
    if (crop.type === 'carrot') {
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.moveTo(x + sway - 6, y + 8);
      ctx.lineTo(x + sway + 6, y + 8);
      ctx.lineTo(x + sway, y + 18);
      ctx.closePath();
      ctx.fill();
    } else if (crop.type === 'tomato') {
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.arc(x + sway - 7, y - height + 2, 5, 0, Math.PI * 2);
      ctx.arc(x + sway + 7, y - height + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.type === 'pumpkin') {
      ctx.fillStyle = def.leaf;
      ctx.beginPath();
      ctx.ellipse(x + sway - 12, y - height + 6, 10, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(x + sway + 12, y - height + 6, 10, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.arc(x + sway, y - height - 5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ripe: each crop's own unmistakable art, big enough to read at a glance.
    if (crop.type === 'radish') {
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.arc(x + sway, y - 18, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.ripeDark;
      ctx.beginPath();
      ctx.arc(x + sway - 6, y - 23, 5, 0, Math.PI * 2);
      ctx.arc(x + sway + 6, y - 13, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x + sway - 7, y - 25, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.type === 'carrot') {
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.moveTo(x + sway - 11, y - 34);
      ctx.lineTo(x + sway + 11, y - 34);
      ctx.lineTo(x + sway, y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = def.ripeDark;
      ctx.lineWidth = 2;
      for (const oy of [-28, -20, -12]) {
        ctx.beginPath();
        ctx.moveTo(x + sway - 7, oy);
        ctx.lineTo(x + sway + 7, oy);
        ctx.stroke();
      }
    } else if (crop.type === 'sunflower') {
      ctx.fillStyle = def.ripe;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          x + sway + Math.cos(a) * 18,
          y - height - 2 + Math.sin(a) * 18,
          10,
          5,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(x + sway, y - height - 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d2b1a';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(x + sway + Math.cos(a) * 6, y - height - 2 + Math.sin(a) * 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.type === 'tomato') {
      ctx.fillStyle = def.ripe;
      for (const [ox, oy] of [[-10, -30], [8, -36], [0, -18]]) {
        ctx.beginPath();
        ctx.arc(x + sway + ox, y + oy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (const [ox, oy] of [[-13, -33], [5, -39]]) {
        ctx.beginPath();
        ctx.arc(x + sway + ox, y + oy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pumpkin: a glowing ribbed gourd.
      ctx.save();
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 20;
      ctx.fillStyle = def.ripe;
      ctx.beginPath();
      ctx.ellipse(x + sway, y - 16, 24, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = def.ripeDark;
      ctx.lineWidth = 2;
      for (const off of [-11, 0, 11]) {
        ctx.beginPath();
        ctx.ellipse(x + sway + off * 0.4, y - 16, 6, 18, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + sway, y - 34);
      ctx.quadraticCurveTo(x + sway + 5, y - 42, x + sway + 10, y - 40);
      ctx.stroke();
    }
    // A RIPE! badge in the bed's top-left corner, so it never hides behind
    // the fence or another panel.
    ctx.fillStyle = '#ffe066';
    roundRect(ctx, x - BED_W / 2 + 8, y - BED_H / 2 + 6, 52, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#5a3a00';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIPE!', x - BED_W / 2 + 34, y - BED_H / 2 + 20);
  }
  // Water drops: filled for each watering given, hollow for the rest.
  for (let i = 0; i < def.waterings; i++) {
    const dx = x - ((def.waterings - 1) * 14) / 2 + i * 14;
    const dy = y + 36;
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
  // Wet soil is darker and glistens: the moisture a watering leaves behind.
  ctx.fillStyle = bed.moisture > 0 ? '#54371f' : '#6b4a2f';
  roundRect(ctx, x - BED_W / 2, y - BED_H / 2, BED_W, BED_H, 10);
  ctx.fill();
  ctx.fillStyle = bed.moisture > 0 ? '#6b4a2f' : '#7d5a38';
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
  if (bed.moisture > 0) {
    ctx.fillStyle = 'rgba(74,168,224,0.85)';
    for (let i = 0; i < bed.moisture; i++) {
      ctx.beginPath();
      ctx.arc(x + BED_W / 2 - 16 - i * 14, y - BED_H / 2 + 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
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
  ctx.ellipse(0, 19, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a5a2e';
  ctx.lineWidth = 7;
  const step = g.moving ? Math.sin(g.walkPhase) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(-5, 7);
  ctx.lineTo(-5 + step, 19);
  ctx.moveTo(5, 7);
  ctx.lineTo(5 - step, 19);
  ctx.stroke();
  // Body: overalls.
  ctx.fillStyle = '#4a7dd6';
  roundRect(ctx, -15, -10, 30, 24, 9);
  ctx.fill();
  // Shirt sleeves and arms.
  ctx.fillStyle = '#e2574c';
  ctx.beginPath();
  ctx.arc(-15, 0, 7, 0, Math.PI * 2);
  ctx.arc(15, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -19, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -26, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a93b';
  ctx.beginPath();
  ctx.arc(0, -28, 10, Math.PI, 0);
  ctx.fill();
  // The watering can, held out in front and tilting while watering.
  const tilt = g.canTilt > 0 ? -0.7 : -0.15;
  ctx.save();
  ctx.translate(g.facing * 18, 2);
  ctx.rotate(g.facing * tilt);
  ctx.fillStyle = '#5fae9e';
  roundRect(ctx, -10, -8, 20, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#3f8a7d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(g.facing * 10, -3);
  ctx.lineTo(g.facing * 23, -10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-g.facing * 10, -5);
  ctx.quadraticCurveTo(-g.facing * 18, -5, -g.facing * 17, 3);
  ctx.stroke();
  if (g.canTilt > 0) {
    ctx.fillStyle = 'rgba(120,190,255,0.9)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(g.facing * (25 + i * 5), -4 + i * 9, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const alpha = 1 - pt.t / pt.life;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'drop') ctx.fillStyle = '#7ec8f7';
    else if (pt.kind === 'spark') ctx.fillStyle = '#ffe066';
    else ctx.fillStyle = '#8a7a66';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // Hearts, top-left.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 44 + i * 36, 32, 13, i < world.hearts);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HEARTS', 32, 58);
  // Coins, under the hearts.
  drawCoin(ctx, 42, 78, 11);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${world.coins}`, 60, 85);

  // Score, top-centre (hidden behind the start shot's slim banner).
  if (!world.compactTitle) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, VIEW_W / 2 - 110, 12, 220, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${world.score}`, VIEW_W / 2, 43);
    // Controls hint, under the score.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px sans-serif';
    ctx.fillText('WASD / arrows or click · Space water · E harvest · Q plant · B buy seeds · M mute', VIEW_W / 2, 76);
  }

  // Season calendar, top-right: season + day, day dots, in-season bonus.
  const season = seasonOf(world.day);
  const inSeason = inSeasonCrops(season);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  roundRect(ctx, VIEW_W - 320, 10, 296, 82, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${season} · Day ${world.day} of ${TOTAL_DAYS}`, VIEW_W - 40, 34);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    ctx.beginPath();
    ctx.arc(VIEW_W - 288 + (d - 1) * 22, 54, 6, 0, Math.PI * 2);
    ctx.fillStyle = d < world.day ? '#8fd07a' : d === world.day ? '#ffe066' : 'rgba(255,255,255,0.35)';
    ctx.fill();
  }
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`In season: ${inSeason.map((t) => CROPS[t].name).join(' & ')} ×1.5`, VIEW_W - 40, 78);

  // Today's sky, under the calendar, with tomorrow's forecast beneath it.
  const sky = world.weather;
  if (sky) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, VIEW_W - 320, 100, 296, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(skyHud(sky), VIEW_W - 40, 120);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '13px sans-serif';
    ctx.fillText(skyNextHud(world.weatherNext), VIEW_W - 40, 140);
  }

  // Seed inventory, bottom-left: five seed slots with prices and season tags.
  const panelY = VIEW_H - 96;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 24, panelY, 640, 80, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SEEDS  (1–6 select · B buys ${SEEDS_PER_BUY} of the selected seed)`, 38, panelY + 19);
  CROP_ORDER.forEach((type, i) => {
    const sx = 62 + i * 76;
    const sy = panelY + 50;
    const def = CROPS[type];
    if (world.selected === type) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      roundRect(ctx, sx - 30, sy - 26, 60, 54, 8);
      ctx.stroke();
    }
    drawSeedIcon(ctx, sx, sy - 6, 30, type);
    ctx.fillStyle = world.seeds[type] > 0 ? '#ffffff' : '#ff9d9d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${world.seeds[type]} · ${seedPrice(type)}c`, sx, sy + 22);
    // Season tag: a gold star on the packet when this crop loves the
    // current season (the calendar names the in-season crops too).
    if (def.season === season) {
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', sx + 16, sy - 18);
    }
  });
  // Next-seed preview, at the panel's right end.
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 496, panelY + 12, 152, 56, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NEXT SEED', 508, panelY + 30);
  drawSeedIcon(ctx, 524, panelY + 50, 24, world.nextSeed);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left'; // drawSeedIcon leaves textAlign centred.
  ctx.fillText(CROPS[world.nextSeed].name, 544, panelY + 54);

  // Harvest basket, bottom-right: what the season has paid so far.
  const hx = 688;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, hx, panelY, 568, 80, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`HARVEST BASKET   ·   earned ${world.earned} coins`, hx + 14, panelY + 19);
  CROP_ORDER.forEach((type, i) => {
    const ix = hx + 40 + i * 92;
    drawSeedIcon(ctx, ix, panelY + 50, 28, type);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`×${world.harvested[type]}`, ix + 20, panelY + 55);
  });
}

function drawBackdrop(ctx, world) {
  const [top, bottom] = SEASON_GRASS[seasonOf(world.day)];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Decorative grass tufts, pebbles and wildflowers outside the fence.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 40; i++) {
    const px = ((i * 173) % 1240) + 20;
    const py = 84 + ((i * 97) % 560);
    if (px > PLOT.x - 20 && px < PLOT.x + PLOT.w + 20 && py > PLOT.y - 20 && py < PLOT.y + PLOT.h + 20) continue;
    ctx.beginPath();
    ctx.ellipse(px, py, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    const fx = ((i * 271) % 1200) + 40;
    const fy = 100 + ((i * 149) % 520);
    if (fx > PLOT.x - 30 && fx < PLOT.x + PLOT.w + 30 && fy > PLOT.y - 30 && fy < PLOT.y + PLOT.h + 30) continue;
    const petal = ['#ff8fb3', '#ffffff', '#ffd94d'][i % 3];
    ctx.fillStyle = petal;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f7c531';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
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
  ctx.font = 'bold 23px sans-serif';
  const w = Math.min(980, ctx.measureText(world.banner).width + 48);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW_W / 2 - w / 2, 84, w, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.textAlign = 'center';
  ctx.fillText(world.banner, VIEW_W / 2, 114);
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

// The start shot's slim banner: the title and the invitation, with the whole
// garden in full view behind it — no big panel hiding the beds.
function drawCompactTitle(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW_W / 2 - 290, 10, 580, 68, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 2;
  roundRect(ctx, VIEW_W / 2 - 290, 10, 580, 68, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPROUT KEEPER', VIEW_W / 2, 40);
  ctx.fillStyle = '#cfe8b0';
  ctx.font = '15px sans-serif';
  ctx.fillText('Grow a garden worth keeping — click or press Enter to start', VIEW_W / 2, 64);
}

function drawTitle(ctx, world) {
  if (world.compactTitle) {
    drawCompactTitle(ctx, world);
    return;
  }
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, VIEW_W / 2 - 370, 140, 740, 400, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 370, 140, 740, 400, 20);
  ctx.stroke();
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 62px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPROUT KEEPER', VIEW_W / 2, 224);
  ctx.fillStyle = '#cfe8b0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Grow a garden worth keeping — one watering at a time.', VIEW_W / 2, 264);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Move: WASD or arrows (or click)   ·   1–5 choose a seed', VIEW_W / 2, 322);
  ctx.fillText('Click a bed to plant   ·   Space to water   ·   E or walk over to harvest', VIEW_W / 2, 350);
  ctx.fillText('Squash beetles by walking into them — standing still gets you bitten!', VIEW_W / 2, 378);
  ctx.fillText('Radish 2 · +15    Carrot 3 · +20    Sunflower 3 · +25    Tomato 4 · +35    Pumpkin 5 · +50', VIEW_W / 2, 416);
  ctx.fillStyle = '#ffd97a';
  ctx.fillText('In-season harvests pay ×1.5 — plant for the season, not just for today.', VIEW_W / 2, 444);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Wet soil grows crops overnight · Harvests pay coins · B buys 3 seeds', VIEW_W / 2, 472);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Click or press Enter to start', VIEW_W / 2, 514);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(30,16,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const done = world.overReason === 'season';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, VIEW_W / 2 - 320, 200, 640, 320, 20);
  ctx.fill();
  ctx.strokeStyle = done ? '#8fd07a' : '#e2453c';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 320, 200, 640, 320, 20);
  ctx.stroke();
  ctx.fillStyle = done ? '#a8e08a' : '#ff9d9d';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(done ? 'SEASON COMPLETE!' : 'THE GARDEN WITHERED', VIEW_W / 2, 272);
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px sans-serif';
  ctx.fillText(
    done
      ? 'Five days of sun, soil and rain — the season is done.'
      : 'The beetles won this time — your hearts ran out.',
    VIEW_W / 2,
    314,
  );
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}  ·  ${world.coins} COINS`, VIEW_W / 2, 372);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText(
    `Day reached: ${world.dayReached} of ${TOTAL_DAYS}  ·  Harvests: ${world.harvests}  ·  Beetles squashed: ${world.squashes}`,
    VIEW_W / 2,
    414,
  );
  ctx.fillText(
    `Coins earned: ${world.earned}  ·  Coins spent: ${world.spent}`,
    VIEW_W / 2,
    444,
  );
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('Press R or click to play again', VIEW_W / 2, 486);
  ctx.restore();
}

// Rain streaks, drawn over the garden while the sky is wet: each streak
// keeps its lane and falls at a steady pace, so a replay shows the same
// rain. A gale leans the drops sideways and flashes lightning now and then.
function drawRain(ctx, world) {
  const lean = world.weather.kind === 'gale' ? 26 : 6;
  const streaks = skyRainDrops(world.time, 42, VIEW_W, VIEW_H, lean);
  ctx.strokeStyle = 'rgba(174, 205, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of streaks) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - drop.lean, drop.y + 13);
  }
  ctx.stroke();
  if (world.weather.kind === 'gale') {
    const flash = skyLightningAt(world.time);
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 240, ${flash})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}

export function drawWorld(ctx, world) {
  drawBackdrop(ctx, world);
  for (const bed of world.beds) drawBed(ctx, bed, world.time);
  for (const pest of world.pests) drawPest(ctx, pest, world.time);
  // The gardener is hidden behind the full title panel, but the start shot's
  // slim banner leaves the garden — and the gardener — in full view.
  if (world.state !== 'title' || world.compactTitle) drawGardener(ctx, world.gardener, world.time);
  drawParticles(ctx, world);
  if (world.weather && world.weather.wet > 0) drawRain(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  drawPopups(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
}
