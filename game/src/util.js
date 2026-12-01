// Small helpers shared by the whole game: a seeded random generator so a
// scene preset always builds the same vale, plus the usual math helpers.
export function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function pickRandom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
