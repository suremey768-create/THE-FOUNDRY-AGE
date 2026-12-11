# Project Handoff

## Current state

- Project: The Foundry Age
- Stage: Terrain prototype implemented and browser-verified; construction systems not yet implemented.
- Runtime: npm run dev / build / preview (Vite 8.4.2, TypeScript 5.9.3, Three.js 0.187.0).
- Architecture: Nova Engine is a game-specific runtime layer inside this single repository; see ADR-006.
- Visual direction: stylized isometric industrial city-builder, with SimCity BuildIt used only as a high-level presentation reference; see ART_DIRECTION.md.
- World: flat 256 × 256 m buildable plot, with procedural grass-and-soil surface and decorative perimeter.
- Camera: isometric orthographic with damped rotation and zoom; mouse, wheel, and touch rotation/pinch input.
- Verification: typecheck, production build, terrain invariants, camera behavior, and synthetic browser-input checks are recorded in TEST_REPORTS.md.
- Physical-device testing: not performed.

## Important constraints

1. Do not reset, force-push, or overwrite the approved terrain/camera baseline.
2. Do not merge branches automatically. Work on a dedicated feature branch and review the diff before merging.
3. Preserve the existing terrain and verified camera behavior.
4. The buildable boundary is a gameplay rule; construction must use explicit placement rules and a grid overlay.
5. Nova Engine must remain scoped to systems required by The Foundry Age. Do not create a generic engine framework.

## Next task

Start Phase 2 — Construction foundation:

1. Confirm the provisional grid mapping in ADR-005 and choose a cell/footprint convention.
2. Implement the smallest build-mode grid overlay.
3. Add placement preview and deterministic validation for bounds and occupied cells.
4. Add one representative industrial workshop/foundry blockout to validate scale and visual style.
5. Test placement, rotation, and camera interaction together in browser automation.

Do not add economy, inventory, progression, networking, or persistence in this task.

## Known limitations

- No physical-device touch or performance results.
- Synthetic pointer events do not prove real-finger gesture behavior.
- Performance budgets remain provisional until tested on representative mobile hardware.
- Buildings, roads, economy, production, UI, and save systems are not yet implemented.

## Verification status

The previous terrain/camera branch records successful typecheck, production build, headless-browser interaction checks, and terrain audits. These results apply to that recorded revision; rerun relevant checks after each implementation change.
