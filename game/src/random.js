// Seeded randomness: the same seed always deals the same river, so a
// screenshot staged from a seed is a real frame of a real game, not a pose.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pick one entry from `weighted` ([value, weight] pairs) with `rng`. */
export function pickWeighted(rng, weighted) {
  let total = 0;
  for (const [, w] of weighted) total += w;
  let roll = rng() * total;
  for (const [v, w] of weighted) {
    roll -= w;
    if (roll <= 0) return v;
  }
  return weighted[weighted.length - 1][0];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
