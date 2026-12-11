# Nova Map Editor — Technical & Execution Specification

- **Status:** M1–M4 foundations implemented; M5 New Map/polygon increment implemented on `feature/nova-new-map-polygon-build-zones`. See milestone reports for actual verification; full v1 scope remains incomplete.
- **Date:** 2026-12-11
- **Decision:** Integrated editor, advanced terrain, both camera modes, full first-version toolset
- **Runtime:** TypeScript + Three.js + Vite; same repository as The Foundry Age

## 1. Product definition

Nova Map Editor is the in-game world-authoring mode for The Foundry Age. It is not a separate application and not a general-purpose 3D modelling package. It composes playable worlds from terrain, materials, roads, zones, water, environment props, and game buildings.

The editor and normal game must use the same versioned world document, coordinate convention, asset catalogue, terrain representation, and rendering primitives. The editor adds authoring controls and validation; it must not maintain a parallel copy of the world.

### Explicit separation from the current map decision

The currently approved game map remains a 256 × 256 m flat plain at Y=0 with no natural relief. Advanced terrain is an editor capability for creating other map documents and future map variants. It does not silently alter the approved flat-plain map or the existing gameplay baseline. The default new-map template remains **Flat Plain 256 × 256 m**.

## 2. Product requirements

### Integrated workflow
- Enter and exit Editor mode from the game shell without reloading the application.
- Editor mode uses the active game scene, world renderer, asset registry, coordinate system, and camera controller.
- Game mode remains the default launch mode. Editor entry is explicit.
- Unsaved changes must be surfaced before discard, map switch, or exit.

### View and navigation
- Support orthographic isometric and orthographic top-down views.
- Provide a clear camera mode toggle and smooth transition between views.
- Keep pan, zoom, rotation, reset-view, and fit-map controls.
- Mouse and touch must both work. Touch gestures: one-finger tool interaction, two-finger pan/zoom; camera rotation must have an explicit gesture/control to avoid accidental edits.
- Camera navigation is independent from the active authoring tool. A temporary navigation modifier must be available.

### Full v1 tool categories
1. **Map:** create, resize (guarded), name, metadata, grid visibility, map bounds.
2. **Terrain:** raise, lower, smooth, flatten/level, set height, configure brush radius/strength/falloff, water-level-aware sculpting.
3. **Surface paint:** paint material, erase/replace, brush size/strength, material palette, deterministic texture variation.
4. **Water:** add/remove/edit water bodies, set level and shoreline, validate water/terrain intersections.
5. **Roads:** draw, extend, split, join, delete, set width/type, snap endpoints and intersections.
6. **Zones:** draw and edit zone polygons, set zone type, validate self-intersections and bounds.
7. **Objects/environment:** place, select, move, rotate, scale within asset limits, duplicate, delete, align to terrain, group logically.
8. **Buildings:** place game building assets, rotate, validate footprint/slope/road access, configure permitted map metadata.
9. **Selection/transforms:** click/tap selection, multi-select, move/rotate, duplicate, delete, inspector panel.
10. **History:** undo/redo for every committed edit; brush strokes are one history action, not one action per sample.
11. **Persistence:** create, save, save-as, load, autosave recovery, import/export versioned JSON.
12. **Validation:** missing assets, invalid terrain samples, out-of-bounds geometry, invalid roads/zones, blocked or unsupported building footprints, and schema version checks.

### Deliberately not part of v1
- Mesh sculpting or arbitrary vertex editing of building assets.
- A replacement for Blender/Meshy or a GLB modelling tool.
- Multiplayer co-editing, cloud collaboration, map marketplace, scripting, plugins, procedural world-generation AI, or backend accounts.
- A generic node graph or cinematic scene editor.

## 3. Architecture

### Core principle: document-first, renderer-second

The authoritative map is a plain TypeScript data model with no Three.js classes. Rendering objects are derived views of the document. Never serialize `THREE.Mesh`, `Object3D`, materials, GPU buffers, DOM nodes, or runtime object references.

Proposed module boundaries:

```
src/
  world/
    model/
      WorldDocument.ts
      WorldSchema.ts
      WorldDefaults.ts
      WorldValidation.ts
      WorldCoordinates.ts
    terrain/
      HeightField.ts
      TerrainSurface.ts
      TerrainSampler.ts
    serialization/
      WorldSerializer.ts
      WorldLoader.ts
      WorldMigrations.ts
    assets/
      AssetRegistry.ts
  editor/
    NovaMapEditor.ts
    EditorState.ts
    EditorViewport.ts
    EditorToolbar.ts
    EditorInspector.ts
    EditorSelection.ts
    EditorHistory.ts
    EditorCommands.ts
    tools/
      TerrainTool.ts
      PaintTool.ts
      WaterTool.ts
      RoadTool.ts
      ZoneTool.ts
      ObjectTool.ts
      BuildingTool.ts
  game/
    ... existing runtime modules
```

These are intended boundaries, not a mandate to create empty files. Introduce modules incrementally and keep existing working runtime intact.

### Ownership
- **World model:** canonical map data and deterministic coordinate rules.
- **World renderer:** converts document data into Three.js scene objects; owns GPU resources and disposal.
- **Editor controller:** owns active tool, selection, brush settings, dirty state, and editor UI state.
- **Tools:** translate pointer/touch gestures into validated commands. Tools do not directly mutate Three.js geometry.
- **Commands/history:** apply and reverse domain-level edits.
- **Serializer/loader:** validate, migrate, encode, and decode world documents.
- **Game runtime:** consumes a read-only validated world document and applies gameplay systems.

## 4. World document contract

Every saved map has:
- `schemaVersion` and stable `mapId`
- name, description, tags, authoring metadata, created/updated timestamps
- world dimensions and coordinate convention
- terrain heightfield and terrain surface layers
- water bodies
- roads and road metadata
- zone polygons
- object and building instances
- environment/lighting settings
- optional editor view state (not gameplay-critical)

Coordinate convention remains: 1 world unit = 1 metre; Y is up; X east; Z south; world origin at map centre. Map dimensions are explicit and need not always be 256 m, subject to validated limits.

### Terrain representation
- Store elevation as a regular, quantized heightfield, not one Three.js vertex per edit.
- Initial advanced-terrain resolution: 1 m sample spacing, with (width+1) × (depth+1) samples for a grid-aligned map. This gives 257 × 257 samples for the existing 256 m map.
- Elevation quantization: signed integer decimetres (0.1 m units) with a documented vertical origin/offset. The renderer converts samples to world-space metres.
- Brush tools operate on height samples and apply a deterministic falloff. Smoothing must use a temporary buffer to avoid scan-order bias.
- Terrain mesh is rebuilt only for affected regions/chunks; avoid rebuilding the entire map on every pointer move.
- The initial flat template stores all zero elevations and remains compatible with current terrain.
- Terrain material paint is stored separately from elevation, using a compact per-cell layer/material index representation. Rendering may blend material layers but must not become the source of truth.

### Water, roads, zones and instances
- Water bodies are explicit polygons/regions with a water level and material/style ID; shoreline geometry is derived.
- Roads are centerline polylines with width, road type, and junction metadata. Rendered road meshes are derived.
- Zones are polygons with a zone type and optional rules. Validate winding, bounds, and self-intersections.
- Object/building instances reference stable asset IDs and store transform, rotation, scale (where allowed), and domain-specific properties. Asset definitions supply footprint, placement constraints, and render asset URI.
- Do not embed GLB binary data in the world JSON. Store stable asset IDs and resolve through the asset registry.

## 5. Editing and history model

All edits go through commands with `apply(document)` and `revert(document)` semantics.
- Small discrete edits (place, delete, transform, road node edit) use explicit reversible commands.
- Continuous brush interactions collect affected sample deltas and commit as one command on pointer-up.
- Coalesce repeated changes to the same property when appropriate.
- History has bounded memory; large terrain operations may use compressed before/after sample patches.
- Undo/redo must restore both document data and derived rendering state.
- A failed command must not leave a partially mutated document.

## 6. Save/load and compatibility

- JSON is the canonical interchange format for v1.
- Serializer output is deterministic: stable key ordering where practical, stable IDs, no runtime-only fields.
- Loader validates size limits, finite numeric values, supported asset IDs, geometry bounds, and schema version before exposing a document to the game.
- Schema migrations are explicit, ordered, and tested. Never silently reinterpret unknown future versions.
- Save uses a validated snapshot. A failed save must not clear the dirty flag.
- Autosave/recovery is local-first; browser storage implementation is selected after storage limits and failure recovery are tested.
- Exported files must be portable and human-inspectable. Large terrain arrays may later use a documented compact encoding without changing the logical schema.

## 7. Interaction and UX rules

- No page scrolling while interacting with the viewport.
- Tool cursor/ghost clearly communicates valid, invalid, and pending placement.
- Selection and transform handles remain readable at mobile zoom levels.
- Destructive operations require confirmation or immediate undo.
- Tool options live in a contextual inspector; avoid filling the viewport with permanent panels.
- Keyboard shortcuts are optional accelerators; every core action has a touch-accessible UI control.
- Provide status messages for active tool, selected item, map dimensions, zoom, camera mode, and unsaved state.

## 8. Performance strategy

- Preserve render-on-demand when idle; continuous frames only while camera transitions or active gestures require them.
- Reuse materials and geometries; instance repeated environment props.
- Use spatial indexing for selection and dirty-region tracking as map complexity grows.
- Terrain edits update only affected regions. No full terrain rebuild per pointer sample.
- Use explicit quality settings for editor overlays and shadows.
- Target smooth interaction on representative mobile hardware; 60 FPS remains a measured goal, not a promise.

## 9. Validation and acceptance criteria

A v1 release is not complete until:
1. Editor opens from the game without creating a second scene/world.
2. Top-down and isometric views both work and transition without losing camera focus.
3. A flat 256 × 256 m map can be created, saved, loaded, and played without geometry drift.
4. Advanced terrain tools create, smooth, flatten, and persist height changes deterministically.
5. Paint, water, roads, zones, object placement, and building placement persist after reload.
6. Undo/redo correctly reverses every supported edit category, including complete brush strokes.
7. Invalid geometry, missing assets, and out-of-bounds placements are rejected with actionable messages.
8. Old flat-plain map documents remain valid and load without migration loss.
9. Typecheck, build, automated model/serializer/history tests, browser QA, and touch QA pass.
10. Physical-device performance is measured and reported separately from desktop/headless results.

## 10. Delivery plan

- **M0 — Design contract:** ADR, schema, architecture, acceptance criteria. No gameplay baseline changes.
- **M1 — World document:** typed model, flat default document, validator, serializer/loader, round-trip tests.
- **M2 — Shared renderer:** render the existing flat map from the new document while preserving visual baseline.
- **M3 — Editor shell:** integrated entry/exit, top/isometric camera, selection, inspector, save state.
- **M4 — Terrain & paint:** advanced heightfield tools and material painting with undo/redo.
- **M5 — New Map and construction permissions:** configurable dimensions, multiple freeform buildable/restricted polygons, V1→V2 migration, full-cell union placement, transactional activation and last-saved-map recovery (ADR-009). This approved revision replaces the original M5 composition scope.
- **M6 — Hardening:** migration, recovery, performance, accessibility, browser/device QA.

M4 delivered raise/lower/flatten, brush settings and bounded stroke history; smooth/set-height/material painting remain deferred. Water, roads, general zones, objects and full building authoring remain later composition work, not M5 acceptance. No roadmap checkbox or historical report should be read as delivery of the complete v1 toolset.

The full v1 feature set is the target, but it is delivered as verified increments. Do not implement all tools in one untestable change.
