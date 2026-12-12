// Seeded RNG (mulberry32) so every run — and every screenshot state — is reproducible
// from a single integer seed. The whole game draws randomness through one Rng instance.

export class Rng {
  constructor(seed) {
    this.state = (seed >>> 0) || 0x9e3779b9;
    this.seed = this.state;
  }

  // Next float in [0, 1).
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Integer in [min, max] inclusive.
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  // True with probability p.
  chance(p) {
    return this.next() < p;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  // Weighted pick: entries are [value, weight] pairs.
  weighted(entries) {
    let total = 0;
    for (const [, w] of entries) total += w;
    let roll = this.next() * total;
    for (const [value, w] of entries) {
      roll -= w;
      if (roll <= 0) return value;
    }
    return entries[entries.length - 1][0];
  }

  // In-place Fisher–Yates shuffle; returns the same array for chaining.
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // A shuffled copy, leaving the input untouched.
  shuffled(list) {
    return this.shuffle([...list]);
  }

  // n distinct elements sampled without replacement.
  sample(list, n) {
    return this.shuffled(list).slice(0, Math.min(n, list.length));
  }
}

// Parse ?seed= from the page URL; fall back to a time-based seed for normal play.
export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed >>> 0 : (Date.now() % 2147483647) >>> 0;
}

export function shotFromUrl() {
  return new URLSearchParams(location.search).get('shot');
}
