// The market: coins, seed prices and harvest payouts. Harvests pay coins,
// coins buy seeds, seeds grow into more harvests — the loop that keeps the
// garden going after the starting seed pouches run out.
import { CROPS, CROP_ORDER, seasonBonusFor } from './crops.js';

export const SEEDS_PER_BUY = 3;

// What three seeds of a type cost at the market.
export function seedPrice(type) {
  return CROPS[type].seedCost * SEEDS_PER_BUY;
}

// Buy three seeds of a type with coins. Returns true on success.
export function buySeeds(world, type) {
  const price = seedPrice(type);
  if (world.coins < price) return false;
  world.coins -= price;
  world.seeds[type] += SEEDS_PER_BUY;
  world.spent += price;
  return true;
}

// What one harvest of a crop pays, in coins and points, in this season.
export function harvestPayout(type, season) {
  const bonus = seasonBonusFor(type, season);
  return {
    coins: Math.round(CROPS[type].coins * bonus),
    points: Math.round(CROPS[type].points * bonus),
    bonus: bonus > 1,
  };
}

// The seed grant at each dawn: a few of everything, plus one extra of the
// bonus seed the morning drew.
export function dawnSeedGrant(nextSeed) {
  const grant = {
    radish: 4,
    carrot: 3,
    sunflower: 3,
    tomato: 2,
    corn: 2,
    pumpkin: 2,
  };
  grant[nextSeed] = grant[nextSeed] + 1;
  return grant;
}

export function emptyHarvestBasket() {
  const basket = {};
  for (const type of CROP_ORDER) basket[type] = 0;
  return basket;
}
