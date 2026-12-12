// Seeded random numbers, so every level's maze is the same for every player
// and a run can be replayed exactly (the demo walk relies on this).

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    // mulberry32: tiny, fast, good enough for maze carving
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngInt(rng, maxExclusive) {
  return Math.floor(rng() * maxExclusive);
}

export function shuffled(rng, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rngInt(rng, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A stable 0..1 hash per cell, used for wall speckles and floor variation so
// the art never flickers between frames.
export function cellHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
