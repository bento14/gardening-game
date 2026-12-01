// Sprout Keeper — entry point. Owns the screens (title, play, paused, over),
// the fixed-step loop, the screenshot scenes and the sound triggers.
// The simulation itself lives in world.js; this file only drives it.

import { STEP } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import {
  EVENT_DAY, EVENT_HARVEST, EVENT_HIT, EVENT_OVER, EVENT_PLANT, EVENT_SQUASH,
  makeWorld,
} from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, makeRenderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const input = makeInput(canvas);
const audio = makeAudio();
const world = makeWorld(seed);
const renderer = makeRenderer(canvas);

let screen = SCREEN_TITLE;
let best = 0;
let last = performance.now();
let acc = 0;
let time = 0;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startRun() {
  world.reset(seed);
  screen = SCREEN_PLAY;
  announce('Sprout Keeper started. Water the crops, harvest them ripe.');
}

function endRun() {
  screen = SCREEN_OVER;
  best = Math.max(best, world.state.score);
  audio.over();
  announce(`Game over. Final score ${world.state.score}.`);
}

function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  const keys = input.read();
  if (keys.mute) audio.toggleMute();
  if (keys.pause && screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSED;
    announce('Paused.');
  } else if (keys.pause && screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  }

  if (screen === SCREEN_TITLE && keys.confirm) {
    audio.unlock();
    startRun();
  } else if (screen === SCREEN_OVER && keys.confirm) {
    audio.unlock();
    startRun();
  } else if (screen === SCREEN_PLAY) {
    while (acc >= STEP) {
      acc -= STEP;
      time += STEP;
      const events = world.step(STEP, {
        x: keys.x, y: keys.y, water: keys.water, action: keys.action, mouseX: keys.mouseX,
      });
      if (events & EVENT_HARVEST) audio.harvest(world.state.combo);
      if (events & EVENT_PLANT) audio.plant();
      if (events & EVENT_SQUASH) audio.squash();
      if (events & EVENT_HIT) audio.wither();
      if (events & EVENT_DAY) audio.day();
      if (events & EVENT_OVER) {
        endRun();
        break;
      }
      // One frame's keys steer every step of it; E fires once.
      keys.action = false;
    }
  }
  renderer.draw(world.state, screen, best, time);
  requestAnimationFrame(frame);
}

if (shot) {
  // A staged screenshot: no loop, no input, the same seed every time.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  time = 0;
  renderer.draw(world.state, screen, world.state.score, 0);
  document.title = `Sprout Keeper — ${shot}`;
} else {
  world.reset(seed);
  announce('Sprout Keeper. Press Enter or click to start.');
  requestAnimationFrame(frame);
}
