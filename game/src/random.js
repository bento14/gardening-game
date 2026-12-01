// A small seeded generator (mulberry32) so one seed always plays the same
// way: the same seed gives the same run, and the same screenshots, every time.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** One of the values, picked by the generator. */
export function pick(rng, values) {
  return values[Math.floor(rng() * values.length)];
}
