// Boot, input and the game loop for Sprout Keeper. The world and the drawing
// live in their own modules; this file only wires them to the page.
import { World, VIEW_W, VIEW_H } from './world.js';
import { makeRng } from './rng.js';
import { SoundBank } from './audio.js';
import { drawWorld } from './render.js';
import { runShot } from './shots.js';
import { CROP_ORDER } from './crops.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const rng = makeRng(seed);
const world = new World(rng);
const sounds = new SoundBank();

// Exposed for the screenshot tool and for debugging in the console.
window.__world = world;

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const input = { left: false, right: false, up: false, down: false, pending: null };

// In a shot scene the world is fast-forwarded once, then rendered still.
if (shot === 'start' || shot === 'play' || shot === 'end') {
  runShot(world, shot);
  drawWorld(ctx, world);
  window.__shotReady = true;
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function nearestPest(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const pest of world.pests) {
    const d = Math.hypot(pest.x - x, pest.y - y);
    if (d < bestD) {
      bestD = d;
      best = pest;
    }
  }
  return best && bestD < 60 ? best : null;
}

window.addEventListener('keydown', (event) => {
  if (shot) return; // Shot scenes are stills: no live input.
  sounds.unlock();
  const dir = KEYMAP[event.code];
  if (dir) {
    input[dir] = true;
    event.preventDefault();
    return;
  }
  if (event.code === 'Enter') {
    if (world.state === 'title') {
      world.start();
      sounds.dawn();
    }
    return;
  }
  if (event.code === 'KeyR') {
    if (world.state === 'over') {
      world.reset(false);
      world.start();
      sounds.dawn();
    }
    return;
  }
  if (event.code === 'KeyM') {
    const muted = sounds.toggleMute();
    world.popup(world.gardener.x, world.gardener.y - 40, muted ? 'Muted' : 'Sound on', '#ffffff');
    return;
  }
  if (world.state !== 'playing') return;
  if (event.code.startsWith('Digit')) {
    const n = Number(event.code.slice(-1));
    if (n >= 1 && n <= CROP_ORDER.length) world.selectSeed(CROP_ORDER[n - 1]);
    return;
  }
  if (event.code === 'KeyB') {
    if (world.buySelectedSeeds()) sounds.coin();
    return;
  }
  if (event.code === 'Space') {
    if (world.waterNearest()) sounds.water();
    event.preventDefault();
    return;
  }
  if (event.code === 'KeyE') {
    if (world.harvestNearest()) sounds.harvest();
    return;
  }
  if (event.code === 'KeyQ') {
    const bed = world.nearestBed(world.gardener.x, world.gardener.y, (b) => !b.crop);
    if (bed && world.plantAt(bed)) sounds.plant();
  }
});

window.addEventListener('keyup', (event) => {
  const dir = KEYMAP[event.code];
  if (dir) input[dir] = false;
});

canvas.addEventListener('pointerdown', (event) => {
  if (shot) return;
  sounds.unlock();
  if (world.state === 'title') {
    world.start();
    sounds.dawn();
    return;
  }
  if (world.state === 'over') {
    world.reset(false);
    world.start();
    sounds.dawn();
    return;
  }
  const { x, y } = canvasPoint(event);
  // A beetle clicked: walk over and squash it.
  const pest = nearestPest(x, y);
  if (pest) {
    world.gardener.tx = pest.x;
    world.gardener.ty = pest.y;
    input.pending = { kind: 'squash', pest };
    return;
  }
  const bed = world.bedAtPoint(x, y);
  if (!bed) {
    // Open ground: just walk there.
    world.gardener.tx = x;
    world.gardener.ty = y;
    input.pending = null;
    return;
  }
  world.gardener.tx = bed.x;
  world.gardener.ty = bed.y + 30;
  if (!bed.crop) {
    input.pending = { kind: 'plant', bed };
  } else if (bed.crop.withered) {
    input.pending = null;
  } else if (bed.crop.water >= bed.crop.def.waterings) {
    input.pending = { kind: 'harvest', bed };
  } else {
    input.pending = { kind: 'water', bed };
  }
});

let last = performance.now();
let overSoundPlayed = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    const wasOver = world.state === 'over';
    world.update(dt, input);
    if (world.state === 'over' && !wasOver && !overSoundPlayed) {
      sounds.gameOver();
      overSoundPlayed = true;
    }
    if (world.state === 'playing') overSoundPlayed = false;
    drawWorld(ctx, world);
  }
  requestAnimationFrame(frame);
}

if (!shot) {
  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}
