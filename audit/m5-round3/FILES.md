# Published audit package files

Paths below are relative to `audit/m5-round3/`. This inventory excludes installed dependencies and generated build output.

| File | Why included |
| --- | --- |
| [.gitattributes](.gitattributes) | Package-only byte preservation; avoids platform line-ending conversion invalidating the original source hashes. |
| [.gitignore](.gitignore) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| [README.md](README.md) | Package entry point, review map, reproduction commands and publication boundary. |
| [diff/README.md](diff/README.md) | Read-only exported change evidence; see diff/README.md for baseline and redactions. |
| [diff/current-vs-head.patch](diff/current-vs-head.patch) | Read-only exported change evidence; see diff/README.md for baseline and redactions. |
| [diff/staged-vs-head.patch](diff/staged-vs-head.patch) | Read-only exported change evidence; see diff/README.md for baseline and redactions. |
| [diff/unstaged-vs-index.patch](diff/unstaged-vs-index.patch) | Read-only exported change evidence; see diff/README.md for baseline and redactions. |
| [diff/untracked-files.txt](diff/untracked-files.txt) | Read-only exported change evidence; see diff/README.md for baseline and redactions. |
| [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/NOVA_MAP_EDITOR_SPECIFICATION.md](docs/NOVA_MAP_EDITOR_SPECIFICATION.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/PERFORMANCE_GUIDELINES.md](docs/PERFORMANCE_GUIDELINES.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/TERRAIN_SPECIFICATION.md](docs/TERRAIN_SPECIFICATION.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/WORLD_DESIGN.md](docs/WORLD_DESIGN.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/WORLD_DOCUMENT_FORMAT.md](docs/WORLD_DOCUMENT_FORMAT.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/decisions/ADR-005-coordinate-convention.md](docs/decisions/ADR-005-coordinate-convention.md) | Actual related ADR: coordinates, engine scope, default-map constraints or M5 editor contract. |
| [docs/decisions/ADR-006-nova-engine-scope.md](docs/decisions/ADR-006-nova-engine-scope.md) | Actual related ADR: coordinates, engine scope, default-map constraints or M5 editor contract. |
| [docs/decisions/ADR-007-flat-plain-map.md](docs/decisions/ADR-007-flat-plain-map.md) | Actual related ADR: coordinates, engine scope, default-map constraints or M5 editor contract. |
| [docs/decisions/ADR-008-integrated-nova-map-editor.md](docs/decisions/ADR-008-integrated-nova-map-editor.md) | Actual related ADR: coordinates, engine scope, default-map constraints or M5 editor contract. |
| [docs/decisions/ADR-009-new-maps-freeform-buildable-areas.md](docs/decisions/ADR-009-new-maps-freeform-buildable-areas.md) | Actual related ADR: coordinates, engine scope, default-map constraints or M5 editor contract. |
| [docs/development/HANDOFF.md](docs/development/HANDOFF.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/development/NOVA_MAP_EDITOR_M5_NEW_MAP_SPEC.md](docs/development/NOVA_MAP_EDITOR_M5_NEW_MAP_SPEC.md) | Approved M5 behavior/acceptance contract and verified operational policies. |
| [docs/development/NOVA_MAP_EDITOR_M5_REPORT.md](docs/development/NOVA_MAP_EDITOR_M5_REPORT.md) | Final Round 3 report; current results start at the 2026-12-12 section; older results are explicitly historical. |
| [docs/development/ROADMAP.md](docs/development/ROADMAP.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/development/TASK_LOG.md](docs/development/TASK_LOG.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [docs/development/TEST_REPORTS.md](docs/development/TEST_REPORTS.md) | Actual design/architecture/format constraints or verification/handoff context referenced by the M5 report. |
| [git-state.txt](git-state.txt) | Source branch/HEAD/index/tree and original staged/unstaged/untracked status. |
| [index.html](index.html) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| [package-lock.json](package-lock.json) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| [package.json](package.json) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| [reports/01-storage-targeted.log](reports/01-storage-targeted.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/02-world-full.log](reports/02-world-full.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/03-round3.log](reports/03-round3.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/05-typecheck.log](reports/05-typecheck.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/06-production-build.log](reports/06-production-build.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/07-index-tree-integrity.json](reports/07-index-tree-integrity.json) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/08-final-git.json](reports/08-final-git.json) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/package-build.log](reports/package-build.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/package-install.log](reports/package-install.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/package-typecheck.log](reports/package-typecheck.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/package-world.log](reports/package-world.log) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/payload-scan.json](reports/payload-scan.json) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/privacy-review.md](reports/privacy-review.md) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/redactions.json](reports/redactions.json) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [reports/source-provenance.json](reports/source-provenance.json) | Recorded verification output, privacy review or source/package provenance; scope/date distinguished in verification-results.md. |
| [src/editor/NewMapController.ts](src/editor/NewMapController.ts) | Actual New Map form and pointer workflow used in browser verification. |
| [src/editor/NewMapDraft.ts](src/editor/NewMapDraft.ts) | Draft validation, sample preflight and canonical document creation. |
| [src/editor/TerrainEditorSystem.ts](src/editor/TerrainEditorSystem.ts) | Pending edits/history reset, notifications and terrain stroke integration. |
| [src/game/CameraController.ts](src/game/CameraController.ts) | Viewport framing, zoom ceilings and camera rollback. |
| [src/game/ConstructionGrid.ts](src/game/ConstructionGrid.ts) | Shared complete-footprint placement and coordinate conversion. |
| [src/game/ConstructionSystem.ts](src/game/ConstructionSystem.ts) | Grid participant, occupancy/workshop state and detached construction disposal. |
| [src/game/Game.ts](src/game/Game.ts) | Game-level state reset, notifications, import/save and renderer integration. |
| [src/game/InputController.ts](src/game/InputController.ts) | Pointer ownership, modal suspension and construction/editor handoff. |
| [src/game/Lighting.ts](src/game/Lighting.ts) | Dimension-aware lighting participant and shadow lifecycle. |
| [src/game/OwnedResources.ts](src/game/OwnedResources.ts) | Public dispose-listener wrappers and independent instanced resource cleanup. |
| [src/game/Perimeter.ts](src/game/Perimeter.ts) | Perimeter/instanced decoration lifecycle and dimension adaptation. |
| [src/game/Terrain.ts](src/game/Terrain.ts) | Terrain allocation, partial-construction cleanup and heightfield lifecycle. |
| [src/game/World.ts](src/game/World.ts) | Detached world resource preparation, activation, rollback and ownership. |
| [src/game/WorldReplacement.ts](src/game/WorldReplacement.ts) | Coordinated commit point, rollback, scene ownership repair and diagnostic collection. |
| [src/game/config.ts](src/game/config.ts) | Actual renderer/camera/quality constants needed by the snapshot. |
| [src/game/materials.ts](src/game/materials.ts) | Shared material ownership and disposal. |
| [src/game/random.ts](src/game/random.ts) | Seeded terrain/perimeter helpers required for baseline regressions. |
| [src/main.ts](src/main.ts) | Actual application bootstrap for browser QA. |
| [src/styles/main.css](src/styles/main.css) | Actual editor/touch/viewport styles used by browser QA. |
| [src/world/geometry/ExactNumbers.ts](src/world/geometry/ExactNumbers.ts) | Exact binary64 rational arithmetic used by geometry. |
| [src/world/geometry/PolygonGeometry.ts](src/world/geometry/PolygonGeometry.ts) | Exact union coverage, polygon validation and contact predicates. |
| [src/world/index.ts](src/world/index.ts) | Actual public world module exports. |
| [src/world/model/WorldBuildability.ts](src/world/model/WorldBuildability.ts) | Complete-cell permissions, restriction contact and bounded cache. |
| [src/world/model/WorldCoordinates.ts](src/world/model/WorldCoordinates.ts) | Centered map bounds and migration full-map polygon. |
| [src/world/model/WorldDefaults.ts](src/world/model/WorldDefaults.ts) | Default map and pre-allocation validation. |
| [src/world/model/WorldDocument.ts](src/world/model/WorldDocument.ts) | Actual V1/V2 schema contracts. |
| [src/world/model/WorldJsonBudget.ts](src/world/model/WorldJsonBudget.ts) | Timestamp reservation and migration-safe auxiliary/terrain budget. |
| [src/world/model/WorldJsonData.ts](src/world/model/WorldJsonData.ts) | Dense plain JSON validation for programmatic documents. |
| [src/world/model/WorldLimits.ts](src/world/model/WorldLimits.ts) | Absolute dimension/sample/byte ceilings and option validation. |
| [src/world/model/WorldValidation.ts](src/world/model/WorldValidation.ts) | Canonical schema, geometry, terrain and JSON-data validation. |
| [src/world/serialization/BrowserWorldStore.ts](src/world/serialization/BrowserWorldStore.ts) | Snapshot/backup/manifest/commit record, recovery and retention policy. |
| [src/world/serialization/WorldLoader.ts](src/world/serialization/WorldLoader.ts) | Hard input byte limit, parsing and migration entry. |
| [src/world/serialization/WorldMigrations.ts](src/world/serialization/WorldMigrations.ts) | Detached V1-to-V2 migration and rejected-input preservation. |
| [src/world/serialization/WorldSerializer.ts](src/world/serialization/WorldSerializer.ts) | Compact deterministic JSON and validated output budget. |
| [tests/browser/m5-browser-qa.js](tests/browser/m5-browser-qa.js) | Executable viewport, isolated real-storage and six-mode Round 3 browser QA. |
| [tests/world/editor-runtime.test.ts](tests/world/editor-runtime.test.ts) | Terrain/history/input and construction transaction regressions. |
| [tests/world/new-map-draft.test.ts](tests/world/new-map-draft.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/round3-reliability.test.ts](tests/world/round3-reliability.test.ts) | 15 Round 3 regressions for transaction, JSON, migration, ownership and storage interruption. |
| [tests/world/world-buildability.test.ts](tests/world/world-buildability.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/world-document.test.ts](tests/world/world-document.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/world-migrations.test.ts](tests/world/world-migrations.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/world-placement.test.ts](tests/world/world-placement.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/world-renderer-document.test.ts](tests/world/world-renderer-document.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tests/world/world-replacement.test.ts](tests/world/world-replacement.test.ts) | Baseline buffers, attachment/removal rollback, disposal and orientation regressions. |
| [tests/world/world-size-budget.test.ts](tests/world/world-size-budget.test.ts) | Audited export, worst-case sample ceiling and auxiliary-budget regressions. |
| [tests/world/world-storage.test.ts](tests/world/world-storage.test.ts) | Confirmed recovery, quotas, predecessor and retention regressions. |
| [tests/world/world-terrain-editing.test.ts](tests/world/world-terrain-editing.test.ts) | Related canonical-world, geometry, placement or migration regression coverage; included to reproduce the complete 78-test suite. |
| [tsconfig.json](tsconfig.json) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| [verification-results.md](verification-results.md) | Recorded Round 3 evidence, package-only checks and unverified limits. |
| [vite.config.ts](vite.config.ts) | Actual build/dependency/UI configuration needed to reproduce Node, typecheck, build or browser QA. |
| FILES.md | This complete per-file review inventory. |
| SHA256SUMS.txt | SHA-256 of every other published package file; excludes itself. |
