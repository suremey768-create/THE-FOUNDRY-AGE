# Project Handoff

## Current state
- Project: The Foundry Age
- Stage: Terrain prototype implemented and browser-verified; buildable-ground continuity and map-control fixes applied (ROADMAP Phase 0 complete; Phase 1 code complete)
- Runtime: `npm run dev` / `build` / `preview` (Vite 8.4.2, TypeScript 5.9.3, three 0.187.0)
- World: flat 256 × 256 m fully buildable plot; the ground is ONE continuous meadow — plot and perimeter ring share the same material, colour law (`paintMeadowSurface`), 8 m sampling grid, and exact elevation (no kerb, no step, no visible boundary; see ADR-005 boundary treatment); decorative perimeter (instanced vegetation/rocks) stays ≥ 0.78 m outside the buildable area; fixed daytime lighting with one-shot soft shadows
- Camera: isometric orthographic with damped pan/rotation/zoom. Input model: left-drag / one finger pans (map follows the pointer on both axes), right-drag / two-finger twist rotates (twist and pinch work simultaneously), wheel / pinch zooms. Scene cost: 9 draw calls, ~130 k triangles, 3 materials.
- Verification: typecheck + production build pass; seam continuity verified from runtime buffers (boundary vertices coincide bit-exactly) and pixel measurement (boundary at interior-noise level); pan/rotate/zoom verified numerically across azimuths and with synthetic pointer events in headless Chromium (see TEST_REPORTS.md 2026-12-11 entries)
- Coordinate convention and prototype parameters documented in ADR-005

## Blocking decisions
1. **TFA-003 — representative mobile device tier and browser baseline** (now the only blocker for performance sign-off).
2. Phase 2 building footprint rules (grid/snap validation, TER-009/TER-010) before any placement UI.

## Recommended next task
1. Agree the device tier (TFA-003), then run the prototype on real devices: frame-time percentiles (p50/p95/p99), thermal behaviour, and real finger input (the dev server is LAN-accessible: `npm run dev -- --host`). Pay particular attention to real two-finger twist on iOS Safari.
2. Record the measured budgets (draw calls/triangles/pixel-ratio) as the baseline for future scene-content decisions.
3. Start Phase 2 (construction foundation): building footprint data, build-mode grid, placement validation — using the provisional grid mapping in ADR-005. The buildable boundary is now visually invisible by design; placement UI must not rely on a visible edge.

## Known limitations (from the prototype verification)
- No physical-device results yet; headless frame times are software-rendering artifacts, not performance data.
- Touch gestures verified with synthetic pointer events, not real fingers (two-finger twist especially needs on-device validation).
- Bundle is a single 562 kB (141 kB gzip) chunk (three.js); fine for the prototype.
- `visibilitychange` pause/resume implemented but not browser-verified.

## Verification status
- `npm install` / `npm run typecheck` / `npm run build`: pass.
- Headless-browser verification: pass (terrain invariants from runtime data, seam continuity from buffers + pixel measurement, camera pan/rotation/zoom/pinch/twist with exact numeric expectations, responsive layout, no console errors, visual review incl. vision model).
- Physical-device testing: not performed.
