import type { WorldDocument } from '../model/WorldDocument.ts';
import type { WorldValidationOptions } from '../model/WorldValidation.ts';
import { migrateWorldDocument } from './WorldMigrations.ts';
import { MAX_WORLD_JSON_BYTES, assertOptionsObject, positiveLimit } from '../model/WorldLimits.ts';

export interface WorldLoadOptions extends WorldValidationOptions { maxJsonBytes?: number; }
export const DEFAULT_MAX_JSON_BYTES = MAX_WORLD_JSON_BYTES;

/** Parse and validate into a detached object; replace active world only on success. */
export function loadWorldDocument(json: string, options: WorldLoadOptions = {}): WorldDocument {
  if (typeof json !== 'string') throw new TypeError('World JSON input must be a string.');
  assertOptionsObject(options);
  const maxBytes = positiveLimit(options.maxJsonBytes, MAX_WORLD_JSON_BYTES, 'maxJsonBytes');
  const byteLength = new TextEncoder().encode(json).byteLength;
  if (byteLength > maxBytes) {
    throw new RangeError('World JSON exceeds the configured size safety limit.');
  }
  let parsed: unknown;
  try { parsed = JSON.parse(json) as unknown; }
  catch { throw new SyntaxError('World JSON is malformed.'); }
  return migrateWorldDocument(parsed, options);
}
