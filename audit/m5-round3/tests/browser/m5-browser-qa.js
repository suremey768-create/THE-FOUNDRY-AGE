/** Run in a LOCAL Vite development page:
 * await (await import('/tests/browser/m5-browser-qa.js')).runM5BrowserQA()
 * Uses disposable same-origin iframes; never writes browser saves or prompts.
 * Synthetic PointerEvents/viewport sizes are not physical-device verification.
 */
export async function runM5BrowserQA() {
  const results = [];
  const assert = (value, message) => { if (!value) throw new Error(message); };
  for (const [width, height] of [[390, 844], [844, 390], [768, 1024], [1280, 800]]) {
    const frame = document.createElement('iframe');
    frame.style.cssText = `position:fixed;inset:0;width:${width}px;height:${height}px;z-index:99999;border:0`;
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.src = '/?debug=1&quality=low&qa=m5';
    document.body.append(frame);
    let game;
    try {
      await loaded;
      const win = frame.contentWindow, doc = frame.contentDocument;
      const paint = () => new Promise(resolve => win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)));
      await paint();
      game = win.__TFA__?.game;
      assert(game, 'Game did not start in QA iframe.');
      win.confirm = () => true; // Only the disposable iframe; no storage actions follow.
      const click = id => doc.getElementById(id).click();
      click('editor-toggle'); click('editor-new-map'); await paint();
      const controller = game.newMap, canvas = doc.getElementById('new-map-canvas');
      const dialog = doc.getElementById('new-map-dialog');
      assert(dialog.open, 'New Map dialog did not open.');
      assert(dialog.scrollWidth <= dialog.clientWidth, `Horizontal overflow at ${width}x${height}.`);
      assert(win.getComputedStyle(canvas).touchAction === 'none', 'Drawing permits browser page gestures.');
      assert([...dialog.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 48), 'Touch target under 48px.');
      const oldDocument = game.world.document, oldMesh = game.world.terrainMesh;
      const input = (id, value) => { const field = doc.getElementById(id); field.value = String(value); field.dispatchEvent(new win.Event('input', { bubbles: true })); };
      input('new-map-width', 500); input('new-map-depth', 400); input('new-map-name', 'M5 QA ephemeral'); await paint();
      const pointer = (event, x, z, id = 1, type = 'touch') => {
        const b = canvas.getBoundingClientRect(), t = controller.transform;
        canvas.dispatchEvent(new win.PointerEvent(event, { bubbles: true, cancelable: true, button: 0,
          pointerId: id, pointerType: type, clientX: b.left + t.left + (x + 250) * t.scale, clientY: b.top + t.top + (z + 200) * t.scale }));
      };
      const tap = (x, z, type = 'touch') => { pointer('pointerdown', x, z, 1, type); pointer('pointerup', x, z, 1, type); };
      pointer('pointerdown', 0, 0); pointer('pointerdown', 10, 10, 2);
      pointer('pointerup', 10, 10, 2); pointer('pointerup', 0, 0);
      assert(controller.draft.current.length === 0, 'Extra pointer committed a vertex.');
      for (const [x, z] of [[-220,-170],[-20,-170],[-20,-100],[-150,-100],[-150,160],[-220,160]]) tap(x, z, 'mouse');
      click('new-map-finish');
      for (const [x, z] of [[50,-70],[220,-70],[220,150],[50,150]]) tap(x, z);
      click('new-map-finish'); click('new-map-restricted');
      for (const [x, z] of [[80,0],[130,0],[130,50],[80,50]]) tap(x, z);
      click('new-map-finish'); click('new-map-select');
      pointer('pointerdown', 80, 0); pointer('pointermove', 65, -15); pointer('pointerup', 65, -15);
      assert(controller.draft.areas.restrictedAreas[0][0].x === 65, 'Touch vertex move failed.');
      const beforeInvalid = JSON.stringify(controller.draft.areas);
      pointer('pointerdown', 65, -15); pointer('pointermove', 900, 0); pointer('pointerup', 900, 0);
      assert(JSON.stringify(controller.draft.areas) === beforeInvalid, 'Invalid vertex move mutated a polygon.');
      assert(game.world.document === oldDocument && game.world.terrainMesh === oldMesh, 'Draft mutated the active world.');
      assert(!doc.getElementById('new-map-create').disabled, 'Valid draft cannot be created.');
      click('new-map-create'); await paint();
      const world = game.world;
      assert(!dialog.open && world.document.dimensions.width === 500 && world.document.dimensions.depth === 400, '500x400 creation failed.');
      assert(world.document.buildableAreas.length === 2 && world.document.restrictedAreas.length === 1, 'Polygons lost on creation.');
      assert(world.isBuildable(-180, 0) && !world.isBuildable(0, 0) && !world.isBuildable(100, 20), 'Runtime permissions differ from draft.');
      assert(game.hasUnsavedChanges && !game.terrainEditor.canUndo && world.perimeterReport().minClearance > 0, 'Replacement state reset/environment failed.');
      // Cross iframe boundaries through the receiving realm's clone so JSON
      // validation exercises document contents, not foreign object prototypes.
      const candidate = win.structuredClone(world.document); candidate.terrain.elevations.pop();
      const active = world.document, mesh = world.terrainMesh;
      let rejected = false;
      try { game.replaceActiveWorld(candidate); } catch { rejected = true; }
      assert(rejected && world.document === active && world.terrainMesh === mesh, 'Invalid replacement changed active state.');
      click('editor-new-map'); click('new-map-full');
      assert(controller.draft.areas.buildableAreas.length === 1, 'Whole-map shortcut failed.');
      click('new-map-delete'); assert(controller.draft.areas.buildableAreas.length === 0, 'Delete selected failed.');
      click('new-map-full'); click('new-map-clear');
      assert(controller.draft.areas.buildableAreas.length === 0, 'Clear all failed.');
      input('new-map-width', 500); input('new-map-depth', 400); await paint();
      tap(0, 0); tap(40, 0); click('new-map-undo'); assert(controller.draft.current.length === 1, 'Undo last vertex failed.');
      click('new-map-cancel-polygon'); assert(controller.draft.current.length === 0, 'Cancel polygon failed.');
      input('new-map-width', 2048); input('new-map-depth', 2048);
      assert(doc.getElementById('new-map-create').disabled && doc.getElementById('new-map-estimate').textContent.includes('limit'), 'Sample budget not enforced.');
      click('new-map-cancel');
      assert(world.document === active && world.terrainMesh === mesh, 'Canceled draft replaced the active map.');
      assert(win.scrollX === 0 && win.scrollY === 0, 'Drawing scrolled the body.');
      // Exercise Game's transaction boundary, including histories and runtime workshops.
      const previous = world.document, previousMesh = world.terrainMesh;
      const childFailure = () => { throw new Error('QA injected childadded'); };
      world.group.addEventListener('childadded', childFailure);
      const replacement = win.structuredClone(previous); replacement.mapId += '-replacement';
      let attachmentRejected = false;
      try { game.replaceActiveWorld(replacement); } catch { attachmentRejected = true; }
      world.group.removeEventListener('childadded', childFailure);
      assert(attachmentRejected && world.document === previous && world.terrainMesh === previousMesh, 'Attachment failure did not roll back active world.');
      game.terrainEditor.undoStack.push([{ index: 0, before: 0, after: 1 }]);
      game.terrainEditor.historySamples = 1;
      const workshop = game.construction.createWorkshop({ width: 12, depth: 10 });
      game.construction.group.add(workshop);
      game.construction.buildings.push({ root: workshop, cells: [{ i: 0, j: 0 }], footprint: { width: 12, depth: 10 } });
      game.construction.occupied.add('0,0');
      previousMesh.geometry.addEventListener('dispose', () => { throw new Error('QA injected disposal'); });
      assert(game.replaceActiveWorld(replacement), 'Cleanup failure falsely reported activation failure.');
      assert(world.document.mapId === replacement.mapId && !game.terrainEditor.canUndo && game.construction.buildingCount === 0
        && game.construction.occupied.size === 0 && !workshop.parent, 'Committed replacement left stale tool/construction state.');
      assert(doc.getElementById('editor-status').textContent.toLowerCase().includes('cleanup'), 'Cleanup diagnostic is missing.');
      // Resize the actual iframe after fitting each view; no extra Fit Map call on resize.
      const camera = game.cameraController;
      for (const mode of ['isometric', 'top']) {
        frame.style.width = '844px'; frame.style.height = '390px'; await paint();
        camera.setViewMode(mode); camera.fitMap(); camera.update(2);
        frame.style.width = '390px'; frame.style.height = '844px'; await paint(); camera.update(2); camera.camera.updateMatrixWorld();
        const cornersVisible = () => [[-250,-200],[-250,200],[250,-200],[250,200]].every(([x,z]) => {
          const p = camera.camera.position.clone().set(x,0,z).project(camera.camera); return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
        });
        assert(cornersVisible(), `${mode} lost fitted framing after rotation.`);
        camera.setZoom(Infinity); camera.update(3); camera.camera.updateMatrixWorld();
        assert(cornersVisible(), `${mode} portrait zoom ceiling cannot frame all corners.`);
      }
      const { serializeWorldDocument } = await import('/src/world/serialization/WorldSerializer.ts');
      const { loadWorldDocument } = await import('/src/world/serialization/WorldLoader.ts');
      const exported = serializeWorldDocument(structuredClone(world.document));
      assert(serializeWorldDocument(loadWorldDocument(exported)) === exported, 'Browser export/import round trip failed.');
      results.push({ width, height, passed: true, checks: ['layout', 'mouse/touch rings', 'multi-touch', 'vertex validation', '500x400 creation', 'permissions', 'transaction failure', 'undo/cancel/delete/clear', 'sample cap', 'attachment rollback', 'cleanup/state reset', 'orientation/zoom ceiling', 'JSON round trip'] });
    } finally {
      game?.dispose(); frame.remove();
    }
  }
  return results;
}

/** Exercise real localStorage through a temporary namespace, preserving app saves.
 * Quota exceptions are injected at the storage boundary; no origin is filled up.
 */
export async function runM5BrowserStorageQA() {
  const { createFlatPlainWorldDocument } = await import('/src/world/model/WorldDefaults.ts');
  const { ACTIVE_MAP_KEY, BACKUP_MAP_KEY, saveActiveWorld, restoreSavedWorld } = await import('/src/world/serialization/BrowserWorldStore.ts');
  const namespace = `tfa-qa-remediation:${crypto.randomUUID()}:`;
  const keys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(key => key?.startsWith(namespace));
  let fail = () => false;
  const storage = { get length() { return keys().length; }, key: i => keys()[i]?.slice(namespace.length) ?? null,
    getItem: key => localStorage.getItem(namespace + key),
    setItem: (key, value) => { if (fail(key)) throw new DOMException('Injected QA quota', 'QuotaExceededError'); localStorage.setItem(namespace + key, value); },
    removeItem: key => localStorage.removeItem(namespace + key) };
  const doc = name => createFlatPlainWorldDocument({ width: 17, depth: 13, name, mapId: name });
  const assert = (value, message) => { if (!value) throw new Error(message); };
  try {
    saveActiveWorld(storage, doc('A')); saveActiveWorld(storage, doc('B'));
    for (const mode of ['corrupt', 'missing', 'both-missing']) {
      if (mode === 'corrupt') storage.setItem(ACTIVE_MAP_KEY, 'broken'); else storage.removeItem(ACTIVE_MAP_KEY);
      if (mode === 'both-missing') storage.removeItem(BACKUP_MAP_KEY);
      const recovered = restoreSavedWorld(storage).document; assert(recovered, 'Recovery failed.');
      saveActiveWorld(storage, doc(mode));
      const manifest = JSON.parse(storage.getItem(ACTIVE_MAP_KEY));
      assert(JSON.parse(storage.getItem(manifest.previous)).mapId === recovered.mapId, 'Recovered predecessor was not retained.');
      assert(keys().filter(key => key.slice(namespace.length).startsWith('tfa-map:snapshot:')).length === 2, 'Snapshot count grew after recovery.');
    }
    for (const predicate of [key => key.startsWith('tfa-map:snapshot:'), key => key === BACKUP_MAP_KEY, key => key === ACTIVE_MAP_KEY]) {
      const before = restoreSavedWorld(storage).document.mapId;
      fail = predicate; let rejected = false;
      try { saveActiveWorld(storage, doc('quota')); } catch { rejected = true; }
      fail = () => false;
      assert(rejected && restoreSavedWorld(storage).document.mapId === before, 'Quota failure lost a committed save.');
    }
    return { passed: true, checks: ['real localStorage reload', 'confirmed recovery records', 'two confirmed snapshot retention', 'snapshot/backup/manifest quota failures'], activeSavesChanged: false };
  } finally { for (const key of keys()) localStorage.removeItem(key); }
}

/** Round 3: exercise the actual Game entry point, UI callbacks and renderer.
 * All maps are disposable iframe state; no app saves are written.
 */
export async function runM5Round3QA() {
  const { createFlatPlainWorldDocument: make } = await import('/src/world/model/WorldDefaults.ts');
  const { serializeWorldDocument: serialize } = await import('/src/world/serialization/WorldSerializer.ts');
  const { loadWorldDocument: load } = await import('/src/world/serialization/WorldLoader.ts');
  const { MAX_WORLD_AUXILIARY_BYTES: cap } = await import('/src/world/model/WorldLimits.ts');
  const { RESERVED_UPDATED_AT } = await import('/src/world/model/WorldJsonBudget.ts');
  const assert = (value, message) => { if (!value) throw Error(message); };
  const results = [];
  for (const mode of ['history', 'construction', 'publication', 'multiple', 'metadata', 'renderer']) {
    const frame = document.createElement('iframe'); frame.style.cssText = 'position:fixed;width:844px;height:600px;inset:0;z-index:99999';
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.src = '/?debug=1&quality=low&qa=round3'; document.body.append(frame); await loaded;
    const win = frame.contentWindow;
    await new Promise(resolve => win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)));
    const game = win.__TFA__.game; win.confirm = () => true;
    const original = { history: game.terrainEditor.historyChanged, construction: game.construction.onInvalidate, status: game.updateMapStatus };
    try {
      if (['history', 'construction', 'publication', 'multiple'].includes(mode)) {
        const workshop = game.construction.createWorkshop({ width: 12, depth: 10 }); game.construction.group.add(workshop);
        game.construction.buildings.push({ root: workshop, cells: [{ i: 0, j: 0 }], footprint: { width: 12, depth: 10 } });
        game.construction.occupied.add('0,0'); game.terrainEditor.undoStack.push([{ index: 0, before: 0, after: 1 }]);
        const fail = () => { throw Error(`QA ${mode} notification failure`); };
        if (mode === 'history' || mode === 'multiple') game.terrainEditor.historyChanged = fail;
        if (mode === 'construction' || mode === 'multiple') game.construction.onInvalidate = fail;
        if (mode === 'publication' || mode === 'multiple') game.updateMapStatus = fail;
        if (mode === 'multiple') game.world.terrainMesh.geometry.addEventListener('dispose', fail);
        let sawConsistentState = false;
        game.world.terrainMesh.geometry.addEventListener('dispose', () => {
          sawConsistentState = game.hasUnsavedChanges && !game.terrainEditor.canUndo && !game.construction.buildingCount
            && game.construction.occupied.size === 0 && !workshop.parent;
        });
        assert(game.replaceActiveWorld(win.structuredClone(make({ width: 32, depth: 24, mapId: `round3-${mode}` }))), 'Committed replacement threw or returned false.');
        assert(sawConsistentState, 'Cleanup observed inconsistent core state.');
        assert(game.world.document.mapId === `round3-${mode}` && game.hasUnsavedChanges && !workshop.parent, 'Postcommit invariant failed.');
        assert(game.worldReplacementDiagnostics.length >= (mode === 'multiple' ? 4 : 1), 'Notification errors were not recorded.');
      } else if (mode === 'metadata') {
        const doc = make({ width: 40, depth: 40 }); doc.metadata.updatedAt = RESERVED_UPDATED_AT; doc.metadata.description = '';
        const measure = d => new TextEncoder().encode(JSON.stringify({ ...d, terrain: { ...d.terrain, elevations: [], paint: { ...d.terrain.paint, materialIndices: [] } } })).length;
        doc.metadata.description = 'x'.repeat(cap - measure(doc)); doc.metadata.updatedAt = '2026-12-12';
        assert(load(serialize(doc)), 'Reserved metadata boundary rejected.');
        game.replaceActiveWorld(win.structuredClone(doc)); frame.contentDocument.getElementById('editor-toggle').click();
        game.cameraController.setViewMode('top'); game.cameraController.fitMap(); game.cameraController.update(3); game.renderOnce();
        const canvas = game.renderer.domElement, bounds = canvas.getBoundingClientRect();
        const pointer = type => new win.PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', pointerId: 1,
          button: 0, clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2 });
        canvas.dispatchEvent(pointer('pointerdown')); win.dispatchEvent(pointer('pointerup'));
        assert(game.world.document.terrain.elevations.some(v => v !== 0), 'Synthetic stroke did not edit terrain.');
        assert(load(serialize(structuredClone(game.world.document))).metadata.description === doc.metadata.description, 'Edited boundary document cannot round-trip.');
      } else {
        // Three checks typed arrays and mesh classes in the renderer's realm.
        const importInFrame = win.Function('path', 'return import(path)');
        const THREE = await importInFrame('/node_modules/.vite/deps/three.js');
        const { ownResource, ownInstancedMesh, disposeResource } = await importInFrame('/src/game/OwnedResources.ts');
        // Ownership is registered before deliberately failing external listeners.
        const geometry = ownResource(new THREE.BoxGeometry()), material = ownResource(new THREE.MeshBasicMaterial());
        const mesh = ownInstancedMesh(new THREE.InstancedMesh(geometry, material, 1));
        mesh.setColorAt(0, new THREE.Color()); ownInstancedMesh(mesh);
        let matrix = false, color = false;
        geometry.addEventListener('dispose', () => { throw Error('QA geometry listener'); });
        mesh.instanceMatrix.addEventListener('dispose', () => { throw Error('QA nested matrix listener'); });
        mesh.instanceMatrix.addEventListener('dispose', () => { matrix = true; });
        mesh.instanceColor.addEventListener('dispose', () => { color = true; });
        game.scene.add(mesh); game.renderOnce(); const before = game.renderer.info.memory.geometries;
        let diagnostics = 0;
        for (const resource of [mesh, geometry, material]) { try { disposeResource(resource); } catch { diagnostics++; } }
        assert(matrix && color && diagnostics === 2, 'Nested/unrelated cleanup was skipped.');
        assert(game.renderer.info.memory.geometries === before - 1, 'Renderer geometry release callback was skipped.');
        game.scene.remove(mesh);
      }
      results.push({ mode, passed: true });
    } finally {
      game.terrainEditor.historyChanged = original.history; game.construction.onInvalidate = original.construction; game.updateMapStatus = original.status;
      game.dispose(); frame.remove();
    }
  }
  return results;
}
