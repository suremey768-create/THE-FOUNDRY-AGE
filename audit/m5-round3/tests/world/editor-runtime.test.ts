import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TerrainEditorSystem } from '../../src/editor/TerrainEditorSystem.ts';
import { ConstructionSystem } from '../../src/game/ConstructionSystem.ts';
import { InputController } from '../../src/game/InputController.ts';
import { CameraController } from '../../src/game/CameraController.ts';
import { World } from '../../src/game/World.ts';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { commitWorldChanges } from '../../src/game/WorldReplacement.ts';

class TestCanvas extends EventTarget {
  style = { cursor: '' };
  clientHeight = 400;
  getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 400 }; }
  setPointerCapture() {}
}
function event(type: string, properties: object = {}): Event {
  return Object.assign(new Event(type, { cancelable: true }), { clientX: 200, clientY: 200, pointerId: 1, pointerType: 'mouse', button: 0, ...properties });
}
function fixture() {
  const win = new EventTarget(); Object.assign(globalThis, { window: win });
  const canvas = new TestCanvas();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 1000);
  camera.position.set(0, 100, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const world = new World(createFlatPlainWorldDocument({ width: 40, depth: 40 }));
  return { win, canvas, camera, world, element: canvas as unknown as HTMLCanvasElement };
}

test('terrain brush stroke undo/redo, branching, cancel and second-pointer rollback preserve M4', () => {
  const f = fixture(); let edits = 0;
  const editor = new TerrainEditorSystem(f.element, f.camera, f.world, () => {}, () => {}, () => { edits++; });
  editor.setEnabled(true); editor.setRadius(2);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  const raised = structuredClone(f.world.document.terrain.elevations);
  assert.ok(raised.some(v => v > 0)); assert.equal(editor.canUndo, true); assert.equal(edits, 1);
  assert.equal(editor.undo(), true); assert.ok(f.world.document.terrain.elevations.every(v => v === 0));
  assert.equal(editor.redo(), true); assert.deepEqual(f.world.document.terrain.elevations, raised);
  editor.undo(); editor.setMode('lower');
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  assert.equal(editor.canRedo, false); assert.ok(f.world.document.terrain.elevations.some(v => v < 0));
  const before = structuredClone(f.world.document.terrain.elevations);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointercancel'));
  assert.deepEqual(f.world.document.terrain.elevations, before);
  f.canvas.dispatchEvent(event('pointerdown', { pointerType: 'touch' }));
  f.canvas.dispatchEvent(event('pointerdown', { pointerType: 'touch', pointerId: 2 }));
  f.win.dispatchEvent(event('pointerup', { pointerId: 2 })); f.win.dispatchEvent(event('pointerup'));
  assert.deepEqual(f.world.document.terrain.elevations, before);
  editor.dispose(); f.world.dispose();
});

test('terrain stroke history remains bounded and replacement discards pending indices only after success', () => {
  const f = fixture(); const editor = new TerrainEditorSystem(f.element, f.camera, f.world, () => {}, () => {});
  editor.setEnabled(true); editor.setRadius(2);
  for (let i = 0; i < 83; i++) { f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup')); }
  let count = 0; while (editor.undo()) count++;
  assert.equal(count, 80);
  editor.redo(); assert.equal(editor.canUndo, true);
  const invalid = createFlatPlainWorldDocument({ width: 32, depth: 24 }); invalid.terrain.elevations.pop();
  assert.throws(() => f.world.replaceDocument(invalid)); assert.equal(editor.canUndo, true);
  f.canvas.dispatchEvent(event('pointerdown'));
  f.world.replaceDocument(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
  editor.resetForWorldReplacement(); f.win.dispatchEvent(event('pointerup'));
  assert.equal(editor.canUndo, false); assert.equal(editor.canRedo, false);
  assert.ok(f.world.document.terrain.elevations.every(v => v === 0));
  editor.dispose(); f.world.dispose();
});

test('terrain sculpting respects imported heightfield offset on rectangular maps', () => {
  const f = fixture(), document = createFlatPlainWorldDocument({ width: 32, depth: 24 });
  document.terrain.elevationOffsetMetres = 2;
  f.world.replaceDocument(document);
  const editor = new TerrainEditorSystem(f.element, f.camera, f.world, () => {}, () => {});
  editor.setEnabled(true); editor.setRadius(2);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  const center = 12 * 33 + 16;
  assert.equal(f.world.document.terrain.elevations[center], 4);
  assert.ok(Math.abs(f.world.elevationStats().max - 2.4) < 1e-5);
  editor.undo(); assert.equal(f.world.elevationStats().max, 2);
  editor.dispose(); f.world.dispose();
});

test('construction preview and commit agree; occupancy, cancellation, editing shortcuts and reset work', () => {
  const f = fixture(); const construction = new ConstructionSystem(f.element, f.camera, () => {}, f.world);
  construction.setBuildMode(true);
  f.canvas.dispatchEvent(event('pointermove'));
  const preview = construction.group.getObjectByName('workshop-placement-preview') as THREE.Mesh;
  assert.equal((preview.material as THREE.MeshBasicMaterial).color.getHex(), 0x56d68b);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  assert.equal(construction.buildingCount, 1);
  assert.equal((preview.material as THREE.MeshBasicMaterial).color.getHex(), 0xe45c56);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  assert.equal(construction.buildingCount, 1);
  construction.setInteractionEnabled(false);
  f.win.dispatchEvent(event('keydown', { key: 'Delete' })); assert.equal(construction.buildingCount, 1);
  construction.setInteractionEnabled(true);
  const typed = event('keydown', { key: 'Backspace' }); Object.defineProperty(typed, 'target', { value: { tagName: 'INPUT' } });
  f.win.dispatchEvent(typed); assert.equal(construction.buildingCount, 1);
  f.win.dispatchEvent(event('keydown', { key: 'Delete' })); assert.equal(construction.buildingCount, 0);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointercancel'));
  assert.equal(construction.buildingCount, 0);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup')); assert.equal(construction.buildingCount, 1);
  const next = createFlatPlainWorldDocument({ width: 50, depth: 30 });
  const state = construction.prepareWorldReplacement(next.dimensions);
  assert.throws(() => commitWorldChanges([f.world.prepareReplacement(next), state,
    { commit: () => { throw new Error('fail'); }, rollback: () => {}, dispose: () => {} }]));
  assert.equal(construction.buildingCount, 1); assert.equal(construction.isBuildMode, true);
  commitWorldChanges([f.world.prepareReplacement(next), construction.prepareWorldReplacement(next.dimensions)]);
  construction.resetForWorldReplacement()();
  assert.equal(construction.buildingCount, 0); assert.equal(construction.isBuildMode, false);
  construction.setBuildMode(true);
  const grid = construction.group.getObjectByName('build-grid-1m') as THREE.LineSegments;
  grid.geometry.computeBoundingBox();
  assert.equal(grid.geometry.boundingBox!.max.x, 25); assert.equal(grid.geometry.boundingBox!.max.z, 15);
  construction.dispose(); f.world.dispose();
});

test('camera mouse, wheel, two-finger gestures survive tool handoff; modal suspension stops them', () => {
  const f = fixture(); const camera = new CameraController(); camera.setViewport(400, 400); camera.update(0);
  Object.assign(globalThis, { WheelEvent: { DOM_DELTA_LINE: 1, DOM_DELTA_PAGE: 2 } });
  const input = new InputController(f.element, camera);
  const azimuth = camera.azimuthDeg;
  f.canvas.dispatchEvent(event('pointerdown', { button: 2 }));
  f.win.dispatchEvent(event('pointermove', { clientX: 260 })); f.win.dispatchEvent(event('pointerup')); camera.update(2);
  assert.notEqual(camera.azimuthDeg, azimuth);
  const zoom = camera.zoomTargetUnits;
  f.canvas.dispatchEvent(event('wheel', { deltaY: -100, deltaMode: 0 })); assert.ok(camera.zoomTargetUnits < zoom);
  input.setPointerInputEnabled(false);
  f.canvas.dispatchEvent(event('pointerdown', { pointerType: 'touch', clientX: 100 }));
  f.canvas.dispatchEvent(event('pointerdown', { pointerType: 'touch', pointerId: 2, clientX: 300 }));
  const pinchZoom = camera.zoomTargetUnits;
  f.win.dispatchEvent(event('pointermove', { pointerType: 'touch', pointerId: 2, clientX: 350 }));
  assert.ok(camera.zoomTargetUnits < pinchZoom);
  input.setSuspended(true); const suspendedZoom = camera.zoomTargetUnits;
  f.canvas.dispatchEvent(event('wheel', { deltaY: 100, deltaMode: 0 }));
  assert.equal(camera.zoomTargetUnits, suspendedZoom);
  input.dispose(); f.world.dispose();
});

test('scene attachment failure preserves terrain history, pending samples, construction and the original grid', () => {
  const f = fixture(), construction = new ConstructionSystem(f.element, f.camera, () => {}, f.world);
  construction.setBuildMode(true); f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  construction.setInteractionEnabled(false);
  const editor = new TerrainEditorSystem(f.element, f.camera, f.world, () => {}, () => {}); editor.setEnabled(true);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  f.canvas.dispatchEvent(event('pointerdown'));
  const document = f.world.document, heights = [...document.terrain.elevations];
  const grid = construction.group.getObjectByName('build-grid-1m'), children = [...construction.group.children];
  const fail = () => { throw new Error('Injected grid attachment failure'); };
  construction.group.addEventListener('childadded', fail);
  const next = createFlatPlainWorldDocument({ width: 50, depth: 30 });
  assert.throws(() => commitWorldChanges([f.world.prepareReplacement(next), construction.prepareWorldReplacement(next.dimensions)]), /grid attachment/);
  assert.equal(f.world.document, document); assert.deepEqual(document.terrain.elevations, heights);
  assert.equal(editor.canUndo, true); assert.equal(construction.buildingCount, 1); assert.equal(construction.isBuildMode, true);
  assert.equal(construction.group.getObjectByName('build-grid-1m'), grid); assert.deepEqual(construction.group.children, children);
  assert.ok((editor as any).before.size > 0);
  f.win.dispatchEvent(event('pointerup')); assert.equal(editor.canUndo, true);
  construction.group.removeEventListener('childadded', fail); editor.dispose(); construction.dispose(); f.world.dispose();
});

test('post-commit terrain/grid/building disposal failures still allow history, occupancy and construction reset', () => {
  const f = fixture(), construction = new ConstructionSystem(f.element, f.camera, () => {}, f.world);
  construction.setBuildMode(true); f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup'));
  construction.setInteractionEnabled(false);
  const editor = new TerrainEditorSystem(f.element, f.camera, f.world, () => {}, () => {}); editor.setEnabled(true);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup')); assert.equal(editor.canUndo, true);
  const fail = () => { throw new Error('Injected old resource cleanup'); };
  f.world.terrainMesh.geometry.addEventListener('dispose', fail);
  const grid = construction.group.getObjectByName('build-grid-1m') as THREE.LineSegments;
  grid.geometry.addEventListener('dispose', fail);
  const building = construction.group.getObjectByName('test-industrial-workshop')!;
  (building.children[0] as THREE.Mesh).geometry.addEventListener('dispose', fail);
  const next = createFlatPlainWorldDocument({ width: 50, depth: 30 });
  const result = commitWorldChanges([f.world.prepareReplacement(next), construction.prepareWorldReplacement(next.dimensions)]);
  assert.equal(result.cleanupErrors.length, 2);
  editor.resetForWorldReplacement(); const cleanupConstruction = construction.resetForWorldReplacement();
  assert.throws(cleanupConstruction, /cleanup/i); assert.equal(editor.canUndo, false); assert.equal(editor.canRedo, false);
  assert.equal(construction.buildingCount, 0); assert.equal(construction.isBuildMode, false); assert.equal(building.parent, null);
  assert.equal(f.world.document.dimensions.width, 50);
  // No stale occupied cells prevent placement in the new world.
  editor.setEnabled(false); construction.setInteractionEnabled(true); construction.setBuildMode(true);
  f.canvas.dispatchEvent(event('pointerdown')); f.win.dispatchEvent(event('pointerup')); assert.equal(construction.buildingCount, 1);
  editor.dispose(); construction.dispose(); f.world.dispose();
});
