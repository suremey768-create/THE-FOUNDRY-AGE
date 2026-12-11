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
- [x] Review design and approve implementation start (M1–M5 foundations)

## Phase 4 — World document foundation
- [x] Implement typed WorldDocument model and default flat-plain document
- [x] Implement schema validation and deterministic JSON serializer/loader
- [x] Add round-trip and invalid-document tests (5 Node test cases)
- [x] Generate the current flat runtime world from the document (M2; default buffers protected in M5)

**M1 verification:** GitHub Actions run 48758708403 passed world tests, TypeScript typecheck, and Vite production build. Runtime renderer migration remains intentionally outside M1.

## Phase 5 — Integrated editor shell
- [x] Enter/exit editor mode without a second scene
- [x] Implement top-down camera and smooth isometric/top transitions
- [ ] Implement selection, inspector, dirty state, and save/load controls
- [x] Implement bounded terrain-stroke undo/redo (general command history remains deferred)

## Phase 6 — Terrain authoring
- [ ] Implement advanced heightfield editing: raise/lower, smooth, flatten, set height
- [ ] Implement brush settings and dirty-region mesh updates
- [ ] Implement surface material painting
- [x] Verify terrain edits persist and undo/redo correctly (M4/M5 regressions; physical-device QA pending)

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
- [x] Add versioned buildability polygons to the canonical world document
- [x] Migrate existing maps as fully buildable
- [x] Add New Map workflow with dimension and sample-budget validation
- [x] Add touch/mouse polygon drawing, editing, multiple allowed regions and restricted regions
- [x] Validate complete building footprints against allowed/restricted polygons
- [x] Add geometry, migration, creation and placement regression tests
- [x] Transactional runtime replacement and last-successful-save restoration
- [ ] Complete physical-device touch/performance testing; full v1 editor remains incomplete

M5 verification is recorded in `NOVA_MAP_EDITOR_M5_REPORT.md`. Composition authoring remains Phase 7 work; M5 no longer denotes that original delivery-plan scope. Local/browser checks do not establish mobile-safe maximum dimensions.

The first final pre-commit audit returned NOT READY FOR COMMIT. Audit remediation covers JSON round-trip limits, transaction rollback/cleanup, orientation zoom ceilings and recovery snapshot retention; second audit is pending. Existing staged work is preserved and remediation edits remain unstaged. Proposed PR: existing M5 branch → `feature/nova-terrain-sculpting-history`; no PR or preview branch has been created.

Round 3 final verification (2026-12-12) reran 78 world tests, the separate 15-test Round 3 suite, all three browser QA functions, typecheck and production build. Only browser-test realm handling and documentation required correction during final verification. Independent audit remains the next step; physical-device/max-map/GPU/cross-tab acceptance remains unverified. See the current M5 report for exact results and Git integrity evidence.

## Delivery rule

Each phase should produce a testable increment. The full v1 toolset is the target, but do not implement every tool in one untestable change. Preserve the approved flat-plain map and the reviewed construction baseline. Do not merge branches without explicit approval.
