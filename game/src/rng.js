// A tiny seeded random-number source (mulberry32) so a shot seed always
// replays the same garden: the same pests, the same dawn bonuses, the same
// frame, every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small helper bag around one generator: ints, ranges, picks, shuffles.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // An integer in [0, n).
    int(n) {
      return Math.floor(next() * n);
    },
    // A float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // One element of a list, uniformly.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // A shuffled copy of a list (Fisher-Yates).
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
