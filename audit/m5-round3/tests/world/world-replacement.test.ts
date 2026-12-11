import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createFlatPlainWorldDocument } from '../../src/world/model/WorldDefaults.ts';
import { World } from '../../src/game/World.ts';
import { CameraController } from '../../src/game/CameraController.ts';
import { commitWorldChanges } from '../../src/game/WorldReplacement.ts';
import { disposeResource, ownResource } from '../../src/game/WorldReplacement.ts';
import { BufferGeometry } from 'three';

test('default terrain/perimeter geometry, colours and instance buffers exactly match M4 baseline', () => {
  const world = new World(createFlatPlainWorldDocument());
  const hash = createHash('sha256');
  world.group.traverse((object: any) => {
    if (!object.geometry) return;
    hash.update(object.name);
    for (const key of ['position', 'normal', 'uv', 'color']) {
      const array = object.geometry.attributes[key]?.array;
      if (array) hash.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
    }
    for (const array of [object.geometry.index?.array, object.instanceMatrix?.array, object.instanceColor?.array]) {
      if (array) hash.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
    }
  });
  assert.equal(hash.digest('hex'), 'edd8a96f1036a3ed3b4e8880a824df587b40d832a9783461d3a8e07304156c7f');
  assert.equal(world.perimeterReport().minClearance, .783);
  world.dispose();
});

test('rectangular replacement stages detached resources and adapts surroundings outside world bounds', () => {
  const world = new World(createFlatPlainWorldDocument());
  const before = world.document, mesh = world.terrainMesh;
  const candidate = createFlatPlainWorldDocument({ width: 500, depth: 400 });
  const change = world.prepareReplacement(candidate);
  assert.equal(world.document, before); assert.equal(world.terrainMesh, mesh);
  change.commit();
  assert.deepEqual(world.footprint(), { width: 500, depth: 400 });
  assert.equal(world.isCellBuildable(499, 399), true);
  assert.equal(world.isCellBuildable(500, 399), false);
  assert.ok(world.perimeterReport().minClearance > 0);
  const kerb = world.group.getObjectByName('boundary-kerb') as any;
  kerb.geometry.computeBoundingBox();
  assert.ok(kerb.geometry.boundingBox.max.x > 250);
  assert.ok(kerb.geometry.boundingBox.max.z > 200);
  change.dispose(); world.dispose();
});

test('commit failure rolls world and camera back and disposes candidates, not active resources', () => {
  const world = new World(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
  const camera = new CameraController(); camera.setViewport(800, 600); camera.setZoom(100); camera.panByPixels(5, 3, 600); camera.update(1);
  const before = world.document, mesh = world.terrainMesh, zoom = camera.zoomTargetUnits, position = camera.camera.position.clone();
  const worldChange = world.prepareReplacement(createFlatPlainWorldDocument({ width: 40, depth: 28 }));
  let oldDisposed = false;
  mesh.geometry.addEventListener('dispose', () => { oldDisposed = true; });
  assert.throws(() => commitWorldChanges([worldChange, camera.prepareWorldReplacement({ width: 40, depth: 28, maxElevation: 100 }),
    { commit: () => { throw new Error('Injected commit failure'); }, rollback: () => {}, dispose: () => {} }]), /Injected/);
  assert.equal(world.document, before); assert.equal(world.terrainMesh, mesh);
  assert.equal(oldDisposed, false); assert.equal(camera.zoomTargetUnits, zoom);
  assert.ok(camera.camera.position.distanceTo(position) < 1e-10);
  world.dispose();
});

test('camera preserves default framing and can fit a 500x400 map in both portrait views', () => {
  const baseline = new CameraController(); baseline.setViewport(390, 844);
  assert.equal(baseline.halfHeightUnits, 340);
  for (const mode of ['isometric', 'top'] as const) {
    const camera = new CameraController(); camera.setViewport(390, 844); camera.setViewMode(mode);
    camera.setWorldDimensions({ width: 500, depth: 400, maxElevation: 100 }, true); camera.update(2);
    assert.ok(camera.halfHeightUnits * (390 / 844) * 2 >= 500);
    assert.ok(camera.camera.far > 1800);
  }
});

test('throwing childadded during world activation restores old scene children and disposes detached candidates', () => {
  const world = new World(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
  const document = world.document, mesh = world.terrainMesh, children = [...world.group.children];
  let candidate: typeof mesh | undefined, candidateDisposed = false;
  world.group.addEventListener('childadded', event => {
    if (!children.includes(event.child)) {
      candidate = event.child as typeof mesh;
      candidate.geometry?.addEventListener('dispose', () => { candidateDisposed = true; });
      throw new Error('Injected childadded failure');
    }
  });
  assert.throws(() => commitWorldChanges([world.prepareReplacement(createFlatPlainWorldDocument({ width: 40, depth: 28 }))]), /childadded/);
  assert.equal(world.document, document); assert.equal(world.terrainMesh, mesh);
  assert.deepEqual(world.group.children, children);
  assert.ok(children.every(child => child.parent === world.group));
  assert.equal(candidate?.parent, null); assert.equal(candidateDisposed, true);
  world.dispose();
});

test('resource-disposal listener failure after activation does not report activation failure', () => {
  const world = new World(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
  let perimeterDisposed = false, materialDisposed = false, nextDisposed = false;
  (world.group.getObjectByName('perimeter-ground') as typeof world.terrainMesh).geometry.addEventListener('dispose', () => { perimeterDisposed = true; });
  (world.terrainMesh.material as import('three').Material).addEventListener('dispose', () => { materialDisposed = true; });
  world.terrainMesh.geometry.addEventListener('dispose', () => { throw new Error('Injected disposal failure'); });
  const result = commitWorldChanges([world.prepareReplacement(createFlatPlainWorldDocument({ width: 40, depth: 28 })),
    { commit: () => {}, rollback: () => {}, dispose: () => { nextDisposed = true; } }]);
  assert.equal(result.cleanupErrors.length, 1);
  assert.equal(perimeterDisposed, true); assert.equal(materialDisposed, true); assert.equal(nextDisposed, true);
  assert.equal(world.document.dimensions.width, 40);
  world.dispose();
});

test('a failing dispose listener does not skip renderer-like release or later listeners on the same resource', () => {
  const geometry = ownResource(new BufferGeometry()); const original = geometry.dispatchEvent;
  let release = 0, last = 0;
  geometry.addEventListener('dispose', () => { throw new Error('First listener failure'); });
  geometry.addEventListener('dispose', () => { release++; });
  geometry.addEventListener('dispose', () => { throw new Error('Second listener failure'); });
  geometry.addEventListener('dispose', () => { last++; });
  assert.throws(() => disposeResource(geometry), error => { assert.ok(error instanceof AggregateError); assert.equal(error.errors.length, 2); return true; });
  assert.equal(release, 1); assert.equal(last, 1); assert.equal(geometry.dispatchEvent, original);
  assert.equal(Object.hasOwn(geometry, 'dispatchEvent'), false);
});

test('secondary rollback/disposal errors do not skip restoring the world or cleaning later participants', () => {
  const world = new World(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
  const document = world.document, mesh = world.terrainMesh, children = [...world.group.children];
  let cleaned = false;
  assert.throws(() => commitWorldChanges([world.prepareReplacement(createFlatPlainWorldDocument({ width: 40, depth: 28 })),
    { commit: () => { throw new Error('Primary failure'); }, rollback: () => { throw new Error('Secondary rollback'); }, dispose: () => { throw new Error('Secondary cleanup'); } },
    { commit: () => {}, rollback: () => {}, dispose: () => { cleaned = true; } }]), error => {
    assert.ok(error instanceof AggregateError); assert.match(error.message, /Primary failure/); assert.equal(error.errors.length, 3); return true;
  });
  assert.equal(world.document, document); assert.equal(world.terrainMesh, mesh); assert.deepEqual(world.group.children, children);
  assert.equal(cleaned, true); world.dispose();
});

test('second candidate attachment and old-child removal failures restore exact parent/child state', () => {
  for (const eventName of ['childadded', 'childremoved'] as const) {
    const world = new World(createFlatPlainWorldDocument({ width: 32, depth: 24 }));
    const document = world.document, children = [...world.group.children]; let events = 0;
    const fail = () => { events++; if (eventName === 'childremoved' || events === 2) throw new Error('Scene listener failure'); };
    world.group.addEventListener(eventName, fail);
    assert.throws(() => commitWorldChanges([world.prepareReplacement(createFlatPlainWorldDocument({ width: 40, depth: 28 }))]), /Scene listener/);
    assert.equal(world.document, document); assert.deepEqual(world.group.children, children);
    assert.ok(children.every(child => child.parent === world.group));
    world.group.removeEventListener(eventName, fail); world.dispose();
  }
});

test('viewport resize preserves intentional close-up and pan while allowing a full-map zoom-out', () => {
  const camera = new CameraController(); camera.setViewport(844, 390);
  camera.setWorldDimensions({ width: 500, depth: 400, maxElevation: 100 }, true); camera.update(2);
  camera.setZoom(90); camera.panByPixels(10, 15, 390); camera.update(3);
  const center = (camera as any).centerTarget.clone();
  camera.setViewport(390, 844);
  assert.equal(camera.zoomTargetUnits, 90); assert.ok((camera as any).centerTarget.equals(center));
  camera.setZoom(Infinity); assert.ok(camera.zoomTargetUnits > 770);
});

test('orientation resize preserves fitted map and updates the zoom ceiling in both camera views', () => {
  for (const mode of ['isometric', 'top'] as const) {
    const camera = new CameraController(); camera.setViewport(844, 390); camera.setViewMode(mode);
    camera.setWorldDimensions({ width: 500, depth: 400, maxElevation: 100 }, true); camera.update(2);
    for (const [width, height] of [[390, 844], [844, 390], [390, 844]]) {
      camera.setViewport(width!, height!); camera.update(2); camera.camera.updateMatrixWorld();
      const cornersVisible = () => [[-250, -200], [-250, 200], [250, -200], [250, 200]].every(([x, z]) => {
        const p = camera.camera.position.clone().set(x!, 0, z!).project(camera.camera);
        return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
      });
      assert.equal(cornersVisible(), true, `${mode} fitted at ${width}x${height}`);
      camera.setZoom(Infinity); camera.update(3); camera.camera.updateMatrixWorld();
      assert.equal(cornersVisible(), true, `${mode} zoom ceiling at ${width}x${height}`);
      camera.fitMap(); camera.update(2);
    }
  }
});
