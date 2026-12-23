// A small seeded random number generator (mulberry32): the same seed gives
// the same race, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [0, n). */
export function randomInt(random, n) {
  return Math.floor(random() * n);
}

/** Pick one entry of `weights` (an array of [value, weight]) by weight. */
export function weightedPick(random, weights) {
  let total = 0;
  for (const [, weight] of weights) total += weight;
  let roll = random() * total;
  for (const [value, weight] of weights) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return weights[weights.length - 1][0];
}
