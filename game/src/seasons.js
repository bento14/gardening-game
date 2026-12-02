// The season calendar: five days, Spring twice, Summer twice, Autumn once.
// The season decides which crops pay the bonus (see crops.js) and paints the
// garden — green Spring, deep Summer green, golden Autumn grass.
import { CROP_ORDER, CROPS } from './crops.js';

export const TOTAL_DAYS = 5;
export const SEASONS = ['Spring', 'Spring', 'Summer', 'Summer', 'Autumn'];

export function seasonOf(day) {
  return SEASONS[Math.max(1, Math.min(TOTAL_DAYS, day)) - 1];
}

// The crops that love this season, in seed-slot order.
export function inSeasonCrops(season) {
  return CROP_ORDER.filter((type) => CROPS[type].season === season);
}

// One line for the dawn banner: the new season and what it rewards.
export function dawnLine(day) {
  const season = seasonOf(day);
  const names = inSeasonCrops(season).map((type) => CROPS[type].name);
  return `${season} — Day ${day} · ${names.join(' & ')} in season!`;
}
