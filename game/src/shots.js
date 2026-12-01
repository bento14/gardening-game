// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.

import { FIELD, STEP, bedCenter } from './config.js';
import { EVENT_OVER, isRipe } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/**
 * The autopilot's priorities: squash a pest that is close, harvest a ripe
 * crop, plant in an empty bed, water the thirstiest crop, then tend the
 * slowest one. The end scene's pilot walks to a far corner and stands
 * there doing nothing, so pests and blight wither the garden, as a
 * distracted player's would.
 */
function autopilot(state, lazy) {
  const g = state.gardener;
  const cx = g.x + g.width / 2;
  const gy = g.y + g.height / 2;
  const move = { x: 0, y: 0, water: false, action: false, mouseX: null };

  function goTo(targetX, targetY) {
    move.x = targetX > cx + 12 ? 1 : targetX < cx - 12 ? -1 : 0;
    move.y = targetY > gy + 12 ? 1 : targetY < gy - 12 ? -1 : 0;
  }
  function near(targetX) {
    return Math.abs(targetX - cx) < 30;
  }

  if (lazy) {
    goTo(70, 450);
    return move;
  }

  {
    let nearestPest = null;
    let nearestDist = 130;
    for (const pest of state.pests) {
      if (!pest.active) continue;
      const d = Math.hypot(pest.x - cx, pest.y - gy);
      if (d < nearestDist) {
        nearestDist = d;
        nearestPest = pest;
      }
    }
    if (nearestPest) {
      goTo(nearestPest.x, nearestPest.y);
      return move;
    }
  }

  for (let i = 0; i < state.beds.length; i += 1) {
    const crop = state.beds[i].crop;
    if (crop && isRipe(crop)) {
      const targetX = bedCenter(i);
      goTo(targetX, 600);
      if (near(targetX)) move.action = true;
      return move;
    }
  }

  if (state.seeds > 2) {
    for (let i = 0; i < state.beds.length; i += 1) {
      if (!state.beds[i].crop) {
        const targetX = bedCenter(i);
        goTo(targetX, 600);
        if (near(targetX)) move.action = true;
        return move;
      }
    }
  }

  {
    let thirsty = -1;
    let lowestMoisture = 0.6;
    for (let i = 0; i < state.beds.length; i += 1) {
      const crop = state.beds[i].crop;
      if (crop && !isRipe(crop) && crop.moisture < lowestMoisture) {
        lowestMoisture = crop.moisture;
        thirsty = i;
      }
    }
    if (thirsty >= 0) {
      const targetX = bedCenter(thirsty);
      goTo(targetX, 600);
      if (Math.abs(targetX - cx) < 80) move.water = true;
      return move;
    }
  }

  // Otherwise tend the slowest-growing crop.
  let slowest = -1;
  let lowestGrowth = 101;
  for (let i = 0; i < state.beds.length; i += 1) {
    const crop = state.beds[i].crop;
    if (crop && crop.growth < lowestGrowth) {
      lowestGrowth = crop.growth;
      slowest = i;
    }
  }
  if (slowest >= 0) {
    const targetX = bedCenter(slowest);
    goTo(targetX, 600);
    if (Math.abs(targetX - cx) < 80) move.water = true;
    return move;
  }
  goTo(FIELD.width / 2, 600);
  return move;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, false));
    }
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const lazy = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, lazy));
    if (events & EVENT_OVER) break;
  }
  return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY };
}
