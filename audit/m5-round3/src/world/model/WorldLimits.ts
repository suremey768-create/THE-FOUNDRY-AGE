/** Safety ceilings, not a claim of mobile-safe performance. */
export const MAX_WORLD_DIMENSION = 2048;
export const MAX_TERRAIN_SAMPLES = 4_194_304;
// Compact JSON: at most 7 bytes per int16 sample and 4 per paint index,
// including commas. Even the sample ceiling plus 1 MiB of other data fits.
export const MAX_WORLD_JSON_BYTES = 48 * 1024 * 1024;
export const MAX_WORLD_AUXILIARY_BYTES = 1024 * 1024;

export interface WorldSizeLimits {
  maxDimension?: number;
  maxTerrainSamples?: number;
}

export function positiveLimit(value: unknown, hardLimit: number, name: string): number {
  if (value === undefined) return hardLimit;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} limit option must be a positive finite safe integer.`);
  }
  return Math.min(value, hardLimit);
}

export function assertOptionsObject(options: unknown): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Limit options must be an object.');
}

export type WorldSizeCheck =
  | { valid: true; width: number; depth: number; sampleCount: number; cellCount: number }
  | { valid: false; code: 'invalid-dimensions' | 'terrain-too-large'; message: string };

/** Shared by forms, factories and loaders. Call BEFORE allocating terrain arrays. */
export function checkWorldSize(width: unknown, depth: unknown, limits: WorldSizeLimits = {}): WorldSizeCheck {
  assertOptionsObject(limits);
  const maxDimension = positiveLimit(limits.maxDimension, MAX_WORLD_DIMENSION, 'maxDimension');
  const maxSamples = positiveLimit(limits.maxTerrainSamples, MAX_TERRAIN_SAMPLES, 'maxTerrainSamples');
  if (typeof width !== 'number' || typeof depth !== 'number'
    || !Number.isSafeInteger(width) || !Number.isSafeInteger(depth)
    || width < 1 || depth < 1 || width > maxDimension || depth > maxDimension) {
    return { valid: false, code: 'invalid-dimensions', message: `Width and depth must be integers from 1 to ${maxDimension} metres.` };
  }
  const sampleCount = (width + 1) * (depth + 1);
  if (sampleCount > maxSamples) {
    return { valid: false, code: 'terrain-too-large', message: `Terrain needs ${sampleCount.toLocaleString()} samples; the configured limit is ${maxSamples.toLocaleString()}.` };
  }
  return { valid: true, width, depth, sampleCount, cellCount: width * depth };
}
