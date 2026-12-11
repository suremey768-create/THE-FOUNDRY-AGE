/**
 * Deterministic pseudo-random helpers.
 *
 * The prototype uses no textures and no external assets; all surface variety
 * comes from seeded procedural noise, which keeps runs reproducible and makes
 * the scatter layout verifiable (see Perimeter.report()).
 */

/** mulberry32: small, fast, seedable PRNG returning [0, 1). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable hash of integer lattice coordinates to [0, 1). */
export function hash2(ix: number, iy: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 0x9e3779b9) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/** Stable string hash (djb2), used to derive per-content-type RNG seeds. */
export function hashString(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = (Math.imul(h, 33) + text.charCodeAt(i)) >>> 0;
  }
  return h >>> 0;
}

/** Hermite smoothstep between `low` and `high`. */
export function smoothstep(low: number, high: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/** Smooth value noise on an integer lattice. */
export function valueNoise2(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Fractal (fBm) value noise in [0, 1]. */
export function fbm2(x: number, y: number, octaves = 3): number {
  let value = 0;
  let amplitude = 0.5;
  let total = 0;
  let fx = x;
  let fy = y;
  for (let octave = 0; octave < octaves; octave++) {
    value += valueNoise2(fx, fy) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    fx *= 2.03;
    fy *= 2.03;
  }
  return value / total;
}
