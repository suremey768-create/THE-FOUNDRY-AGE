import test from 'node:test';
import assert from 'node:assert/strict';
import type { WorldDocumentV1 } from '../../src/world/model/WorldDocument.ts';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { fullMapPolygon } from '../../src/world/model/WorldCoordinates.ts';
import { checkWorldSize } from '../../src/world/model/WorldLimits.ts';
import { migrateWorldDocument } from '../../src/world/serialization/WorldMigrations.ts';
import { loadWorldDocument } from '../../src/world/serialization/WorldLoader.ts';
import { serializeWorldDocument } from '../../src/world/serialization/WorldSerializer.ts';

function legacyFixture(): WorldDocumentV1 {
  const { buildableAreas: _allowed, restrictedAreas: _blocked, ...base } = createFlatPlainWorldDocument({ width: 17, depth: 13, now: '2026-12-11', mapId: 'legacy-custom' });
  const legacy: WorldDocumentV1 = { ...base, schemaVersion: 1 };
  legacy.terrain.elevations[3] = -12;
  legacy.metadata.description = 'Preserve me';
  legacy.metadata.tags.push('custom');
  legacy.roads.push({ id: 'road', roadTypeId: 'test', width: 2, points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }] });
  legacy.zones.push({ id: 'zone', zoneTypeId: 'test', polygon: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 0, z: 2 }], properties: { test: true } });
  legacy.waterBodies.push({ id: 'water', materialId: 'water.test', elevation: 1, polygon: [{ x: -2, z: -2 }, { x: -1, z: -2 }, { x: -2, z: -1 }] });
  legacy.instances.push({ id: 'tree', kind: 'environment', assetId: 'tree.test', position: { x: 0, y: 2, z: 0 }, rotationY: 1, scale: [1, 2, 1] });
  return legacy;
}

test('V1 migration preserves every existing field, is detached, and adds full-map permissions', () => {
  const source = legacyFixture();
  const before = structuredClone(source);
  const migrated = migrateWorldDocument(source);
  assert.equal(migrated.schemaVersion, 2);
  assert.deepEqual(migrated.buildableAreas, [fullMapPolygon(source.dimensions)]);
  assert.deepEqual(migrated.restrictedAreas, []);
  const { buildableAreas: _allowed, restrictedAreas: _blocked, ...rest } = migrated;
  assert.deepEqual({ ...rest, schemaVersion: 1 }, source);
  migrated.terrain.elevations[3] = 0;
  migrated.roads[0]!.points[0]!.x = 4;
  assert.deepEqual(source, before);
});

test('loader migrates V1 JSON and V2 round-trips deterministically without migrating twice', () => {
  const migrated = loadWorldDocument(JSON.stringify(legacyFixture()));
  const json = serializeWorldDocument(migrated);
  assert.equal(serializeWorldDocument(loadWorldDocument(json)), json);
  assert.deepEqual(migrateWorldDocument(migrated), migrated);
});

test('malformed legacy, incomplete V2 and future versions are rejected rather than repaired', () => {
  const invalid = legacyFixture();
  invalid.terrain.elevations.pop();
  assert.throws(() => migrateWorldDocument(invalid), /Invalid legacy/);
  assert.throws(() => migrateWorldDocument({ ...createFlatPlainWorldDocument(), buildableAreas: undefined }), /buildableAreas/);
  assert.throws(() => migrateWorldDocument({ ...legacyFixture(), schemaVersion: 99 }), /schemaVersion/);
});

test('dimension/sample preflight preserves ceilings, supports rectangles, and rejects before allocation', () => {
  assert.deepEqual(checkWorldSize(500, 400), { valid: true, width: 500, depth: 400, sampleCount: 200901, cellCount: 200000 });
  assert.equal(checkWorldSize(2047, 2047).valid, true);
  assert.equal(checkWorldSize(2048, 2048).valid, false);
  for (const n of [0, -1, 1.5, NaN, Infinity, 2049, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => createFlatPlainWorldDocument({ width: n, depth: 1 }), RangeError);
  }
  assert.equal(checkWorldSize(4, 4, { maxTerrainSamples: 25 }).valid, true);
  assert.throws(() => createFlatPlainWorldDocument({ width: 5, depth: 4, maxTerrainSamples: 25 }), /samples/);
  assert.equal(checkWorldSize(2049, 1, { maxDimension: 10000 }).valid, false);
  const rectangular = createFlatPlainWorldDocument({ width: 500, depth: 400 });
  assert.equal(rectangular.terrain.elevations.length, 200901);
  assert.deepEqual(loadWorldDocument(serializeWorldDocument(rectangular)), rectangular);
});
