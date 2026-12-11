import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { WorldBuildability, validateBuildabilityAreas } from '../../src/world/model/WorldBuildability.ts';
import { validateBuildabilityPolygon, preparePolygon, rectangleCoveredByUnion, pointInPolygon } from '../../src/world/geometry/PolygonGeometry.ts';
import type { WorldPolygon } from '../../src/world/model/WorldDocument.ts';
const rect = (x0: number, z0: number, x1: number, z1: number): WorldPolygon => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const cell = { minX: 0, maxX: 1, minZ: 0, maxZ: 1 };
const covers = (polygons: WorldPolygon[]) => rectangleCoveredByUnion(cell, polygons.map(preparePolygon));
const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

test('polygon validation rejects malformed, degenerate, repeated, crossing and out-of-bounds rings', () => {
  for (const polygon of [[], [{ x: 0, z: 0 }], [{ x: 0, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 2 }],
    rect(0, 0, 1, 1).concat({ x: 0, z: 0 }), [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 1, z: 1 }],
    [{ x: 0, z: 0 }, { x: 1, z: 1 }, { x: 0, z: 1 }, { x: 1, z: 0 }],
    rect(0, 0, 20, 1), [{ x: NaN, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }], [null, null, null]]) {
    assert.ok(validateBuildabilityPolygon(polygon, bounds).length, JSON.stringify(polygon));
  }
  assert.deepEqual(validateBuildabilityPolygon(rect(0, 0, 1, 1), bounds), []);
  assert.deepEqual(validateBuildabilityPolygon(rect(0, 0, 1, 1).reverse(), bounds), []);
  assert.ok(validateBuildabilityAreas({ buildableAreas: Array(65).fill(rect(0, 0, 1, 1)), restrictedAreas: [] }, { width: 20, depth: 20 }).length);
});

test('full map remains fully buildable including all edge cells and inclusive map corners', () => {
  const permissions = new WorldBuildability(createFlatPlainWorldDocument());
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) assert.equal(permissions.isCellBuildable(i, j), true);
  assert.equal(permissions.isPointBuildable(-128, 128), true);
  assert.equal(permissions.isCellBuildable(-1, 0), false);
  assert.equal(permissions.isPointBuildable(NaN, 0), false);
});

test('union coverage is joint coverage, independent of polygon order, overlap and winding', () => {
  const a = rect(0, 0, .5, 1), b = rect(.5, 0, 1, 1);
  assert.equal(covers([a]), false); assert.equal(covers([b]), false);
  for (const polygons of [[a, b], [b, a], [a.slice().reverse(), b], [a, b, a]]) assert.equal(covers(polygons), true);
  assert.equal(covers([rect(0, 0, .6, 1), rect(.4, 0, 1, 1)]), true);
  assert.equal(covers([[{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }],
    [{ x: 1, z: 1 }, { x: 0, z: 1 }, { x: 1, z: 0 }]]), true);
});

test('union rejects narrow gaps and uncovered holes even when every corner is inside', () => {
  assert.equal(covers([rect(0, 0, .5, 1), rect(.500000000001, 0, 1, 1)]), false);
  assert.equal(covers([rect(0, 0, 1, .4), rect(0, .6, 1, 1), rect(0, 0, .4, 1), rect(.6, 0, 1, 1)]), false);
  const notch: WorldPolygon = [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: .6, z: 1 },
    { x: .6, z: .4 }, { x: .4, z: .4 }, { x: .4, z: 1 }, { x: 0, z: 1 }];
  assert.ok(rect(0, 0, 1, 1).every(p => pointInPolygon(p, notch)));
  assert.equal(covers([notch]), false);
  assert.equal(covers([notch, rect(.4, .4, .6, 1)]), true);
});

test('concave L, disjoint islands, and fractional/odd-size cell coordinates work', () => {
  const doc = createFlatPlainWorldDocument({ width: 9, depth: 7 });
  doc.buildableAreas = [[{ x: -4.5, z: -3.5 }, { x: -.5, z: -3.5 }, { x: -.5, z: -2.5 },
    { x: -3.5, z: -2.5 }, { x: -3.5, z: .5 }, { x: -4.5, z: .5 }], rect(2.5, 1.5, 4.5, 3.5)];
  const p = new WorldBuildability(doc);
  assert.equal(p.isCellBuildable(0, 0), true);
  assert.equal(p.isCellBuildable(0, 3), true);
  assert.equal(p.isCellBuildable(1, 1), false);
  assert.equal(p.isCellBuildable(8, 6), true);
  assert.equal(p.isCellBuildable(5, 4), false);
});

test('restriction enclosure, crossing, touching vertices/edges and tiny interior islands all block', () => {
  for (const restriction of [rect(.2, .2, .3, .3), rect(-1, -1, 2, 2), rect(1, 0, 2, 1),
    rect(1, 1, 2, 2), rect(.5, -.5, .6, 1.5)]) {
    const doc = createFlatPlainWorldDocument({ width: 10, depth: 10 });
    doc.restrictedAreas = [restriction];
    assert.equal(new WorldBuildability(doc).isRectangleBuildable(cell), false);
  }
  const doc = createFlatPlainWorldDocument({ width: 10, depth: 10 });
  doc.restrictedAreas = [rect(1.000000000001, 0, 2, 1)];
  assert.equal(new WorldBuildability(doc).isRectangleBuildable(cell), true);
});

test('multiple disjoint and overlapping restrictions subtract from every allowed region', () => {
  const doc = createFlatPlainWorldDocument({ width: 10, depth: 10 });
  doc.restrictedAreas = [rect(-4, -4, -3, -3), rect(2, 2, 3, 3), rect(2.5, 2.5, 4, 4)];
  const p = new WorldBuildability(doc);
  assert.equal(p.isPointBuildable(-3.5, -3.5), false);
  assert.equal(p.isPointBuildable(2.75, 2.75), false);
  assert.equal(p.isCellBuildable(5, 5), true);
  assert.equal(p.isCellBuildable(7, 7), false);
  assert.equal(p.isCellBuildable(1, 1), false);
});

test('sloped overlapping polygons require arrangement intersection events, not corner tests', () => {
  const lower: WorldPolygon = [{ x: -1, z: -1 }, { x: 2, z: -1 }, { x: 2, z: .2 }, { x: -1, z: 1.1 }];
  const upper: WorldPolygon = [{ x: -1, z: .2 }, { x: 2, z: 1.1 }, { x: 2, z: 2 }, { x: -1, z: 2 }];
  assert.equal(covers([lower, upper]), false);
  assert.equal(covers([lower, upper, rect(0, 0, 1, 1)]), true);
});

test('rectangular unions agree with an independent endpoint partition oracle', () => {
  let seed = 12345;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed % 7) / 6; };
  for (let trial = 0; trial < 80; trial++) {
    const boxes = Array.from({ length: 5 }, () => { const a = random(), b = random(), c = random(), d = random(); return { minX: Math.min(a, b), maxX: Math.max(a, b), minZ: Math.min(c, d), maxZ: Math.max(c, d) }; }).filter(b => b.minX < b.maxX && b.minZ < b.maxZ);
    const xs = [...new Set([0, 1, ...boxes.flatMap(b => [b.minX, b.maxX])])].sort((a, b) => a - b);
    const zs = [...new Set([0, 1, ...boxes.flatMap(b => [b.minZ, b.maxZ])])].sort((a, b) => a - b);
    let expected = true;
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const x = (xs[i - 1]! + xs[i]!) / 2, z = (zs[j - 1]! + zs[j]!) / 2;
      if (!boxes.some(b => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ)) expected = false;
    }
    assert.equal(covers(boxes.map(b => rect(b.minX, b.minZ, b.maxX, b.maxZ))), expected, `trial ${trial}`);
  }
});
