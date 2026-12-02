// The six crops of Sprout Keeper. Each pays off on its own schedule and
// loves one season: harvest it in its season and it pays half again as much.
//   - Radish: quick and cheap, the Spring sprinter.
//   - Carrot: steady Spring roots, ready a little later.
//   - Sunflower: tall Summer gold, worth the wait.
//   - Tomato: Summer vines that fruit in clusters.
//   - Corn: tall Summer stalks, a mid-season earner between tomato and pumpkin.
//   - Pumpkin: the slow Autumn giant, the biggest payout of all.
export const CROPS = {
  radish: {
    key: 'radish',
    name: 'Radish',
    short: 'Rad',
    season: 'Spring',
    seasonTag: 'Spr',
    waterings: 2,
    points: 15,
    coins: 6,
    seedCost: 3,
    leaf: '#3f8f3e',
    sprout: '#8fd07a',
    ripe: '#e2453c',
    ripeDark: '#b32d26',
    seed: '#f2e3c9',
  },
  carrot: {
    key: 'carrot',
    name: 'Carrot',
    short: 'Car',
    season: 'Spring',
    seasonTag: 'Spr',
    waterings: 3,
    points: 20,
    coins: 8,
    seedCost: 4,
    leaf: '#2f7d32',
    sprout: '#66bb5a',
    ripe: '#ff7f2a',
    ripeDark: '#d95f00',
    seed: '#e8b06a',
  },
  sunflower: {
    key: 'sunflower',
    name: 'Sunflower',
    short: 'Sun',
    season: 'Summer',
    seasonTag: 'Sum',
    waterings: 3,
    points: 25,
    coins: 10,
    seedCost: 5,
    leaf: '#3e8f3e',
    sprout: '#7ec850',
    ripe: '#f7c531',
    ripeDark: '#c98f1b',
    seed: '#6b4a2f',
  },
  tomato: {
    key: 'tomato',
    name: 'Tomato',
    short: 'Tom',
    season: 'Summer',
    seasonTag: 'Sum',
    waterings: 4,
    points: 35,
    coins: 14,
    seedCost: 6,
    leaf: '#2e7d32',
    sprout: '#5cb85c',
    ripe: '#e63946',
    ripeDark: '#a8242f',
    seed: '#f4d35e',
  },
  corn: {
    key: 'corn',
    name: 'Corn',
    short: 'Cor',
    seasonTag: 'Sum',
    season: 'Summer',
    waterings: 4,
    points: 30,
    coins: 12,
    seedCost: 7,
    leaf: '#3a7d2c',
    sprout: '#7cc24e',
    ripe: '#ffd23e',
    ripeDark: '#d9a400',
    seed: '#f7e8b0',
  },
  pumpkin: {
    key: 'pumpkin',
    name: 'Pumpkin',
    short: 'Pum',
    season: 'Autumn',
    seasonTag: 'Aut',
    waterings: 5,
    points: 50,
    coins: 20,
    seedCost: 8,
    leaf: '#2f7d32',
    sprout: '#66bb5a',
    ripe: '#ff8c1a',
    ripeDark: '#d96c00',
    seed: '#efe6c8',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'sunflower', 'tomato', 'corn', 'pumpkin'];

// The payout multiplier for harvesting a crop in the given season: 1.5 in
// its own season, 1.0 otherwise. This is the game's central choice — plant
// for now, or hold a bed for the season's favourite.
export function seasonBonusFor(type, season) {
  return CROPS[type].season === season ? 1.5 : 1;
}

// Growth stage of a planted crop: seed, sprout, growing, or ripe.
export function stageOf(crop) {
  if (!crop) return 'empty';
  if (crop.water >= crop.def.waterings) return 'ripe';
  if (crop.water === 0) return 'seed';
  if (crop.water * 2 < crop.def.waterings) return 'sprout';
  return 'growing';
}

// A fresh planted crop record for a bed. ripeAt is the world time the crop
// ripened, so the garden can let it stand a while before picking.
export function newCrop(type) {
  return { type, def: CROPS[type], water: 0, damage: 0, withered: false, ripeAt: null };
}
