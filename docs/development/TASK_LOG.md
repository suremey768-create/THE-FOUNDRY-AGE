# Task Log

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
- **Next action:** Agree representative low/mid-tier test devices and browser versions, then run on-device frame-time/thermal profiling of the terrain prototype (see TEST_REPORTS.md for what is already measured in headless Chromium).

## TFA-004 — Terrain prototype
- **Status:** Implemented — browser-automated verification passed; on-device profiling pending
- **Scope:** Flat 256 × 256 buildable plot and separate outer perimeter only.
- **Implementation:** `src/game/Terrain.ts` (plot, procedural vertex-colour surface), `src/game/Perimeter.ts` (apron, kerb, instanced decorations), `src/game/World.ts` (invariants + audits), `src/game/Lighting.ts`, `src/game/materials.ts`.
- **Evidence (2026-12-11, headless Chromium, production build):**
  - Plot footprint exactly 256 × 256 m from mesh bounding box.
  - Interior flatness range 1.57e-14 m (tolerance 1e-6 m, TER-002).
  - 65,536 / 65,536 one-metre interior cells reported buildable; points just outside correctly unbuildable.
  - Perimeter decoration minimum clearance 0.78 m beyond the plot edge (no overlap; TER-006/TER-007).
  - 10 draw calls, ~104 k triangles, 4 materials, 5 shader programs; no console errors.
- **Remaining:** frame-time percentiles on a physical device (depends on TFA-003).

## TFA-005 — Camera and touch prototype
- **Status:** Implemented — browser-automated verification passed; physical device validation pending
- **Scope:** Isometric default view, rotation, zoom, and touch interaction; test on real devices.
- **Implementation:** `src/game/CameraController.ts` (orthographic isometric camera, damped rotation/zoom), `src/game/InputController.ts` (pointer/touch/wheel), ADR-005 (parameters).
- **Evidence (2026-12-11, headless Chromium, synthetic input events):**
  - Mouse drag +200 px on an 800 px-tall canvas rotated azimuth exactly −90° (45° → 315°); zoom unaffected.
  - Wheel zoom matched the predicted exponential target (125.0 → 93.8, predicted 93.7).
  - Two-finger pinch reached the exact predicted zoom target (66.9); a two-finger pan (both fingers +100 px) produced no rotation and no zoom (gesture conflict avoided); after lifting one finger, the remaining finger resumed rotation (315° → 270° = exact −45°).
  - Mobile portrait (390 × 844): one-finger drag and pinch both behaved exactly as predicted; canvas resized responsively; `touch-action: none`, `overflow: hidden`, `overscroll-behavior: none` confirmed on the live page; no page scrolling.
- **Remaining:** real finger input on a physical device (synthetic events cannot validate browser gesture interception on real hardware).
