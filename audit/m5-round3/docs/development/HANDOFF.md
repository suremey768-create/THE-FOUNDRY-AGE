# Project Handoff

## Current state

M5 New Map and freeform construction permissions are implemented on `feature/nova-new-map-polygon-build-zones`, building on M1–M4. See `NOVA_MAP_EDITOR_M5_REPORT.md` for stage/final verification evidence. No branch merge or deployment is authorized.

- Same Three.js scene, centred metre coordinates, default 256×256 flat plain and original seeded surroundings.
- Schema V2: `buildableAreas` union and `restrictedAreas`; accepted V1 migration preserves data and adds full-map permissions. V1 preflight includes V2 field growth and timestamp headroom, rejecting overflow unchanged.
- Mouse/touch New Map draft with dimensions, sample feedback, concave/disjoint polygons, restrictions, selection/vertex movement, delete/undo-last/cancel/clear and preview.
- Complete rotated-cell permissions feed both workshop preview and final placement. Allowed/map contact is inclusive; restricted contact is forbidden. Workshops remain runtime-only blockouts.
- Terrain raise/lower/flatten and bounded undo/redo remain available. After every participant activates, dirty/history/construction/interaction state resets before old-resource disposal. Cleanup and notifications are independently attempted; diagnostics remain available even if status publication fails. Pre-commit failures preserve prior state in the tested rollback cases. Camera framing and zoom ceilings adapt to orientation changes.
- Recovery is read-only and uses primary/backup manifest pointers, commit records and legacy data ordered by known sequence. The active manifest commits a save; its commit record follows. Confirmation failure is a diagnostic for a saved map. Only older valid commit-record snapshots with two newer confirmed saves are pruned after confirmation. Unconfirmed/corrupt/legacy/unrelated data is retained, and bare snapshots are never automatically activated; old chronology can be incomplete.
- Compact JSON, 48 MiB payload cap and a 1 MiB non-terrain budget reserve worst-case terrain edits and a 27-character ASCII ISO update timestamp. Invalid limit options, sparse arrays and non-JSON data are rejected. Browser quota remains a separate limit.
- Historical author/authentication publication blockers are resolved. No M5 PR or preview branch has been created. Proposed PR head is `feature/nova-new-map-polygon-build-zones`, base is `feature/nova-terrain-sculpting-history` at M4 `a41a697`.

## Commands

Node ≥22.18; use `npm.cmd` in Windows PowerShell if `npm.ps1` is blocked.

```powershell
npm.cmd ci
npm.cmd run test:world
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

Production preview: `npm.cmd run preview -- --host 0.0.0.0 --port 4173 --strictPort`. Development browser checks: `await (await import('/tests/browser/m5-browser-qa.js')).runM5BrowserQA()`, `runM5BrowserStorageQA()` (isolated temporary storage namespace), and `runM5Round3QA()` from the same module. Round 3 final verification on 2026-12-12 ran 78 world tests, the separate 15-test Round 3 suite, all three browser functions, typecheck and build; see the M5 report for current evidence and limitations.

## Key boundaries

- `src/world/model/`: contracts, limits, coordinates, defaults, validation and permission queries.
- `src/world/geometry/`: exact predicates and arrangement coverage; source polygons stay canonical.
- `src/world/serialization/`: deterministic serializer, detached migrations, capped loader and browser save/recovery.
- `src/editor/NewMapDraft.ts`: no terrain allocation until creation; invalid polygon edits leave committed draft data intact.
- `src/editor/NewMapController.ts`: dialog/canvas/pointer ownership; no second game scene.
- `src/game/WorldReplacement.ts`: prepared participant commit/rollback/disposal. `Game.replaceActiveWorld` coordinates World/grid/camera/lighting/fog and resets histories only on success.
- `src/game/OwnedResources.ts`: public disposal-listener wrappers registered before renderer use; independent instanced attribute cleanup. Does not replace `dispatchEvent` or read private listener storage.

## Remaining risks and deferred scope

- No physical-device finger, thermal, sustained-memory or frame-time verification. 60 FPS is unmeasured.
- Dimension/sample ceilings (2,048 m/4,194,304 samples) are unchanged safety caps, not mobile-safe promises. Terrain is unchunked; full normals update at stroke end; JSON/storage work is synchronous; replacement temporarily holds old/new resources.
- Browser storage quota can be lower than the 48 MiB format cap and must accommodate old/current/new snapshots during save. Export JSON for portable backups. Format round trips at the sample ceiling do not benchmark maximum-map rendering.
- Failed post-commit cleanup can leave resources/snapshots pending reclamation. Diagnostics are retained, but a failing status callback can prevent their UI publication. Disposal isolation covers listeners registered after ownership; Three r187 renderer geometry release is regression tested. Full shutdown/GPU exhaustion is not established by these tests. Concurrent saves across tabs are not coordinated, and explicit unconfirmed-snapshot recovery has no UI.
- WebGL context loss/out-of-memory cannot be made transactional by model tests; test on representative hardware.
- Paint, smooth/set-height tools, roads, water, general zones/object authoring, slope-aware placement, a complete asset registry, autosave/cloud sync, production/economy and multiplayer remain deferred.
- Persisted road/water/zone/instance fields are preserved by migration but are not authored/rendered by this milestone.
- Preserve approved baseline `ac2a5a3`; do not reset, merge, force-push, deploy, move aliases, or delete branches/PRs without explicit approval.
