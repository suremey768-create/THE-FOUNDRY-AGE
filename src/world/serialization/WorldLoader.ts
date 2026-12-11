import type { WorldDocumentV1 } from '../model/WorldDocument.ts';
import { assertValidWorldDocument, type WorldValidationOptions } from '../model/WorldValidation.ts';

export interface WorldLoadOptions extends WorldValidationOptions { maxJsonBytes?: number; }
const DEFAULT_MAX_JSON_BYTES = 32 * 1024 * 1024;

/** Parse and validate into a detached object; replace active world only on success. */
export function loadWorldDocument(json: string, options: WorldLoadOptions = {}): WorldDocumentV1 {
  if (typeof json !== 'string') throw new TypeError('World JSON input must be a string.');
  const byteLength = new TextEncoder().encode(json).byteLength;
  if (byteLength > (options.maxJsonBytes ?? DEFAULT_MAX_JSON_BYTES)) {
    throw new RangeError('World JSON exceeds the configured size safety limit.');
  }
  let parsed: unknown;
  try { parsed = JSON.parse(json) as unknown; }
  catch { throw new SyntaxError('World JSON is malformed.'); }
  assertValidWorldDocument(parsed, options);
  return JSON.parse(JSON.stringify(parsed)) as WorldDocumentV1;
}
