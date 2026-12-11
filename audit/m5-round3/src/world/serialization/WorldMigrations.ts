import type { WorldDocument, WorldDocumentV1 } from '../model/WorldDocument.ts';
import { fullMapPolygon } from '../model/WorldCoordinates.ts';
import { assertValidWorldDocument, validateLegacyWorldDocument, type WorldValidationOptions } from '../model/WorldValidation.ts';

/** Validate first; never mutate the caller's data or reinterpret a future version. */
export function migrateWorldDocument(value: unknown, options: WorldValidationOptions = {}): WorldDocument {
  const version = (value as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (version === 1) {
    const issues = validateLegacyWorldDocument(value, options);
    if (issues.length) throw new Error(`Invalid legacy world document:\n${issues.slice(0, 12).map(i => `${i.path}: ${i.message}`).join('\n')}`);
    const legacy = structuredClone(value as WorldDocumentV1);
    const migrated: WorldDocument = { ...legacy, schemaVersion: 2,
      buildableAreas: [fullMapPolygon(legacy.dimensions)], restrictedAreas: [] };
    assertValidWorldDocument(migrated, options);
    return migrated;
  }
  assertValidWorldDocument(value, options);
  return structuredClone(value);
}
