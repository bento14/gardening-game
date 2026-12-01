// The three crops. Each pays off on its own schedule: the quick radish, the
// steady sunflower and the slow pumpkin that is worth the wait.
export const CROPS = {
  radish: {
    key: 'radish',
    name: 'Radish',
    short: 'Rad',
    waterings: 2,
    points: 15,
    leaf: '#4da34a',
    sprout: '#8fd07a',
    ripe: '#e2453c',
    ripeDark: '#b32d26',
    seed: '#f2e3c9',
  },
  sunflower: {
    key: 'sunflower',
    name: 'Sunflower',
    short: 'Sun',
    waterings: 3,
    points: 25,
    leaf: '#3e8f3e',
    sprout: '#7ec850',
    ripe: '#f7c531',
    ripeDark: '#c98f1b',
    seed: '#6b4a2f',
  },
  pumpkin: {
    key: 'pumpkin',
    name: 'Pumpkin',
    short: 'Pum',
    waterings: 5,
    points: 50,
    leaf: '#2f7d32',
    sprout: '#66bb5a',
    ripe: '#ff8c1a',
    ripeDark: '#d96c00',
    seed: '#efe6c8',
  },
};

export const CROP_ORDER = ['radish', 'sunflower', 'pumpkin'];

// Growth stage of a planted crop: seed, sprout, growing, or ripe.
export function stageOf(crop) {
  if (!crop) return 'empty';
  if (crop.water >= crop.def.waterings) return 'ripe';
  if (crop.water === 0) return 'seed';
  if (crop.water * 2 < crop.def.waterings) return 'sprout';
  return 'growing';
}

// A fresh planted crop record for a bed. ripeAt is the world time the crop
// ripened, so the autopilot (and a player) can let it stand a while.
export function newCrop(type) {
  return { type, def: CROPS[type], water: 0, damage: 0, withered: false, ripeAt: null };
}
