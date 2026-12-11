# Task Log

## TFA-009 — M5 New Map and polygon buildability
- **Status:** M5 Round 3 final verification completed on `feature/nova-new-map-polygon-build-zones` (2026-12-12); independent audit and physical-device acceptance remain outstanding. No commit/push/branch/staging/PR/merge/deployment operation during this verification.
- **Approved contract:** allowed boundaries inclusive for fully contained cells; restricted contact forbidden; accepted V1 migrates losslessly to V2, with over-budget input rejected unchanged; default appearance preserved; surrounding environment adapts to dimensions; restore a valid confirmed save safely.
- **Stage 1:** Shared pre-allocation dimension/sample ceilings, V2 contracts/defaults, detached V1 migration, and regression tests. Geometry, construction, transactional runtime replacement and UI follow as independently verified stages.
- **Stage 1 verification:** `npm.cmd ci` succeeded; all 15 world tests passed; `npm.cmd run typecheck` and `git diff --check` passed. Reviewed tracked diff and added modules/tests. Existing same-size runtime replacement is intentionally unchanged until the transaction stage. Installation reported an HTTP npm-registry configuration warning; no npm configuration was changed.
- **Stage 2:** Renderer-independent polygon validation and complete-cell union coverage implemented and independently tested. Exact rational vertical decomposition over stored binary64 coordinates handles overlapping regions, concavity and narrow gaps without epsilon-based permission expansion. Convex containment is a safe fast path; lazy permission caching is bounded.
- **Stage 2 verification:** All 23 tests, typecheck, and diff checks passed. Includes all 65,536 legacy cells, joint coverage, internal gaps, restricted contact/enclosure, winding, sloped crossings, and 80 deterministic rectangular-union oracle comparisons. Reviewed geometry and complete accumulated changes. Geometry limits: 64 polygons, 256 vertices per polygon, 1,024 total vertices; quadratic work remains bounded but is not a device performance guarantee.
- **Stage 3:** Dimension-aware grid/construction integration; preview and commit share one footprint check against World permissions. Added conversion, occupancy, boundary, rotation, protruding footprint, and joint-union placement regressions. Keyboard shortcuts ignore text fields/disabled interaction; pointer cancellation cannot place a workshop.
- **Stage 3 verification:** All 28 tests, typecheck and diff checks passed; complete source diff reviewed. Camera/perimeter dimension adaptation and coordinated replacement remain for Stage 4. Runtime workshops are still intentionally not serialized.
- **Stage 4:** Two-phase world/grid/camera/lighting/fog replacement; dimension-aware surroundings; immutable browser save snapshots and atomic active manifest with previous-save recovery. Dirty state and explicit discard confirmation added. Pending terrain deltas/history and runtime buildings reset only after successful activation.
- **Stage 4 verification:** All 42 tests, typecheck and diff checks passed. Reviewed full accumulated source changes and new test/modules. Injected commit failure restores prior world/camera and preserves construction; invalid imports preserve terrain/history; quota failures at every storage write preserve prior save. Direct event tests cover brush undo/redo/80-stroke bounds, second-pointer rollback, construction preview/commit agreement, shortcuts, cancellation and camera gesture handoff. Default geometry/colour/instance SHA-256 exactly matches pre-adaptation M4 signature. Physical-device performance, GPU allocation failure and browser UI remain unverified.
- **Stage 5:** Integrated New Map dialog and allocation-free draft model; name/dimension/sample feedback, mouse/touch polygon drawing, selection/vertex drag, undo/cancel/delete/clear, inclusive full-map shortcut, legend, safe creation and Fit Map control.
- **Stage 5 verification:** 45 tests, typecheck and diff checks passed. Browser created a 500 × 400 map with concave/disjoint/restricted polygons, rejected invalid vertex drag/self-crossing ring/unsafe dimensions, verified multi-touch does not place vertices, and restored the same map after save/reload. Failed runtime import preserved document/mesh/camera/dirty state. Responsive iframe viewports (390×844, 844×390, 768×1024, 1280×800) had no horizontal overflow, 48px buttons, no body scroll and `touch-action:none`. Screenshot review fixed short-desktop dialog sizing; landscape canvas sizing was also corrected. Physical-device gestures/performance remain unverified.
- **Stage 6/historical pre-audit verification:** `npm.cmd run test:world` passed all 47 tests (0 failed/skipped); `npm.cmd run typecheck`, `npm.cmd run build`, `node --check tests/browser/m5-browser-qa.js` and `git diff --check` passed. Expanded browser QA passed all four viewport sizes; production browser startup/editor/500×400 creation/edge permissions passed with no observed console errors. Build: 36 modules, JS 634.36 kB / 162.10 kB gzip; >500 kB warning retained. Complete implementation/docs/tests diff reviewed. CI filters now cover implementation/preview branches; no remote CI claim until observed.
- **Documentation:** README, format V2, architecture, default-map scope, milestone roadmap/handoff/test report and approved decisions updated. Duplicate new-map ADR renumbered ADR-009. New dependencies: none. Browser storage requires recovery-snapshot space; largest-map/GPU failure/physical-device performance remain unverified.
- **Historical publication blockers — resolved:** An earlier attempted commit failed (`Author identity unknown`) and API credential lookup was unavailable. The user subsequently completed local Git author setup and GitHub authentication, both reverified during remediation. Original M5 staging is preserved; fixes remain unstaged. No implementation commit/preview branch/PR was created. `NOVA_MAP_EDITOR_M5_PR_DRAFT.md` now uses the existing M5 head and M4 base; publication requires explicit approval.
- **Limits:** 2,048 m per axis and 4,194,304 samples remain safety ceilings, not mobile-performance guarantees. No roads/water/zones/general object-authoring work is included.
- **Audit remediation:** Five initially failing regressions reproduced export-size mismatch, partial attachment rollback, disposal-after-activation, orientation zoom limits and orphan retention. Compact JSON/shared 48 MiB cap + 1 MiB non-terrain reservation, explicit transaction commit/secondary-error handling, isolated dispose listeners, viewport limit recalculation and recovery-aware post-commit pruning now address them. Worst-case sample-ceiling model round trips and isolated real-browser storage checks are format/recovery evidence, not physical-device or maximum-map performance tests. Full verification: see the remediation section of `NOVA_MAP_EDITOR_M5_REPORT.md`.
- **Historical remediation verification:** 63 Node tests passed (0 failed/skipped), typecheck/build/syntax/diff checks passed. Expanded browser viewport + isolated real-storage QA passed; final production 500×400 creation/permissions passed with no observed console errors. Build: 37 modules, JS 637.63 kB / 163.19 kB gzip; existing chunk warning retained. Original index listing digest `44befd5be8724b521147f43e576e12c7dcea5aec` preserved and fixes left unstaged. No commit/push/branch/PR/deployment operations. These are historical results; see Round 3 below for the current run.
- **Round 3 final verification:** First reran the two corrected storage tests (2/2), then the full world suite (78/78) and separate Round 3 suite (15/15), all with zero failed/cancelled/skipped. Browser execution found test-harness realm mismatches for JSON and Three.js typed arrays; only the harness was corrected. All four viewport cases, isolated real-storage QA and six Round 3 browser modes passed on complete rerun; localStorage unchanged, no final browser errors. Typecheck/build passed (39 modules, JS 642.64 kB / 164.72 kB gzip, existing chunk warning). Fresh production-preview form creation/edge/state checks passed. Current format/architecture/recovery/disposal policies and known limits were reconciled after verification. Detailed evidence: `NOVA_MAP_EDITOR_M5_REPORT.md`.
- **Round 3 Git integrity:** Branch/HEAD unchanged. Separate staged/unstaged diff review and both whitespace checks passed. 56 staged files; 31 tracked unstaged + 5 untracked paths. Index SHA-256 remains `013D2CBCA82AA77386109C9775F9B7EC132B7C5F589BBEA3C805C975CE27D19F`; read-only comparison and independent tree hashing both match `c18dd8b3f57e4be500aa5844774030ca2c28541c`. All final-verification edits remain unstaged; no Git publication/history/index mutation occurred. Independent audit remains next; device/GPU/quota/process-termination/cross-tab limits remain recorded.

## TFA-001 — Documentation baseline
- **Status:** Done
- **Evidence:** Initial project, design, world, terrain, art, architecture, and performance documents committed.
- **Runtime implementation:** None.

## TFA-002 — Rendering technology selection
- **Status:** Done
- **Decision:** Three.js selected; see ADR-004.
- **Runtime implementation:** None.

## TFA-003 — Target mobile device baseline
- **Status:** Open
- **Next action:** Agree representative low/mid-tier test devices and browser versions, then run on-device frame-time/thermal profiling of the terrain prototype.

## TFA-004 — Terrain prototype
- **Status:** Implemented — browser-automated verification passed; on-device profiling pending.
- **Scope:** Flat 256 × 256 buildable plot and separate outer perimeter.
- **Implementation:** Terrain, perimeter, world, lighting, and shared materials under src/game/.
- **Evidence:** Runtime terrain invariants, buildability, and perimeter clearance are recorded in TEST_REPORTS.md.
- **Remaining:** Physical-device performance profiling.

## TFA-005 — Camera and touch prototype
- **Status:** Implemented — browser-automated verification passed; physical-device validation pending.
- **Scope:** Isometric camera rotation, zoom, and touch interaction.
- **Implementation:** CameraController.ts and InputController.ts.
- **Evidence:** Synthetic pointer-event and numeric gesture checks are recorded in TEST_REPORTS.md.
- **Remaining:** Real-finger validation on physical devices.

## TFA-007 — Nova Engine scope and visual direction
- **Status:** Decision recorded; implementation not started.
- **Decision:** Nova Engine is a game-specific runtime layer inside THE-FOUNDRY-AGE. No separate engine repository or general-purpose engine is planned.
- **Visual direction:** Stylized isometric industrial city-builder. SimCity BuildIt is a high-level reference for readability and presentation only; all game assets, UI, systems, and identity remain original.
- **Next:** Phase 2 construction foundation, beginning with grid/footprint rules and a placement preview.


## TFA-008 — Flat-plain construction vertical slice
- **Status:** Implemented on feature branch; verification pending.
- **Scope:** 1 m logical grid, build-mode overlay, workshop placement preview, snapping, rotation, bounds/occupancy checks, placement, selection, and demolition.
- **Implementation:** `src/game/ConstructionGrid.ts`, `src/game/ConstructionSystem.ts`, Game/InputController integration, and construction HUD.
- **Prototype footprint:** 12 × 10 m, with 90-degree rotation; this remains provisional pending representative building/content validation.
- **Safety:** Grid and construction objects are separate from the terrain mesh; no terrain vertices or baseline branch are changed.
- **Next:** Run typecheck/build, verify boundary/overlap/rotation/selection/demolition cases in browser, then inspect preview deployment. Physical-device performance and real touch testing remain unverified.
