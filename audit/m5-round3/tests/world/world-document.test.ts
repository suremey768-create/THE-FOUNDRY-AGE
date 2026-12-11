import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { validateWorldDocument } from '../../src/world/model/WorldValidation.ts';
import { serializeWorldDocument } from '../../src/world/serialization/WorldSerializer.ts';
import { loadWorldDocument } from '../../src/world/serialization/WorldLoader.ts';

test('default world is the approved flat 256 m plain', () => {
  const world = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' });
  assert.equal(world.dimensions.width, 256);
  assert.equal(world.dimensions.depth, 256);
  assert.equal(world.terrain.elevations.length, 257 * 257);
  assert.equal(world.terrain.paint.materialIndices.length, 256 * 256);
  assert.ok(world.terrain.elevations.every((sample) => sample === 0));
  assert.deepEqual(validateWorldDocument(world), []);
});

test('serialization is deterministic and loading returns a detached round-trip', () => {
  const world = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' });
  const first = serializeWorldDocument(world);
  const second = serializeWorldDocument(world);
  assert.equal(first, second);
  const loaded = loadWorldDocument(first);
  assert.deepEqual(loaded, world);
  assert.notEqual(loaded, world);
  loaded.metadata.name = 'Changed copy';
  assert.notEqual(loaded.metadata.name, world.metadata.name);
});

test('validator rejects unsupported schema versions and invalid height samples', () => {
  const wrongVersion = createFlatPlainWorldDocument();
  Object.assign(wrongVersion, { schemaVersion: 3 });
  assert.ok(validateWorldDocument(wrongVersion).some((issue) => issue.code === 'unsupported-version'));

  const badHeight = createFlatPlainWorldDocument();
  badHeight.terrain.elevations[0] = 32768;
  assert.ok(validateWorldDocument(badHeight).some((issue) => issue.code === 'invalid-height-sample'));
});

test('validator rejects self-intersecting polygons and out-of-bounds instances', () => {
  const world = createFlatPlainWorldDocument();
  world.zones.push({
    id: 'zone-crossing',
    zoneTypeId: 'zone.residential',
    polygon: [
      { x: -10, z: -10 }, { x: 10, z: 10 },
      { x: -10, z: 10 }, { x: 10, z: -10 },
    ],
  });
  world.instances.push({
    id: 'instance-outside',
    assetId: 'building.test',
    kind: 'building',
    position: { x: 129, y: 0, z: 0 },
    rotationY: 0,
    scale: [1, 1, 1],
  });
  const issues = validateWorldDocument(world);
  assert.ok(issues.some((issue) => issue.code === 'polygon-self-intersection'));
  assert.ok(issues.some((issue) => issue.code === 'invalid-transform'));
});

test('loader rejects malformed, oversized and invalid world files', () => {
  assert.throws(() => loadWorldDocument('{not-json'), /malformed/);
  assert.throws(() => loadWorldDocument(' '.repeat(20), { maxJsonBytes: 10 }), /size safety limit/);
  const invalid = createFlatPlainWorldDocument();
  invalid.terrain.paint.materialIndices[0] = 99;
  assert.throws(() => loadWorldDocument(JSON.stringify(invalid)), /Invalid world document/);
});
