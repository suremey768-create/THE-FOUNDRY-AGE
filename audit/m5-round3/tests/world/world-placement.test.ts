import test from 'node:test';
import assert from 'node:assert/strict';
import { worldToCell, cellCenter, rotateFootprint, checkPlacement, cellKey } from '../../src/game/ConstructionGrid.ts';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { WorldBuildability } from '../../src/world/model/WorldBuildability.ts';

function grid(width = 256, depth = 256) {
  const document = createFlatPlainWorldDocument({ width, depth });
  const permissions = new WorldBuildability(document);
  return { document, width, depth, isCellBuildable: (i: number, j: number) => permissions.isCellBuildable(i, j) };
}

test('grid conversions preserve legacy inclusive edges, cell centres and non-finite rejection', () => {
  const size = { width: 256, depth: 256 };
  assert.deepEqual(worldToCell(-128, -128, size), { i: 0, j: 0 });
  assert.deepEqual(worldToCell(128, 128, size), { i: 255, j: 255 });
  assert.deepEqual(cellCenter({ i: 0, j: 0 }, size), { x: -127.5, y: 0, z: -127.5 });
  for (const [x, z] of [[-128.01, 0], [0, 128.01], [NaN, 0], [0, Infinity]]) assert.equal(worldToCell(x!, z!, size), null);
});

test('rectangular and odd-sized maps round-trip every cell centre without swapping axes', () => {
  for (const size of [{ width: 500, depth: 400 }, { width: 17, depth: 13 }]) {
    for (let i = 0; i < size.width; i++) for (let j = 0; j < size.depth; j++) {
      const p = cellCenter({ i, j }, size);
      assert.deepEqual(worldToCell(p.x, p.z, size), { i, j });
    }
  }
});

test('placement checks every cell, map edges, occupied cells, malformed anchors and rotation', () => {
  const g = grid();
  const footprint = { width: 12, depth: 10 };
  const occupied = new Set<string>();
  assert.equal(checkPlacement({ i: 0, j: 0 }, footprint, occupied, g).valid, true);
  assert.equal(checkPlacement({ i: 244, j: 246 }, footprint, occupied, g).cells.length, 120);
  assert.equal(checkPlacement({ i: 245, j: 246 }, footprint, occupied, g).reason, 'out-of-bounds');
  assert.equal(checkPlacement({ i: 246, j: 244 }, rotateFootprint(footprint), occupied, g).valid, true);
  occupied.add(cellKey(11, 9));
  assert.equal(checkPlacement({ i: 0, j: 0 }, footprint, occupied, g).reason, 'occupied');
  occupied.clear();
  assert.equal(checkPlacement({ i: 0, j: 0 }, footprint, occupied, g).valid, true);
  assert.equal(checkPlacement({ i: NaN, j: 0 }, footprint, occupied, g).valid, false);
  assert.equal(checkPlacement({ i: 0, j: 0 }, { width: 0, depth: 2 }, occupied, g).valid, false);
});

test('footprints with permitted centres but protruding corners are rejected; rotation rechecks cells', () => {
  const doc = createFlatPlainWorldDocument({ width: 20, depth: 20 });
  doc.buildableAreas = [[{ x: -10, z: -10 }, { x: 2, z: -10 }, { x: 2, z: -8 }, { x: -8, z: -8 }, { x: -8, z: 10 }, { x: -10, z: 10 }]];
  const permissions = new WorldBuildability(doc);
  const g = { ...doc.dimensions, isCellBuildable: (i: number, j: number) => permissions.isCellBuildable(i, j) };
  const footprint = { width: 12, depth: 2 };
  assert.equal(checkPlacement({ i: 0, j: 0 }, footprint, new Set(), g).valid, true);
  assert.equal(checkPlacement({ i: 0, j: 0 }, rotateFootprint(footprint), new Set(), g).valid, true);
  assert.equal(permissions.isPointBuildable(-8.5, -8.5), true);
  assert.equal(checkPlacement({ i: 0, j: 0 }, { width: 3, depth: 3 }, new Set(), g).reason, 'not-buildable');
  assert.equal(checkPlacement({ i: 1, j: 0 }, rotateFootprint(footprint), new Set(), g).reason, 'not-buildable');
});

test('placement uses union coverage and forbids a restriction inside any covered cell', () => {
  const doc = createFlatPlainWorldDocument({ width: 4, depth: 4 });
  doc.buildableAreas = [[{ x: -2, z: -2 }, { x: -.5, z: -2 }, { x: -.5, z: 2 }, { x: -2, z: 2 }],
    [{ x: -.5, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -.5, z: 2 }]];
  let permissions = new WorldBuildability(doc);
  const g = { ...doc.dimensions, isCellBuildable: (i: number, j: number) => permissions.isCellBuildable(i, j) };
  assert.equal(checkPlacement({ i: 0, j: 0 }, { width: 4, depth: 4 }, new Set(), g).valid, true);
  doc.restrictedAreas = [[{ x: .1, z: .1 }, { x: .2, z: .1 }, { x: .1, z: .2 }]];
  permissions = new WorldBuildability(doc);
  assert.equal(checkPlacement({ i: 0, j: 0 }, { width: 4, depth: 4 }, new Set(), g).reason, 'not-buildable');
});
