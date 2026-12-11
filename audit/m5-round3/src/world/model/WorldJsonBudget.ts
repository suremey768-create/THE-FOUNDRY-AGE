import type { WorldDocument, WorldDocumentV1 } from './WorldDocument.ts';
import { MAX_WORLD_AUXILIARY_BYTES, MAX_WORLD_JSON_BYTES } from './WorldLimits.ts';
import { fullMapPolygon } from './WorldCoordinates.ts';

// Date.toISOString() uses at most 27 ASCII characters (extended year form).
export const RESERVED_UPDATED_AT = '+999999-12-31T23:59:59.999Z';

/** Reserve worst-case terrain growth so later sculpting cannot exhaust the JSON budget.
 * Shallow views avoid copying the two large numeric arrays just to measure metadata.
 */
export function checkWorldJsonBudget(document: WorldDocument | WorldDocumentV1): void {
  const terrain = document.terrain;
  // V1 acceptance preflights the V2 representation without changing the input.
  // There is no lossless migration of a full 1 MiB V1 payload plus new fields
  // under the same cap: reject that case precisely, retaining its original data.
  const target = document.schemaVersion === 1 ? { ...document, schemaVersion: 2,
    buildableAreas: [fullMapPolygon(document.dimensions)], restrictedAreas: [] } : document;
  const auxiliary = { ...target, terrain: { ...terrain, elevations: [], paint: { ...terrain.paint, materialIndices: [] } } };
  const encoder = new TextEncoder();
  const actualTimestampBytes = encoder.encode(JSON.stringify(document.metadata.updatedAt)).byteLength;
  const reserve = Math.max(0, RESERVED_UPDATED_AT.length + 2 - actualTimestampBytes);
  const bytes = encoder.encode(JSON.stringify(auxiliary)).byteLength + reserve;
  if (bytes > MAX_WORLD_AUXILIARY_BYTES) throw new RangeError(document.schemaVersion === 1
    ? 'Legacy map requires more than the 1 MiB V2 metadata budget after migration and timestamp reservation. Original data is unchanged; shorten metadata in a copy before importing.'
    : 'Map metadata, polygons and composition exceed the 1 MiB JSON budget including timestamp reservation.');
  if (bytes + terrain.elevations.length * 7 + terrain.paint.materialIndices.length * 4 > MAX_WORLD_JSON_BYTES) {
    throw new RangeError('Map exceeds the 48 MiB JSON budget including reserved terrain edits.');
  }
}
