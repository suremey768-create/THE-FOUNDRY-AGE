# M5 implementation and verification

Status: Round 3 final verification completed on `feature/nova-new-map-polygon-build-zones` (2026-12-12); current results are in the Round 3 section below. Earlier stage/remediation results are historical and are not evidence for this run. Physical-device acceptance remains outstanding. No commit, push, branch change, staging change, PR, merge or deployment was performed during final verification.

## Contracts and geometry

- V2 adds top-level `buildableAreas` and `restrictedAreas`; accepted V1 input migrates without mutation or dropped legacy fields. V1 preflight includes prospective V2 size and timestamp headroom; over-budget input is rejected unchanged.
- Permitted boundaries are inclusive for fully contained cells. Any restricted boundary contact is forbidden.
- Dimension/sample limits remain 2,048 m per axis and 4,194,304 samples, checked before terrain allocation.
- Geometry safety limits are 64 total polygons, 256 vertices per polygon and 1,024 total vertices. Polygons must be simple, non-zero-area rings without repeated adjacent/closing vertices or overlapping adjacent edges.
- Complete-cell coverage uses exact rational arithmetic over the finite binary64 values represented by the document. Arrangement events include vertices, edge/rectangle intersections, and edge/edge intersections. Between adjacent X events the ordering of linear vertical boundaries cannot change, so merging intervals at an exact rational midpoint proves coverage of the whole slab. Closed source polygons include slab boundaries. This is not centre/corner sampling or requiring one polygon to contain the cell.
- Convex full-containment avoids arrangement work. Derived cell-query caching is lazy and capped at 65,536 entries. Source polygons remain canonical; caches are not serialized.
- Terrain and polygon complexity limits do not establish mobile-safe performance. Boundary queries have quadratic event construction; physical-device profiling remains required.

## Historical stage verification

1. Contracts/migration/limits: 15 Node tests passed; TypeScript passed; diff reviewed.
2. Independent geometry: 23 Node tests passed; TypeScript passed; diff reviewed. Tests include exact seams, tiny gaps, concavity, holes in a polygon union, contained restrictions, contact, winding and a deterministic independent rectangle-union oracle.
3. Construction integration: 28 tests passed; TypeScript passed; diff reviewed. Preview and final placement share a complete rotated-cell check. Rectangular/odd-sized grid conversions, occupancy, legacy edges and polygon-footprint regressions pass.
4. Runtime/persistence: 42 tests passed; TypeScript passed; diff reviewed. Two-phase activation rolls world/camera/grid back on injected failure; state reset follows successful commit. Last-save snapshot/manifest writes, corruption recovery and quota failures are tested. Direct synthetic event tests cover history bounds, undo/redo, cancellation, placement and camera handoff. Default geometry/colour/instance signature remains `edd8a96f1036a3ed3b4e8880a824df587b40d832a9783461d3a8e07304156c7f` (captured before perimeter adaptation).
5. Drawing workflow: 45 tests passed; TypeScript passed; diff reviewed. In-app Chromium verification created and restored a 500×400 map with an L-shaped region, disjoint region and restriction. Actual button/form actions and synthetic mouse/touch drawing/drag sequences were used. Invalid drag/self-intersection/oversize dimensions and multi-touch vertex suppression passed. Runtime failed replacement preserved active references. Same-origin iframe viewports exercised 390×844, 844×390, 768×1024 and 1280×800 CSS media-query layouts (48px buttons, no horizontal overflow/body scroll, drawing `touch-action:none`). This is viewport/synthetic-event verification, not physical-device emulation or finger testing.

The stage-era snapshot/manifest recovery policy was revised in Round 3. The current policy uses manifest/commit evidence, retains uncertain snapshots without automatic activation, and separates pre-commit write failures from post-commit confirmation diagnostics; see the current section below and `../WORLD_DOCUMENT_FORMAT.md`. Read recovery never deletes data. GPU context loss/out-of-memory cannot be proven recoverable by model tests.

Physical-device touch/performance testing has not been performed. Desktop browser QA is recorded above; final production verification is recorded below.

## Historical pre-audit verification (2026-12-11)

Environment: Windows, Node v24.20.0, npm 11.19.0, installed lockfile dependencies via `npm.cmd ci`; in-app Chromium for browser checks.

- `npm.cmd run test:world`: **47 tests passed, 0 failed**. No tests skipped. Includes multiple disjoint/overlapping restrictions and imported elevation-offset brush behavior.
- `npm.cmd run typecheck`: passed (`tsc --noEmit`; application source).
- `npm.cmd run build`: passed (Vite 8.4.2). 36 modules; JavaScript 634.36 kB / 162.10 kB gzip, CSS 10.11 kB / 2.67 kB gzip. Vite's >500 kB chunk warning remains visible; no warning limit was increased.
- `git diff --check`: passed; complete tracked diff and added source/tests reviewed for scope and mobile costs.
- Checked-in `tests/browser/m5-browser-qa.js` passed at 390×844, 844×390, 768×1024 and 1280×800. It creates disposable in-memory maps and leaves browser saves alone. Checks include mouse/touch drawing, multi-touch suppression, L/disjoint/restricted areas, invalid vertex moves, complete-cell runtime permissions, failed activation, undo/cancel/delete/clear controls and sample-budget rejection.
- Production `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`: application startup, editor entry, form actions, whole-map 500×400 creation and edge-cell permissions passed. No console errors observed in the checked production flow.
- Development-browser explicit save/reload restored map ID `296b6d97-9dcd-4209-b1aa-193bb1953eec` with 500×400 dimensions, two allowed regions and one edited restriction. This save was made in the local QA origin only.
- No new runtime or development dependencies were added. Node engine minimum was aligned to the native TypeScript test runner (22.18).
- `node --check tests/browser/m5-browser-qa.js`: passed. The expanded browser script passed all four sizes, including undo/cancel/delete/clear and unsafe sample-count rejection.

## Remaining limitations

- Real-finger input on physical devices, iOS Safari/Android browser interception, sustained memory/thermal behavior and frame-time percentiles are unverified. No 60 FPS or mobile-safe maximum-size claim.
- Largest permitted maps are not benchmarked. The unchunked terrain, whole-mesh normal recomputation, synchronous JSON and peak old/new resource memory remain costs. Permission arrangement queries are exact but can be expensive for complex boundaries.
- Model/injected-failure tests do not establish recovery from GPU context loss or browser process termination during memory exhaustion.
- localStorage quota can be lower than the revised 48 MiB format cap; snapshots also need temporary/recovery space. Failures are reported and prior saves retained; compact JSON exports remain loadable within the shared budget. A format-valid map is not guaranteed to fit browser quota.
- Canvas drawing has touch-sized controls and keyboard-accessible surrounding forms, but vertex drawing itself is pointer-driven. Full accessibility work remains M6.
- Runtime workshops are not serialized and still use Y=0 placement; slope-aware construction and general composition authoring remain deferred.
- Historical M1–M4 CI records are retained as historical evidence. This report records local/browser verification of M5; new remote CI must be observed separately.

## Historical publication blockers — resolved

Before this audit, an attempted commit failed with `Author identity unknown` and noninteractive API authentication was unavailable. Those blockers were subsequently resolved by the user. Remediation verified repository-local author configuration and authenticated GitHub API access. No implementation commit, preview branch, PR, remote M5 CI run or deployment was created. Publication still requires explicit authorization; the corrected draft uses head `feature/nova-new-map-polygon-build-zones` and M4 base `feature/nova-terrain-sculpting-history`.

## Historical audit remediation (2026-12-11)

The transaction, listener adapter and retention descriptions in this historical section describe the earlier remediation. The Round 3 section and current format specification supersede them for the present implementation.

Pre-edit evidence: branch `feature/nova-new-map-polygon-build-zones`, HEAD `acf5980615749faddc0c0e5cc9a0551bb0f9c450`; 56 staged files, +2,454/−373 lines; no unstaged/untracked files. Original index listing digest: `44befd5be8724b521147f43e576e12c7dcea5aec`; index tree `c18dd8b3f57e4be500aa5844774030ca2c28541c`. The index is preserved, and remediation edits are unstaged for review. No Git history/branch mutation or publication is part of remediation.

The five initial regression failures reproduced the audit before fixes: the 1300 × 1300 export-size mismatch, partial scene attachment, disposal-after-activation reporting, orientation framing, and recovery retention.

- **JSON budget:** formatted numeric arrays caused the 33,825,013-byte export to exceed the old 33,554,432-byte loader cap. Compact deterministic JSON reduces this fixture to 6,766,299 bytes. The shared 48 MiB cap with 1 MiB non-terrain budget reserves 7 bytes per int16 sample + 4 per paint index; even `11 × 4,194,304 + 1 MiB` fits. This preserves existing dimension/sample caps and capacity after sculpting. Factories/validators, serialization, file import and storage use compatible policy. Unsupported metadata is rejected, not truncated. Quota errors remain separate and preserve prior saves. Tests cover the audited fixture and worst-case encoded int16/paint data at 2047 × 2047 through serialization/import and memory-backed browser-store reload; these are format tests, not maximum-map benchmarks.
- **Transactions:** the old active pointer/commit flag changed after fallible scene attachment, and cleanup exceptions escaped after activation. World/grid now snapshot exact scene ownership, attach candidates before replacing active references, and restore old parent/child arrays without replaying throwing listeners. The transaction commits only after all participant activations succeed. Rollback/cleanup attempt every participant despite secondary errors. After commit, cleanup errors are diagnostics and state reset still runs. All resource types are attempted; the scoped Three r187 adapter runs every dispose listener even when an earlier one throws, so renderer-like release callbacks are not skipped. Tests inject first/second attachment, removal, grid, multiple disposal and secondary rollback errors, checking old-state preservation or committed history/occupancy/workshop reset.
- **Camera:** resize previously updated aspect without recomputing its fit-dependent maximum. Every viewport change recalculates limits; fitted framing is retained and intentional close-ups/pan targets remain. Tests cover 844×390 → 390×844 and back in both views, corner projection, maximum zoom and close-up preservation.
- **Retention:** saving previously used only the primary manifest to select/clean its predecessor; recovery via backup left orphan snapshots. Both reads and saves now use primary current/previous, backup pointers, owned-snapshot salvage, then legacy recovery. Save retains current + that exact valid predecessor, pruning only after manifest commit. No pre-commit quota cleanup; no legacy/unrelated deletion. With no valid predecessor, old data is kept until a later successful save. Cleanup errors can leave extras. Orphan chronology may be uncertain, and simultaneous cross-tab writers remain uncoordinated.
- **Documentation/topology:** current author/authentication blockers are resolved; history is retained above. The M5 PR head is the existing M5 branch and base is M4 `a41a697` (`feature/nova-terrain-sculpting-history`), excluding M4's six implementation commits from the M5 review. No preview branch or PR exists.

Browser verification reran the expanded `runM5BrowserQA()` at 390×844, 844×390, 768×1024 and 1280×800. All passed, including synthetic drawing, Game-level attachment rollback, cleanup/state reset, actual iframe resize and JSON round trip. `runM5BrowserStorageQA()` passed using real localStorage in an isolated temporary namespace, with missing/corrupt manifests, two-snapshot retention and injected quota errors at every write. Test keys were removed and app saves were untouched. No uncaught development-browser errors were observed; one deliberate cleanup warning per viewport was expected (four in a complete run).

Final verification on Windows / Node v24.20.0 / npm 11.19.0:

- `npm.cmd run test:world`: **63 passed, 0 failed/skipped**, including all 16 added Node regressions. The sample-ceiling test uses memory-backed storage, not actual localStorage quota.
- `npm.cmd run typecheck`: passed. Application source is typechecked; Node executes tests without typechecking them.
- `npm.cmd run build`: passed; 37 modules, JS **637.63 kB / 163.19 kB gzip**, CSS **10.11 kB / 2.67 kB gzip**. Existing >500 kB warning retained. No dependencies or npm scripts changed during remediation.
- `node --check tests/browser/m5-browser-qa.js`, `git diff --check` and staged whitespace checks: passed.
- Final expanded development-browser viewport suite and isolated storage suite passed. Production preview on port 4174 passed startup, editor entry, actual form/button creation of a whole-map 500×400 document, edge-cell permissions and empty history/construction state; no console errors observed. The production flow did not save browser data.
- Original staged tree and index digest remain unchanged; all remediation files are intentionally unstaged, including the two new modules/tests. HEAD/branch remain the recorded pre-edit values.

Physical-device input, maximum-map rendering, sustained memory/thermal behavior, frame-time percentiles, GPU exhaustion/context loss and cross-tab save races remain unverified. No 60 FPS or mobile-safe maximum-size claim. Recommendation for this remediation: ready for a second audit; no commit/publication authorization is implied.

## Round 3 final verification (2026-12-12)

This run used the current working tree on Windows, Node v24.20.0 and npm 11.19.0, with installed dependencies. `npm.ps1` was blocked by PowerShell execution policy; commands used `npm.cmd` without changing policy. In-app Chromium reported Chrome 152.0.7977.167, WebGL 2.0, ANGLE/Intel HD Graphics via Direct3D11, DPR 1. This is desktop synthetic-input verification, not physical-device testing. No earlier pass result was reused.

| Check executed in this run | Inspected result |
| --- | --- |
| Storage name filter: `missing/corrupt snapshots and manifest\|legacy recovery remains` | 2 passed, 0 failed/cancelled/skipped; 358.8121 ms |
| `npm.cmd run test:world` | 78 passed, 0 failed/cancelled/skipped; 28,804.0606 ms, including size-ceiling round trips and all Round 3 regressions |
| `node --experimental-strip-types --test tests/world/round3-reliability.test.ts` | 15 passed, 0 failed/cancelled/skipped; 1,993.8745 ms |
| `runM5Round3QA()` after test-harness correction | All 6 modes passed; 5,269.9 ms |
| Complete related browser rerun: `runM5BrowserQA()` | All checks passed at 390×844, 844×390, 768×1024 and 1280×800; 16,851.4 ms |
| Complete related browser rerun: `runM5BrowserStorageQA()` | Real namespaced localStorage recovery/retention and injected snapshot/backup/manifest quota checks passed; 50.7 ms |
| Complete related browser rerun: `runM5Round3QA()` | `history`, `construction`, `publication`, `multiple`, `metadata`, `renderer` all passed; 5,811.2 ms |
| `npm.cmd run typecheck` | Exit 0 (`tsc --noEmit`; application source, not Node test typechecking) |
| `npm.cmd run build` | Exit 0, Vite 8.4.2, 39 modules, 5.07 s; JS 642.64 kB / 164.72 kB gzip; CSS 10.11 kB / 2.67 kB gzip; HTML 6.74 kB / 2.15 kB gzip |
| Production preview on port 4176 | Startup/editor entry and actual form/button creation of a whole-map 500×400 map passed; all four edge cells allowed, outside cell rejected, dirty true, empty history and zero workshops; no console warnings/errors; localStorage unchanged |

The >500 kB production chunk warning remains; no limit was raised and no dependency was added. Browser-script syntax and Git whitespace/integrity results are recorded in the final repository check below.

### Failures found and necessary correction

The first actual Round 3 browser run failed before the history scenario could exercise replacement: the parent-created document had a foreign `Object.prototype` and the iframe validator correctly rejected it as non-plain data in that realm. An independent browser probe showed identical JSON, local validation success, foreign validation failure, and success after cloning in the receiving realm. After correcting JSON transfers, the renderer scenario exposed the same harness mistake for Three.js typed arrays: a mesh allocated in the parent was rejected by the iframe renderer's buffer-format checks.

Only `tests/browser/m5-browser-qa.js` was corrected: clone JSON in the receiving realm; create Three.js resources and use ownership helpers in the renderer's iframe. The same correction covers the related viewport tests and their export check. Application code was not changed, and validation was not relaxed. A Vite reload also cleared temporary page evidence during the first rerun; that interrupted evidence was discarded, the page was inspected, and the corrected test and complete related browser suite were rerun successfully. The final full development suite had no error-level/uncaught console entries; expected injected diagnostic warnings were observed (four viewport cases and four Round 3 notification cases per full run, plus four from the separate successful Round 3 rerun). All iframes were removed. Exact localStorage key/value comparison before/after passed, with no QA namespace keys remaining.

### Verified behavior and its boundaries

- **World replacement:** commit follows all participant activations. Core dirty/render-needed, terrain history/pending state and construction occupancy/selection/pointer reset, workshop detachment and interaction state occur before old-resource disposal. Participant disposal, detached construction disposal, history/construction notifications, build controls, status and render invalidation are then attempted independently. Single and multiple callback failures retain diagnostics and return successful activation; a failing status callback is not guaranteed to publish a message. Tested pre-commit failures preserve the old state, including rollback of a reparented candidate.
- **JSON/migration:** hard limits remain 48 MiB UTF-8, 1 MiB auxiliary data including 27-character ASCII ISO timestamp headroom, 2,048 m per axis and 4,194,304 samples. Invalid/non-finite options cannot disable ceilings. Sparse/malformed JSON data never reaches storage in the regressions. Unicode and one-byte boundaries, repeated ordinary timestamp edits, migrated V1 headroom/field preservation and unchanged rejected input pass. The browser metadata-boundary scenario performs a real synthetic terrain stroke then serialization/import. Sample-ceiling tests use memory-backed storage and do not measure rendering or real storage quota.
- **Snapshot/recovery:** snapshot → backup predecessor pointer → active manifest (commit) → sequenced commit record. Recovery uses manifest/commit evidence and legacy data ordered by known sequence; damaged manifests can recover newer confirmed records. Snapshot-only data stays inert and retained. Confirmation quota is a post-commit diagnostic and skips pruning; pre-commit quota failures preserve the earlier valid save. The Node interruption test restarts from captured bytes after each of the four writes; no browser process was killed. Old unconfirmed/corrupt/legacy/unrelated data is never automatically pruned. Only older valid commit-record snapshots with two newer confirmed saves are eligible after confirmation. Normal confirmed retention is two; uncertain data or cleanup failures can exceed two and consume quota. No UI for browsing/exporting unconfirmed snapshots or cross-tab coordination is implemented.
- **Three.js ownership:** public listener registration wrappers preserve identity without replacing `dispatchEvent` or using private dispatcher arrays. Isolation requires ownership before external listeners; instanced matrix/color/morph cleanup is attempted separately, with geometry/materials released by their owners. Tests verify partial terrain allocation cleanup, later listeners after failures, nested instance cleanup and actual renderer geometry-count decrement. They do not establish every constructor/shutdown failure, full GPU-memory reclamation or recovery from GPU exhaustion/context loss.

Current format, architecture, README, M5 contract, ADR-009, handoff, local PR draft, roadmap, test report and task log were reconciled after these checks. Historical counts/builds remain labelled historical. No new product behavior or broader recovery guarantee was introduced.

### Final repository check

- Branch remained `feature/nova-new-map-polygon-build-zones`; HEAD remained `acf5980615749faddc0c0e5cc9a0551bb0f9c450`.
- Staged and unstaged diffs were inspected separately, including existing untracked source/tests. The staged snapshot remains the original 56-file change (+2,454/−373). Working tree: 31 tracked unstaged files and 5 untracked files (36 paths outside staging). The only implementation-adjacent edit made during this final-verification run was the browser test correction; other runtime/remediation changes predated it.
- `node --check tests/browser/m5-browser-qa.js`, `git diff --check` and `git diff --cached --check` passed with exit 0. Git emitted existing LF→CRLF conversion notices; these were not whitespace-check failures, and line-ending configuration was not changed.
- SHA-256 of `.git/index` before and after verification: `013D2CBCA82AA77386109C9775F9B7EC132B7C5F589BBEA3C805C975CE27D19F`, exactly the supplied reference.
- Read-only comparison of the index against `c18dd8b3f57e4be500aa5844774030ca2c28541c` had zero differences. Independently hashing canonical Git tree bytes from the 82 stage-zero index entries produced that exact tree ID, without writing the index or Git objects.
- All corrections and documentation remain unstaged. No commit, push, staging/unstaging, branch switch, PR, merge or deployment was performed. No unexpected Git difference was found.

Evidence logs and the read-only tree verification script are retained outside the repository in `<USER_PROFILE>/AppData/Local/Temp/opencode/m5-round3-final-<SESSION_ID>/`. Desktop QA tabs were disposed/closed with localStorage unchanged. Physical-device input/performance, maximum-map rendering, sustained memory/thermal/frame-time behavior, real quota exhaustion, GPU context loss/exhaustion, cross-tab races, actual browser process termination/power-loss durability and complete exceptional shutdown remain unverified. This result prepares the current working tree for an independent audit; it does not authorize publication or claim device acceptance.
