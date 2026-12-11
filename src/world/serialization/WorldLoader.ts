import type { WorldDocumentV1 } from '../model/WorldDocument';
import { assertValidWorldDocument, type WorldValidationOptions } from '../model/WorldValidation';

export interface WorldLoadOptions extends WorldValidationOptions {
  maxJsonBytes?: number;
}
const DEFAULT_MAX_JSON_BYTES = 32 * 1024 * 1024;

/**
 * Parses and validates into a detached object. The active world must only be
 * replaced after this function returns successfully (atomic load contract).
 */
export function loadWorldDocument(json: string, options: WorldLoadOptions = {}): WorldDocumentV1 {
  if (typeof json !== 'string') throw new TypeError('World JSON input must be a string.');
  const byteLength = new TextEncoder().encode(json).byteLength;
  if (byteLength > (options.maxJsonBytes ?? DEFAULT_MAX_JSON_BYTES)) {
    throw new RangeError('World JSON exceeds the configured size safety limit.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new SyntaxError('World JSON is malformed.');
  }

  assertValidWorldDocument(parsed, options);
  return JSON.parse(JSON.stringify(parsed)) as WorldDocumentV1;
}
