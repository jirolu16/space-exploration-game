// A small seeded generator so one seed always deals the same sky:
// the same starfield, the same planet layout, the same secrets in the
// same places. Screenshots and play-tests stay reproducible.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    // xorshift32: cheap, deterministic, good enough for a starfield.
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

/** Pick one entry of `list` with the seeded generator. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A number between `min` and `max` from the seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
