import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { ACTIVE_MAP_KEY, BACKUP_MAP_KEY, LEGACY_MAP_KEY, COMMIT_PREFIX, restoreSavedWorld, saveActiveWorld, type WorldStorage } from '../../src/world/serialization/BrowserWorldStore.ts';

class MemoryStorage implements WorldStorage {
  data = new Map<string, string>();
  get length() { return this.data.size; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  fail: (key: string) => boolean = () => false;
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { if (this.fail(key)) throw new Error('Quota exceeded'); this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
}
const document = (name: string) => createFlatPlainWorldDocument({ width: 17, depth: 13, name, mapId: name });

test('last successfully saved custom map restores with permissions and terrain', () => {
  const storage = new MemoryStorage(), a = document('A'), b = document('B');
  b.terrain.elevations[0] = 25;
  b.restrictedAreas = [[{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }]];
  saveActiveWorld(storage, a); saveActiveWorld(storage, b);
  assert.deepEqual(restoreSavedWorld(storage).document, b);
  saveActiveWorld(storage, document('C'));
  assert.equal(restoreSavedWorld(storage).document?.metadata.name, 'C');
  assert.equal([...storage.data.keys()].filter(key => key.startsWith('tfa-map:snapshot:')).length, 2);
});

test('quota failures at snapshot, backup and manifest writes preserve the previous committed save', () => {
  for (const fail of [(key: string) => key.startsWith('tfa-map:snapshot:'), (key: string) => key === BACKUP_MAP_KEY, (key: string) => key === ACTIVE_MAP_KEY]) {
    const storage = new MemoryStorage(); saveActiveWorld(storage, document('A'));
    const pointer = storage.getItem(ACTIVE_MAP_KEY);
    storage.fail = fail;
    assert.throws(() => saveActiveWorld(storage, document('B')), /previous valid save is unchanged/);
    assert.equal(storage.getItem(ACTIVE_MAP_KEY), pointer);
    assert.equal(restoreSavedWorld(storage).document?.metadata.name, 'A');
  }
});

test('missing/corrupt snapshots and manifest recover the prior valid map without deleting data', () => {
  for (const failure of ['corrupt', 'missing', 'manifest']) {
    const storage = new MemoryStorage(); saveActiveWorld(storage, document('A')); saveActiveWorld(storage, document('B'));
    const pointer = JSON.parse(storage.getItem(ACTIVE_MAP_KEY)!);
    if (failure === 'corrupt') storage.data.set(pointer.current, '{not-json');
    else if (failure === 'missing') storage.data.delete(pointer.current);
    else storage.data.set(ACTIVE_MAP_KEY, 'broken manifest');
    const before = new Map(storage.data);
    assert.equal(restoreSavedWorld(storage).document?.metadata.name, failure === 'manifest' ? 'B' : 'A');
    assert.ok(restoreSavedWorld(storage).warning);
    assert.deepEqual(storage.data, before);
  }
});

test('legacy V1 save migrates; empty/disabled/malformed storage safely falls back', () => {
  const storage = new MemoryStorage();
  assert.equal(restoreSavedWorld(storage).document, null);
  const { buildableAreas: _a, restrictedAreas: _r, ...base } = document('Legacy');
  storage.data.set(LEGACY_MAP_KEY, JSON.stringify({ ...base, schemaVersion: 1 }));
  assert.equal(restoreSavedWorld(storage).document?.schemaVersion, 2);
  storage.data.set(LEGACY_MAP_KEY, 'broken');
  assert.equal(restoreSavedWorld(storage).document, null);
  const disabled: WorldStorage = { length: 0, key: () => null, getItem: () => { throw new Error('Access denied'); }, setItem: () => { throw new Error('Access denied'); }, removeItem: () => {} };
  assert.equal(restoreSavedWorld(disabled).document, null);
  assert.ok(restoreSavedWorld(disabled).warning);
});

test('invalid save never touches storage and does not replace the prior valid map', () => {
  const storage = new MemoryStorage(); saveActiveWorld(storage, document('A'));
  const before = new Map(storage.data), invalid = document('B'); invalid.terrain.elevations.pop();
  assert.throws(() => saveActiveWorld(storage, invalid), /Invalid world document/);
  assert.deepEqual(storage.data, before);
});

test('corrupt and missing manifests do not accumulate snapshots across recovery/save cycles', () => {
  for (const failure of ['corrupt', 'missing']) {
    const storage = new MemoryStorage(); saveActiveWorld(storage, document('A')); saveActiveWorld(storage, document('B'));
    for (const name of ['C', 'D', 'E']) {
      if (failure === 'corrupt') storage.data.set(ACTIVE_MAP_KEY, 'broken');
      else storage.data.delete(ACTIVE_MAP_KEY);
      const recovered = restoreSavedWorld(storage).document;
      assert.ok(recovered);
      saveActiveWorld(storage, document(name));
      assert.equal(restoreSavedWorld(storage).document?.mapId, name);
      const manifest = JSON.parse(storage.getItem(ACTIVE_MAP_KEY)!);
      assert.equal(JSON.parse(storage.getItem(manifest.previous)!).mapId, recovered.mapId);
      assert.equal([...storage.data.keys()].filter(key => key.startsWith('tfa-map:snapshot:')).length, 2);
    }
  }
});

test('both missing/corrupt manifests salvage owned snapshots read-only and retain the salvaged predecessor on save', () => {
  for (const mode of ['corrupt', 'missing']) {
    const storage = new MemoryStorage(); saveActiveWorld(storage, document('A')); saveActiveWorld(storage, document('B'));
    for (const key of [ACTIVE_MAP_KEY, BACKUP_MAP_KEY]) {
      if (mode === 'missing') storage.data.delete(key); else storage.data.set(key, 'broken');
    }
    const before = new Map(storage.data), recovered = restoreSavedWorld(storage).document;
    assert.ok(recovered); assert.deepEqual(storage.data, before);
    saveActiveWorld(storage, document('C'));
    const current = JSON.parse(storage.getItem(ACTIVE_MAP_KEY)!);
    assert.equal(JSON.parse(storage.getItem(current.previous)!).mapId, recovered.mapId);
    assert.equal([...storage.data.keys()].filter(key => key.startsWith('tfa-map:snapshot:')).length, 2);
  }
});

test('quota failures after corrupt-manifest recovery never delete old snapshots or the only valid recovery copy', () => {
  for (const fail of [(key: string) => key.startsWith('tfa-map:snapshot:'), (key: string) => key === BACKUP_MAP_KEY, (key: string) => key === ACTIVE_MAP_KEY]) {
    const storage = new MemoryStorage(); saveActiveWorld(storage, document('A')); saveActiveWorld(storage, document('B'));
    storage.data.set(ACTIVE_MAP_KEY, 'broken'); storage.data.set('unrelated:user-data', 'keep');
    const snapshots = new Map([...storage.data].filter(([key]) => key.startsWith('tfa-map:snapshot:')));
    const recovered = restoreSavedWorld(storage).document;
    storage.fail = fail;
    assert.throws(() => saveActiveWorld(storage, document('C')), /previous valid save is unchanged/);
    for (const [key, value] of snapshots) assert.equal(storage.getItem(key), value);
    assert.equal(restoreSavedWorld(storage).document?.mapId, recovered?.mapId);
    assert.equal(storage.getItem('unrelated:user-data'), 'keep');
  }
});

test('legacy recovery remains a valid predecessor and unrelated keys survive pruning', () => {
  const storage = new MemoryStorage(); storage.data.set(LEGACY_MAP_KEY, JSON.stringify(document('Legacy')));
  storage.data.set('user:keep', 'data');
  saveActiveWorld(storage, document('A'));
  assert.equal(restoreSavedWorld(storage).warning, undefined);
  const manifest = JSON.parse(storage.getItem(ACTIVE_MAP_KEY)!);
  storage.data.set(manifest.current, 'broken');
  assert.equal(restoreSavedWorld(storage).document?.mapId, 'Legacy');
  saveActiveWorld(storage, document('B')); saveActiveWorld(storage, document('C'));
  assert.equal(storage.getItem('user:keep'), 'data'); assert.ok(storage.getItem(LEGACY_MAP_KEY));
  assert.equal([...storage.data.keys()].filter(key => key.startsWith('tfa-map:snapshot:')).length, 3, 'Corrupt snapshot is retained for explicit recovery.');
});
