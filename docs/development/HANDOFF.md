# Project Handoff

## Current state

- Project: The Foundry Age.
- Stage: flat terrain/camera prototype plus first construction vertical slice implemented; latest construction verification pending.
- Runtime: npm ci / npm run dev / npm run typecheck / npm run build / npm run preview.
- Architecture: Nova Engine is a game-specific runtime layer inside this single repository; see ADR-006.
- World: 256 × 256 m completely flat buildable plain at Y = 0, with separate perimeter ground and decoration.
- Camera: orthographic isometric camera with pan, rotation, zoom, and two-finger touch gestures.
- Construction: separate 1 m logical grid; build-mode overlay; cursor-centred 12 × 10 m workshop blockout preview; 90-degree rotation; bounds/occupancy validation; placement, selection, and demolition.
- Verification: the earlier terrain/camera revision has browser-automated evidence in TEST_REPORTS.md. The construction vertical slice has not yet passed a new typecheck/build/browser run.
- Physical-device testing: not performed.

## Important constraints

1. Do not reset, force-push, or overwrite the approved terrain/camera baseline.
2. Do not merge branches automatically. Work on a dedicated feature branch and review the diff before merging.
3. Preserve terrain geometry and camera behaviour while extending the construction layer.
4. Buildability is a gameplay rule. Grid visibility must not modify the terrain mesh.
5. Keep Nova Engine scoped to systems required by The Foundry Age; avoid speculative generic engine infrastructure.
6. The 1 m cell size and 12 × 10 m workshop footprint are provisional until representative building dimensions are validated.

## Current implementation

- `src/game/ConstructionGrid.ts`: world-to-cell mapping, cell-centre helper, footprint rotation, and bounds/occupancy validation.
- `src/game/ConstructionSystem.ts`: build grid, pointer raycast, placement preview, workshop blockout, selection, and demolition.
- `src/game/InputController.ts`: normal camera gestures plus build-mode handoff; two-finger pinch/twist remains available in build mode.
- `src/game/Game.ts`: construction lifecycle, HUD wiring, and render invalidation.

## Next actions

1. Run `npm ci`, `npm run typecheck`, and `npm run build` on the current branch.
2. Exercise grid-edge placement, out-of-bounds placement, occupied-cell rejection, 90-degree rotation, selection, and demolition in a browser.
3. Check camera pan/rotation/zoom regression and two-finger gestures while build mode is active.
4. Inspect the workshop silhouette, scale, ground contact, and selection outline at mobile portrait and desktop sizes.
5. Only after those checks, decide whether the construction slice is ready to merge.
6. Run physical-device touch and performance testing; synthetic events are not a substitute.

Do not add economy, inventory, progression, networking, persistence, or a backend before the construction and first-production loops are proven.

## Known limitations

- No physical-device touch or performance results.
- Latest construction code has not yet been typechecked, built, or browser-tested.
- No Vercel preview is available for this repository branch because no linked Vercel project was found.
- The workshop is a primitive blockout, not final production art.
- The prototype has no roads, economy, production, save system, or multiplayer.

## Verification status

The successful terrain/camera test report applies to its recorded revision only. Re-run all relevant checks after construction changes; do not carry forward old pass results as evidence for the new code.
