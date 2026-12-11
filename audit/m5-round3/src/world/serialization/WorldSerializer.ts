import type { WorldDocument } from '../model/WorldDocument.ts';
import { assertValidWorldDocument, type WorldValidationOptions } from '../model/WorldValidation.ts';
import { MAX_WORLD_JSON_BYTES } from '../model/WorldLimits.ts';

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
    Object.keys(source).sort().forEach((key) => {
      if (source[key] !== undefined) sorted[key] = source[key];
    });
    return sorted;
  }
  return value;
}

/** Stable JSON suitable for export, version control and round-trip persistence. */
export function serializeWorldDocument(document: WorldDocument, options: WorldValidationOptions = {}): string {
  assertValidWorldDocument(document, options);
  // JSON's replacer sorts objects without cloning millions of numeric entries.
  const json = JSON.stringify(document, (_key, value: unknown) => canonicalize(value));
  if (new TextEncoder().encode(json).byteLength > MAX_WORLD_JSON_BYTES) throw new RangeError('Map exceeds the 48 MiB JSON limit.');
  return json;
}
