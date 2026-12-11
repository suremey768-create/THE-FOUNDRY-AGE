# Development Roadmap

## Phase 0 — Foundation
- [x] Establish project documentation baseline
- [x] Select Three.js for rendering
- [x] Scaffold TypeScript + Vite + Three.js
- [x] Decide Nova Engine is game-specific and lives inside this repository
- [ ] Confirm target mobile device tier (TFA-003)

## Phase 1 — Terrain and camera prototype
- [x] Define coordinate convention (ADR-005)
- [x] Implement flat 256 × 256 buildable terrain
- [x] Add separate non-blocking perimeter decoration
- [x] Implement isometric default camera, rotation, and zoom
- [ ] Validate touch behavior on physical devices
- [ ] Record performance measurements on physical devices

## Phase 2 — Construction foundation
- [x] Define provisional 1 m grid and 12 × 10 m workshop footprint
- [x] Implement build-mode grid overlay separate from terrain geometry
- [x] Implement placement preview, snapping, rotation, bounds and occupancy checks
- [x] Place, select, and demolish a test workshop blockout
- [ ] Verify build/typecheck, placement edge cases, visual scale, camera readability, and device performance

## Phase 3 — Nova Map Editor design
- [x] Decide integrated editor, advanced terrain, both camera modes, and full v1 tool scope
- [x] Define shared renderer-independent world-document architecture
- [x] Define v1 JSON document contract and validation rules
- [x] Define editor tools, command/history model, and delivery milestones
- [ ] Review design and approve implementation start

## Phase 4 — World document foundation
- [x] Implement typed WorldDocument model and default flat-plain document
- [x] Implement schema validation and deterministic JSON serializer/loader
- [x] Add round-trip and invalid-document tests (5 Node test cases)
- [ ] Generate the current flat runtime world from the document without visual regression

**M1 verification:** GitHub Actions run 48758708403 passed world tests, TypeScript typecheck, and Vite production build. Runtime renderer migration remains intentionally outside M1.

## Phase 5 — Integrated editor shell
- [ ] Enter/exit editor mode without a second scene
- [ ] Implement top-down camera and smooth isometric/top transitions
- [ ] Implement selection, inspector, dirty state, and save/load controls
- [ ] Implement command-based undo/redo foundation

## Phase 6 — Terrain authoring
- [ ] Implement advanced heightfield editing: raise/lower, smooth, flatten, set height
- [ ] Implement brush settings and dirty-region mesh updates
- [ ] Implement surface material painting
- [ ] Verify terrain edits persist and undo/redo correctly

## Phase 7 — World composition tools
- [ ] Water body creation/editing
- [ ] Road drawing/editing and junction validation
- [ ] Zone polygon authoring and validation
- [ ] Environment object placement/transforms
- [ ] Game building placement and footprint validation

## Phase 8 — Hardening
- [ ] Schema migrations, import/export, autosave recovery
- [ ] Full serializer/history/tool regression suite
- [ ] Browser and touch QA
- [ ] Physical-device performance and memory profiling

## Phase 9 — New map and freeform construction regions (M5)
- [ ] Add versioned buildability polygons to the canonical world document
- [ ] Migrate existing maps as fully buildable
- [ ] Add New Map workflow with dimension and sample-budget validation
- [ ] Add touch/mouse polygon drawing, editing, multiple allowed regions and restricted regions
- [ ] Validate complete building footprints against allowed/restricted polygons
- [ ] Add geometry, migration, creation and placement regression tests

## Delivery rule

Each phase should produce a testable increment. The full v1 toolset is the target, but do not implement every tool in one untestable change. Preserve the approved flat-plain map and the reviewed construction baseline. Do not merge branches without explicit approval.
