import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlatPlainWorldDocument as make } from '../../src/world/model/WorldDefaults.ts';
import { validateWorldDocument, validateLegacyWorldDocument } from '../../src/world/model/WorldValidation.ts';
import { checkWorldSize, MAX_WORLD_AUXILIARY_BYTES, MAX_WORLD_JSON_BYTES } from '../../src/world/model/WorldLimits.ts';
import { RESERVED_UPDATED_AT } from '../../src/world/model/WorldJsonBudget.ts';
import { loadWorldDocument } from '../../src/world/serialization/WorldLoader.ts';
import { serializeWorldDocument } from '../../src/world/serialization/WorldSerializer.ts';
import { migrateWorldDocument } from '../../src/world/serialization/WorldMigrations.ts';
import { saveActiveWorld, restoreSavedWorld, ACTIVE_MAP_KEY, BACKUP_MAP_KEY, COMMIT_PREFIX } from '../../src/world/serialization/BrowserWorldStore.ts';
import { World } from '../../src/game/World.ts';
import { commitWorldChanges, disposeResource, ownResource, ownInstancedMesh, collectDiagnostics } from '../../src/game/WorldReplacement.ts';
import { TerrainEditorSystem } from '../../src/editor/TerrainEditorSystem.ts';
import { ConstructionSystem } from '../../src/game/ConstructionSystem.ts';

class Store {
  data = new Map<string, string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}
const auxiliaryBytes = (d: ReturnType<typeof make>) => Buffer.byteLength(JSON.stringify({ ...d,
  terrain: { ...d.terrain, elevations: [], paint: { ...d.terrain.paint, materialIndices: [] } } }));

test('round3: non-finite and invalid limit options never disable absolute ceilings', () => {
  for (const value of [NaN, Infinity, -Infinity, -1, 0, 1.5, '10', null]) {
    for (const key of ['maxDimension', 'maxTerrainSamples']) {
      assert.throws(() => checkWorldSize(1, 1, { [key]: value } as any), /limit|option/i);
    }
    assert.throws(() => loadWorldDocument('{}', { maxJsonBytes: value } as any), /limit|option/i);
  }
});

test('round3: sparse terrain, paint and tags are rejected before a save can report success', () => {
  for (const missing of ['elevations', 'paint', 'tags']) {
    const d = make({ width: 1, depth: 1 });
    if (missing === 'elevations') delete d.terrain.elevations[0];
    if (missing === 'paint') delete d.terrain.paint.materialIndices[0];
    if (missing === 'tags') delete d.metadata.tags[0];
    const storage = new Store();
    assert.ok(validateWorldDocument(d).length, missing);
    assert.throws(() => saveActiveWorld(storage, d)); assert.equal(storage.length, 0);
  }
});

test('round3: timestamp growth is reserved before accepting an auxiliary-boundary document', () => {
  const d = make({ width: 1, depth: 1 }); d.metadata.updatedAt = 'x'; d.metadata.description = '';
  d.metadata.description = 'x'.repeat(MAX_WORLD_AUXILIARY_BYTES - auxiliaryBytes(d));
  // An accepted document must survive the application's ordinary timestamp update.
  if (!validateWorldDocument(d).length) {
    d.metadata.updatedAt = new Date().toISOString(); assert.doesNotThrow(() => serializeWorldDocument(d));
  } else assert.ok(validateWorldDocument(d).some(issue => issue.code === 'world-json-budget'));
});

test('round3: recovery repair never deletes a newer valid snapshot omitted by a damaged manifest', () => {
  const s = new Store(); saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'A' }));
  saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'B' }));
  const bKey = JSON.parse(s.getItem(ACTIVE_MAP_KEY)!).current;
  s.setItem(ACTIVE_MAP_KEY, 'corrupt');
  saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'C' }));
  assert.ok(s.getItem(bKey));
});

test('round3: snapshot without commit evidence is retained without automatic activation', () => {
  const s = new Store(); s.setItem('tfa-map:snapshot:unconfirmed', serializeWorldDocument(make({ width: 1, depth: 1 })));
  assert.equal(restoreSavedWorld(s).document, null); assert.equal(s.length, 1);
});

test('round3: partial terrain construction releases geometry while preserving active resources', () => {
  const world = new World(make({ width: 8, depth: 8 })), before = world.document;
  const original = THREE.PlaneGeometry.prototype.computeVertexNormals; let disposed = false;
  THREE.PlaneGeometry.prototype.computeVertexNormals = function () {
    this.addEventListener('dispose', () => { disposed = true; }); throw new Error('Injected terrain allocation follow-up failure');
  };
  try { assert.throws(() => world.prepareReplacement(make({ width: 10, depth: 6 }))); }
  finally { THREE.PlaneGeometry.prototype.computeVertexNormals = original; }
  assert.equal(world.document, before); assert.equal(disposed, true); world.dispose();
});

test('round3: rollback detaches a candidate reparented by a throwing attachment listener', () => {
  const world = new World(make({ width: 8, depth: 8 })), before = world.document, outside = new THREE.Group();
  world.group.addEventListener('childadded', e => { outside.add(e.child); throw new Error('Reparent failure'); });
  assert.throws(() => commitWorldChanges([world.prepareReplacement(make({ width: 10, depth: 6 }))]));
  assert.equal(world.document, before); assert.equal(outside.children.length, 0); world.dispose();
});

test('round3: reserved timestamp boundary survives repeated ordinary edits, Unicode and extended timestamps', () => {
  for (const unit of ['x', String.fromCodePoint(0x1f600)]) for (const delta of [-1, 0, 1]) {
    const d = make({ width: 1, depth: 1 }); d.metadata.updatedAt = RESERVED_UPDATED_AT; d.metadata.description = '';
    const available = MAX_WORLD_AUXILIARY_BYTES - auxiliaryBytes(d) + delta;
    const unitBytes = Buffer.byteLength(unit);
    d.metadata.description = unit.repeat(Math.floor(available / unitBytes)) + 'x'.repeat(available % unitBytes);
    assert.equal(!validateWorldDocument(d).length, delta <= 0);
    if (delta > 0) continue;
    const originalDescription = d.metadata.description;
    for (const stamp of ['x', '2026-12-12', new Date().toISOString(), RESERVED_UPDATED_AT]) {
      d.metadata.updatedAt = stamp;
      assert.equal(loadWorldDocument(serializeWorldDocument(d)).metadata.description, originalDescription);
    }
  }
});

test('round3: V1 near its migration-safe ceiling preserves every field and timestamp headroom', () => {
  const { buildableAreas: _a, restrictedAreas: _r, ...base } = make({ width: 1, depth: 1 });
  const legacy = { ...base, schemaVersion: 1 as const }; legacy.metadata.description = '';
  const initial = migrateWorldDocument(legacy), reserve = RESERVED_UPDATED_AT.length - legacy.metadata.updatedAt.length;
  legacy.metadata.description = 'x'.repeat(MAX_WORLD_AUXILIARY_BYTES - auxiliaryBytes(initial) - reserve);
  const before = structuredClone(legacy); assert.deepEqual(validateLegacyWorldDocument(legacy), []);
  const migrated = migrateWorldDocument(legacy); migrated.metadata.updatedAt = RESERVED_UPDATED_AT;
  assert.equal(auxiliaryBytes(migrated), MAX_WORLD_AUXILIARY_BYTES);
  assert.equal(loadWorldDocument(serializeWorldDocument(migrated)).metadata.description, legacy.metadata.description);
  assert.deepEqual(legacy, before);
  legacy.metadata.description += 'x'; assert.ok(validateLegacyWorldDocument(legacy).length);
  assert.throws(() => migrateWorldDocument(legacy), /Original data is unchanged/);
});

test('round3: caller options cannot raise hard byte limits or use malformed configurations', () => {
  const json = serializeWorldDocument(make({ width: 1, depth: 1, name: 'ASCII fixture' }));
  for (const delta of [-1, 0, 1]) {
    const padded = json + ' '.repeat(MAX_WORLD_JSON_BYTES - Buffer.byteLength(json) + delta);
    if (delta <= 0) assert.ok(loadWorldDocument(padded, { maxJsonBytes: MAX_WORLD_JSON_BYTES * 2 }));
    else assert.throws(() => loadWorldDocument(padded, { maxJsonBytes: MAX_WORLD_JSON_BYTES * 2 }), /size safety limit/);
  }
  for (const options of [null, [], 1]) {
    assert.throws(() => checkWorldSize(1, 1, options as any), /options/i);
    assert.throws(() => make(options as any), /options/i);
  }
  assert.throws(() => validateWorldDocument(make({ width: 1, depth: 1 }), { hasAsset: true } as any), /option/i);
});

test('round3: malformed programmatic documents and sparse nested arrays never reach storage', () => {
  const variants = [
    (d: any) => { delete d.terrain.paint.materialPalette[0]; },
    (d: any) => { d.buildableAreas[0][0].x = NaN; },
    (d: any) => { delete d.buildableAreas[0][0]; },
    (d: any) => { d.editor.cameraTarget = new Array(3); },
    (d: any) => { d.metadata.description = new Date(); },
    (d: any) => { d.metadata.tags[0] = undefined; },
    (d: any) => { d.circular = d; },
  ];
  for (const change of variants) {
    const d = make({ width: 1, depth: 1 }), s = new Store(); change(d);
    assert.ok(validateWorldDocument(d).length); assert.throws(() => saveActiveWorld(s, d)); assert.equal(s.length, 0);
  }
});

test('round3: nested instance cleanup and public listener identity remain safe after multiple failures', () => {
  const mesh = ownInstancedMesh(new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1));
  mesh.setColorAt(0, new THREE.Color()); ownInstancedMesh(mesh);
  const calls: string[] = [], fail = () => { throw new Error('Nested failure'); };
  mesh.addEventListener('dispose', fail); mesh.instanceMatrix.addEventListener('dispose', fail); mesh.instanceColor!.addEventListener('dispose', fail);
  mesh.addEventListener('dispose', () => { calls.push('mesh'); });
  mesh.instanceMatrix.addEventListener('dispose', () => { calls.push('matrix'); });
  mesh.instanceColor!.addEventListener('dispose', () => { calls.push('color'); });
  assert.ok(mesh.hasEventListener('dispose', fail)); mesh.removeEventListener('dispose', fail); assert.equal(mesh.hasEventListener('dispose', fail), false);
  const dispatcher = mesh.dispatchEvent;
  assert.throws(() => disposeResource(mesh), error => { assert.ok(error instanceof AggregateError); assert.equal(error.errors.length, 2); return true; });
  assert.deepEqual(calls, ['mesh', 'matrix', 'color']); assert.equal(mesh.dispatchEvent, dispatcher);
  mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
});

test('round3: core replacement finishes before cleanup and failing notifications; old state survives precommit failure', () => {
  Object.assign(globalThis, { window: new EventTarget() });
  class Canvas extends EventTarget { style = { cursor: '' }; }
  const world = new World(make({ width: 8, depth: 8 })), canvas = new Canvas() as unknown as HTMLCanvasElement;
  const errors: unknown[] = [], calls: string[] = [];
  const construction = new ConstructionSystem(canvas, new THREE.PerspectiveCamera(), () => { calls.push('construction'); throw new Error('Invalidation'); }, world);
  const editor = new TerrainEditorSystem(canvas, new THREE.PerspectiveCamera(), world, () => {}, () => { calls.push('history'); throw new Error('History'); });
  const root = (construction as any).createWorkshop({ width: 12, depth: 10 }); construction.group.add(root);
  (construction as any).buildings.push({ root, cells: [], footprint: { width: 12, depth: 10 } });
  (construction as any).occupied.add('0,0'); (editor as any).undoStack.push([{ index: 0, before: 0, after: 1 }]);
  let dirty = false, disposeConstruction = () => {};
  const state = () => { dirty = true; editor.resetForWorldReplacement(); disposeConstruction = construction.resetForWorldReplacement(); };
  assert.throws(() => commitWorldChanges([{ commit: () => { throw Error('Precommit'); }, rollback: () => {}, dispose: () => {} }], state));
  assert.equal(dirty, false); assert.equal(editor.canUndo, true); assert.equal(construction.buildingCount, 1);
  const oldGeometry = world.terrainMesh.geometry;
  oldGeometry.addEventListener('dispose', () => {
    assert.equal(dirty, true); assert.equal(editor.canUndo, false); assert.equal(construction.buildingCount, 0);
    assert.equal((construction as any).occupied.size, 0); assert.equal(root.parent, null);
  });
  const result = commitWorldChanges([world.prepareReplacement(make({ width: 10, depth: 6 }))], state);
  errors.push(...result.cleanupErrors);
  collectDiagnostics([disposeConstruction, () => editor.notifyWorldReplacement(), () => construction.notifyWorldReplacement(),
    () => { calls.push('status'); throw Error('Dirty publication'); }], errors);
  assert.equal(errors.length, 3); assert.deepEqual(calls, ['history', 'construction', 'status']);
  assert.equal(dirty, true); assert.equal(construction.buildingCount, 0); assert.equal(editor.canUndo, false);
  (construction as any).onInvalidate = () => {}; editor.dispose(); construction.dispose(); world.dispose();
});

test('round3: interruption at every storage write restores only a confirmed commit', () => {
  for (let failAt = 1; failAt <= 4; failAt++) {
    const s = new Store(); saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'A' }));
    const set = s.setItem.bind(s); let writes = 0, crashImage: Map<string, string> | undefined;
    s.setItem = (key, value) => { set(key, value); if (++writes === failAt) { crashImage = new Map(s.data); throw Error('Crash image'); } };
    try { saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'B' })); } catch { /* Simulate termination from captured bytes. */ }
    assert.ok(crashImage); const restarted = new Store(); restarted.data = crashImage;
    const before = new Map(restarted.data), restored = restoreSavedWorld(restarted);
    assert.equal(restored.document?.mapId, failAt < 3 ? 'A' : 'B'); assert.deepEqual(restarted.data, before);
  }
});

test('round3: confirmation quota is postcommit, old uncertain data and unrelated keys are never pruned', () => {
  const s = new Store(); saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'A' }));
  s.setItem('user:data', 'keep'); s.setItem('tfa-map:snapshot:unknown', serializeWorldDocument(make({ width: 1, depth: 1 })));
  const set = s.setItem.bind(s); s.setItem = (key, value) => { if (key.startsWith(COMMIT_PREFIX)) throw Error('Confirmation quota'); set(key, value); };
  const result = saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'B' }));
  assert.equal(result.diagnostics.length, 1); assert.equal(restoreSavedWorld(s).document?.mapId, 'B');
  assert.ok(s.getItem('tfa-map:snapshot:unknown')); assert.equal(s.getItem('user:data'), 'keep');
  s.setItem = set; saveActiveWorld(s, make({ width: 1, depth: 1, mapId: 'C' }));
  assert.ok(s.getItem('tfa-map:snapshot:unknown')); assert.equal(s.getItem('user:data'), 'keep');
});
