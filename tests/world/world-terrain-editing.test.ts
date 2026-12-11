import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { World } from '../../src/game/World.ts';

test('terrain sample edits update canonical document and rendered elevation stats', () => {
  const world = new World(createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' }));
  const center = 128 * 257 + 128;
  world.applyHeightSamples([{ index: center, value: 25 }]);
  world.finishHeightEdit();
  assert.equal(world.document.terrain.elevations[center], 25);
  assert.equal(world.elevationStats().max, 2.5);
  world.applyHeightSamples([{ index: center, value: 0 }]);
  world.finishHeightEdit();
  assert.equal(world.elevationStats().max, 0);
  world.dispose();
});

test('validated same-size map import replaces the terrain document safely', () => {
  const world = new World(createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' }));
  const imported = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z', name: 'Imported test map' });
  imported.terrain.elevations[128 * 257 + 128] = 12;
  world.replaceDocument(imported);
  assert.equal(world.document.metadata.name, 'Imported test map');
  assert.ok(Math.abs(world.elevationStats().max - 1.2) < 1e-5);
  world.dispose();
});

test('different map dimensions are rejected before replacing active map', () => {
  const world = new World(createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' }));
  const imported = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z', width: 128, depth: 128 });
  assert.throws(() => world.replaceDocument(imported), /dimensions must match/);
  assert.equal(world.document.dimensions.width, 256);
  world.dispose();
});
