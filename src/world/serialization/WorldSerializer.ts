import type { WorldDocumentV1 } from '../model/WorldDocument';
import { assertValidWorldDocument, type WorldValidationOptions } from '../model/WorldValidation';

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    Object.keys(source).sort().forEach((key) => {
      if (source[key] !== undefined) sorted[key] = canonicalize(source[key]);
    });
    return sorted;
  }
  return value;
}

/** Stable JSON suitable for export, version control and round-trip persistence. */
export function serializeWorldDocument(
  document: WorldDocumentV1,
  options: WorldValidationOptions = {},
): string {
  assertValidWorldDocument(document, options);
  return JSON.stringify(canonicalize(document), null, 2);
}
