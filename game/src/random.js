// Emberbound — seeded random helpers.
// One tiny generator drives map layout, shuffles, rewards and enemy intents,
// so a ?seed=N link always replays the exact same run.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  // xorshift32: small, fast, good enough for shuffling a deck.
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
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
    sample(list, count) {
      return this.shuffle(list).slice(0, count);
    },
  };
}

export function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get('seed'));
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return Math.floor(Math.random() * 900000) + 1000;
}
