import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { Terrain } from '../../src/game/Terrain.ts';
import { World } from '../../src/game/World.ts';

test('runtime terrain is derived from the 256m flat-plain document', () => {
  const document = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' });
  const terrain = new Terrain(new THREE.MeshStandardMaterial({ vertexColors: true }), document);
  assert.deepEqual(terrain.footprint(), { width: 256, depth: 256 });
  assert.deepEqual(terrain.elevationStats(), { min: 0, max: 0, range: 0 });
  terrain.dispose();
});

test('world accepts validated documents and audits document dimensions', () => {
  const document = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' });
  const world = new World(document);
  assert.deepEqual(world.footprint(), { width: 256, depth: 256 });
  assert.equal(world.buildableCellAudit().cells, 65536);
  assert.equal(world.buildableCellAudit().allBuildable, true);
  world.dispose();
});

test('runtime terrain applies quantized elevation samples from the document', () => {
  const document = createFlatPlainWorldDocument({ now: '2026-12-11T00:00:00.000Z' });
  document.terrain.elevations[128 * 257 + 128] = 25;
  const terrain = new Terrain(new THREE.MeshStandardMaterial({ vertexColors: true }), document);
  const stats = terrain.elevationStats();
  assert.equal(stats.max, 2.5);
  assert.equal(stats.min, 0);
  terrain.dispose();
});
