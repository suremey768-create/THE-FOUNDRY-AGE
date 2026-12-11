# M5 Round 3 independent audit package

This directory is a review snapshot of the uncommitted M5 working tree on `feature/nova-new-map-polygon-build-zones`, based on HEAD `acf5980615749faddc0c0e5cc9a0551bb0f9c450`. It is published separately on `audit/m5-round3-review-package` for public download and independent review.

The audit commit adds files only under `audit/m5-round3/`. Top-level project source remains the recorded HEAD revision. To inspect or run the Round 3 snapshot, use this directory as the project root. The original M5 staged/unstaged work is represented by copies and patches; it has not been committed on the M5 branch.

## File map and review topics

[FILES.md](FILES.md) lists every published file and its audit purpose. [SHA256SUMS.txt](SHA256SUMS.txt) records hashes for every other payload file. [reports/source-provenance.json](reports/source-provenance.json) maps copied files to their actual project paths and records original/published hashes.

| Review topic | Files and why they are needed |
| --- | --- |
| Change scope and staging boundary | [diff/current-vs-head.patch](diff/current-vs-head.patch) combines all current tracked M5 changes plus the five relevant untracked additions. Separate staged/unstaged patches, the untracked list and [git-state.txt](git-state.txt) preserve the original Git state for review. Read [diff/README.md](diff/README.md) before applying a patch. |
| World commit/rollback | [WorldReplacement.ts](src/game/WorldReplacement.ts) defines participants, commit point, scene ownership repair and diagnostic collection; [World.ts](src/game/World.ts) prepares and owns replacement resources. |
| State and construction integration | [Game.ts](src/game/Game.ts), [ConstructionSystem.ts](src/game/ConstructionSystem.ts), [ConstructionGrid.ts](src/game/ConstructionGrid.ts), [TerrainEditorSystem.ts](src/editor/TerrainEditorSystem.ts) and [InputController.ts](src/game/InputController.ts) show core reset order, occupancy/workshop/history changes, independent notifications and input handoff. |
| Resource ownership/lifecycle | [OwnedResources.ts](src/game/OwnedResources.ts), [Terrain.ts](src/game/Terrain.ts), [Perimeter.ts](src/game/Perimeter.ts), [materials.ts](src/game/materials.ts) and [Lighting.ts](src/game/Lighting.ts) cover disposal-listener isolation, instanced attributes, partial preparation and owner responsibilities. |
| Persistence/recovery | [BrowserWorldStore.ts](src/world/serialization/BrowserWorldStore.ts) shows snapshot/backup/manifest/commit-record writes, confirmed recovery and retention. Loader/serializer modules establish exact input/output behavior. |
| Schema/migration/JSON budgets | `src/world/model/` and [WorldMigrations.ts](src/world/serialization/WorldMigrations.ts) contain actual V1/V2 contracts, option validation, dense JSON checks, timestamp reservation and migration preflight. |
| Camera/viewport | [CameraController.ts](src/game/CameraController.ts) contains framing, orientation zoom limits and transactional camera changes. |
| Geometry and New Map UI | `src/world/geometry/`, `WorldBuildability.ts`, `WorldCoordinates.ts`, `NewMapDraft.ts`, `NewMapController.ts`, `index.html` and CSS support exact complete-cell permissions and the actual browser flow. |
| Regression coverage | All 13 files under `tests/` are included, including the 15-test [Round 3 suite](tests/world/round3-reliability.test.ts), [size-budget tests](tests/world/world-size-budget.test.ts), transaction/storage/editor tests and [actual browser QA](tests/browser/m5-browser-qa.js). |
| Final evidence | [verification-results.md](verification-results.md) separates the completed Round 3 execution from package validation. [Full M5 report](docs/development/NOVA_MAP_EDITOR_M5_REPORT.md#round-3-final-verification-2026-12-12) contains current results and explicitly historical sections. `reports/` includes the retained command outputs. |
| Contract and decisions | [M5 contract](docs/development/NOVA_MAP_EDITOR_M5_NEW_MAP_SPEC.md), [world format](docs/WORLD_DOCUMENT_FORMAT.md), [architecture](docs/TECHNICAL_ARCHITECTURE.md), ADR-005 through ADR-009, and the referenced design/terrain/art/performance documents define the acceptance boundary. Handoff/task/test/roadmap documents preserve verification context. |
| Reproduction support | Actual `package.json`, lockfile, `tsconfig.json`, `vite.config.ts`, bootstrap/config/random helpers and `.gitignore` make this small source snapshot runnable without copying dependencies or build output. Package-only `.gitattributes` preserves the copied bytes and checksum values across platforms. |

## Reproduce from the public audit branch

Use Node.js >=22.18. No credentials or environment file are required to run the local prototype.

```sh
git clone --single-branch --branch audit/m5-round3-review-package https://github.com/suremey768-create/THE-FOUNDRY-AGE.git
cd THE-FOUNDRY-AGE/audit/m5-round3
npm ci
npm run test:world
node --experimental-strip-types --test tests/world/round3-reliability.test.ts
npm run typecheck
npm run build
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`. In a page served from this directory's Vite development server, execute each actual browser suite:

```js
const qa = await import('/tests/browser/m5-browser-qa.js');
await qa.runM5BrowserQA();
await qa.runM5BrowserStorageQA();
await qa.runM5Round3QA();
```

Viewport tests use disposable same-origin iframes and synthetic pointer events. Storage QA uses a temporary localStorage namespace and removes its keys. Fault-injection cases intentionally produce cleanup/notification warnings. Browser tests clone documents in the receiving realm and allocate Three.js resources in the renderer's realm.

The combined patch can also be checked against a separate clean checkout at the recorded HEAD using `git apply --check`. The per-file source copies are the runnable snapshot; patches document change provenance. Do not apply the combined, staged and unstaged patches cumulatively.

## Privacy and limits

No `.env`, credentials, personal contact information, installed dependencies, generated build output or browser save data is included. Local profile paths and session identifiers were redacted only in copied documentation/diffs; [reports/redactions.json](reports/redactions.json) records the affected files. Runtime source and test copies are byte-identical to the source working tree. See [reports/privacy-review.md](reports/privacy-review.md) for the payload review.

Passing local tests does not establish physical-device input/performance, maximum-map rendering, sustained thermal/memory behavior, actual storage exhaustion, GPU context-loss recovery, cross-tab coordination, browser process/power-loss durability or complete exceptional shutdown. Typecheck covers application source; Node's native execution does not typecheck test files. No 60 FPS guarantee is made. The audit publication creates no pull request, merge or deployment.
