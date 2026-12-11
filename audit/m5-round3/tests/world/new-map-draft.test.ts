import test from 'node:test';
import assert from 'node:assert/strict';
import { NewMapDraft } from '../../src/editor/NewMapDraft.ts';
import { validateWorldDocument } from '../../src/world/model/WorldValidation.ts';

test('New Map draft creates a unique flat 500x400 V2 document with concave/disjoint/restricted regions', () => {
  const draft = new NewMapDraft(); draft.name = 'Factory frontier'; draft.setDimensions(500, 400);
  for (const p of [{ x: -200, z: -150 }, { x: 0, z: -150 }, { x: 0, z: -100 }, { x: -150, z: -100 }, { x: -150, z: 150 }, { x: -200, z: 150 }]) draft.addVertex(p);
  draft.finishPolygon();
  for (const p of [{ x: 100, z: 0 }, { x: 200, z: 0 }, { x: 200, z: 100 }, { x: 100, z: 100 }]) draft.addVertex(p);
  draft.finishPolygon(); draft.kind = 'restrictedAreas';
  for (const p of [{ x: 120, z: 20 }, { x: 130, z: 20 }, { x: 120, z: 30 }]) draft.addVertex(p);
  draft.finishPolygon();
  const a = draft.createDocument(), b = draft.createDocument();
  assert.deepEqual(validateWorldDocument(a), []); assert.notEqual(a.mapId, b.mapId);
  assert.equal(a.buildableAreas.length, 2); assert.equal(a.restrictedAreas.length, 1);
  assert.equal(a.terrain.elevations.length, 200901); assert.ok(a.terrain.elevations.every(v => v === 0));
  a.buildableAreas[0]![0]!.x = 0;
  assert.equal(draft.areas.buildableAreas[0]![0]!.x, -200);
});

test('invalid close/move/dimension changes leave previously committed draft polygons untouched', () => {
  const draft = new NewMapDraft(); draft.allowWholeMap();
  const before = structuredClone(draft.areas);
  assert.throws(() => draft.moveVertex({ kind: 'buildableAreas', index: 0 }, 0, { x: 1000, z: 0 }), /boundary/);
  assert.deepEqual(draft.areas, before);
  assert.throws(() => draft.setDimensions(100, 100), /Clear the draft/);
  assert.deepEqual(draft.dimensions, { width: 256, depth: 256 });
  draft.addVertex({ x: 0, z: 0 }); draft.addVertex({ x: 1, z: 1 }); draft.addVertex({ x: 2, z: 2 });
  assert.throws(() => draft.finishPolygon()); assert.deepEqual(draft.areas, before);
  assert.throws(() => draft.createDocument(), /unfinished/);
  draft.cancelPolygon(); draft.name = ' '; assert.throws(() => draft.createDocument(), /name/);
});

test('draft undo, cancel, vertex move, delete, clear and whole-map controls work without terrain allocation', () => {
  const draft = new NewMapDraft();
  draft.addVertex({ x: 0, z: 0 }); draft.addVertex({ x: 1, z: 0 }); draft.undoVertex(); assert.equal(draft.current.length, 1);
  draft.cancelPolygon(); assert.equal(draft.current.length, 0);
  draft.setDimensions(17, 13); draft.allowWholeMap();
  draft.moveVertex({ kind: 'buildableAreas', index: 0 }, 0, { x: -8, z: -6 });
  assert.equal(draft.areas.buildableAreas[0]![0]!.x, -8);
  draft.deleteSelected(); assert.equal(draft.areas.buildableAreas.length, 0);
  assert.throws(() => draft.createDocument(), /at least one/);
  draft.allowWholeMap(); draft.clear(); assert.deepEqual(draft.areas, { buildableAreas: [], restrictedAreas: [] });
  assert.throws(() => draft.setDimensions(2048, 2048), /samples/);
});
