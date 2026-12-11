import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { serializeWorldDocument } from '../../src/world/serialization/WorldSerializer.ts';
import { loadWorldDocument } from '../../src/world/serialization/WorldLoader.ts';
import { saveActiveWorld, restoreSavedWorld } from '../../src/world/serialization/BrowserWorldStore.ts';
import { MAX_TERRAIN_SAMPLES, MAX_WORLD_AUXILIARY_BYTES, MAX_WORLD_JSON_BYTES } from '../../src/world/model/WorldLimits.ts';
import { validateWorldDocument } from '../../src/world/model/WorldValidation.ts';
import { NewMapDraft } from '../../src/editor/NewMapDraft.ts';

function memoryStorage() {
  const data = new Map<string, string>();
  return { get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); } };
}

test('audited 1300x1300 map exports compact JSON and completes import and browser-store reload', () => {
  const document = createFlatPlainWorldDocument({ width: 1300, depth: 1300, name: 'Read-only audit export probe' });
  assert.equal(Buffer.byteLength(JSON.stringify(document, null, 2)), 33_825_013);
  const json = serializeWorldDocument(document);
  assert.ok(Buffer.byteLength(json) < 32 * 1024 * 1024, 'Compact export must resolve the audited whitespace overhead.');
  const imported = loadWorldDocument(json);
  const storage = memoryStorage();
  saveActiveWorld(storage, imported);
  assert.equal(serializeWorldDocument(restoreSavedWorld(storage).document!), json);
});

test('sample ceiling with worst-case int16/paint data completes export/import and browser-store reload', () => {
  assert.ok(MAX_TERRAIN_SAMPLES * 11 + MAX_WORLD_AUXILIARY_BYTES < MAX_WORLD_JSON_BYTES);
  const draft = new NewMapDraft(); draft.setDimensions(2047, 2047); draft.allowWholeMap();
  const document = draft.createDocument();
  // Use worst-case encoded int16 samples while keeping world-space heights valid.
  document.dimensions.maxElevation = 1000;
  document.terrain.elevationOffsetMetres = 3276.8;
  document.terrain.elevations.fill(-32768);
  document.terrain.paint.materialPalette = Array.from({ length: 256 }, (_, i) => `material.${i}`);
  document.terrain.paint.materialIndices.fill(255);
  const json = serializeWorldDocument(document);
  assert.ok(Buffer.byteLength(json) < MAX_WORLD_JSON_BYTES);
  const imported = loadWorldDocument(json);
  assert.equal(imported.terrain.elevations.length, MAX_TERRAIN_SAMPLES);
  assert.equal(imported.terrain.elevations.at(-1), -32768); assert.equal(imported.terrain.paint.materialIndices.at(-1), 255);
  assert.equal(serializeWorldDocument(imported), json);
  const storage = memoryStorage(); saveActiveWorld(storage, imported);
  assert.equal(serializeWorldDocument(restoreSavedWorld(storage).document!), json);
});

test('oversized auxiliary data is rejected consistently by creation, validation, serialization and import', () => {
  const description = 'x'.repeat(MAX_WORLD_AUXILIARY_BYTES);
  assert.throws(() => createFlatPlainWorldDocument({ width: 1, depth: 1, name: description }), /1 MiB/);
  const document = createFlatPlainWorldDocument({ width: 1, depth: 1 }); document.metadata.description = description;
  assert.ok(validateWorldDocument(document).some(issue => issue.code === 'world-json-budget'));
  assert.throws(() => serializeWorldDocument(document), /1 MiB/);
  assert.throws(() => loadWorldDocument(JSON.stringify(document)), /1 MiB/);
});
