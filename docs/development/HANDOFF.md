# Project Handoff

## Current state
- Project: The Foundry Age
- Stage: Terrain prototype implemented and browser-verified (ROADMAP Phase 0 complete; Phase 1 code complete)
- Runtime: `npm run dev` / `build` / `preview` (Vite 8.4.2, TypeScript 5.9.3, three 0.187.0)
- World: flat 256 × 256 m fully buildable plot, procedural grass-and-soil surface, decorative perimeter (apron, kerb, instanced vegetation/rocks), fixed daytime lighting with one-shot soft shadows
- Camera: isometric orthographic with damped rotation/zoom; mouse, wheel, and touch (rotate + pinch) input
- Verification: typecheck + production build pass; terrain invariants, camera behaviour, and responsiveness verified in headless Chromium (see TEST_REPORTS.md 2026-12-11 entry)
- Coordinate convention and prototype parameters documented in ADR-005

## Blocking decisions
1. **TFA-003 — representative mobile device tier and browser baseline** (now the only blocker for performance sign-off).
2. Phase 2 building footprint rules (grid/snap validation, TER-009/TER-010) before any placement UI.

## Recommended next task
1. Agree the device tier (TFA-003), then run the prototype on real devices: frame-time percentiles (p50/p95/p99), thermal behaviour, and real finger input (the dev server is LAN-accessible: `npm run dev -- --host`).
2. Record the measured budgets (draw calls/triangles/pixel-ratio) as the baseline for future scene-content decisions.
3. Start Phase 2 (construction foundation): building footprint data, build-mode grid, placement validation — using the provisional grid mapping in ADR-005.

## Known limitations (from the prototype verification)
- No physical-device results yet; headless frame times are software-rendering artifacts, not performance data.
- Touch gestures verified with synthetic pointer events, not real fingers.
- Bundle is a single 562 kB (141 kB gzip) chunk (three.js); fine for the prototype.
- `visibilitychange` pause/resume implemented but not browser-verified.

## Verification status
- `npm install` / `npm run typecheck` / `npm run build`: pass.
- Headless-browser verification: pass (terrain invariants from runtime data, camera rotation/zoom/pinch with exact numeric expectations, responsive layout, no console errors, visual review).
- Physical-device testing: not performed.
