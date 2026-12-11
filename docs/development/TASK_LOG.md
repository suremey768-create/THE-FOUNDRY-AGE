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

## TFA-006 — Seamless buildable ground + map-control fixes
- **Status:** Done (code + headless verification); physical device validation pending
- **Scope:** Make the buildable plot visually identical to and continuous with the surrounding ground (no boundary marker of any kind), fix inverted map panning, add two-finger twist rotation without gesture conflicts.
- **Implementation:**
  - `Terrain.ts` — shared colour law `paintMeadowSurface` (single function for ALL ground), plot retessellated to the shared 8 m grid.
  - `Perimeter.ts` — kerb removed; ground is a four-strip ring with a hole exactly matching the plot, coplanar at `y = 0`, sampled on the same 8 m grid.
  - `CameraController.ts` — `panByPixels` vertical-axis sign fixed (screen-up basis applied with `+deltaY`; was inverted).
  - `InputController.ts` — two-finger twist rotation (map follows fingers) simultaneous with pinch zoom; pointer-type tracking so a mouse joining a touch never starts a two-finger gesture; fresh baselines at gesture transitions.
  - `materials.ts` / `World.ts` — kerb material removed (3 materials now).
- **Evidence (2026-12-11, headless Chromium + numeric audits):**
  - Ground continuity: 128 shared-boundary vertices coincide with identical colours (max delta 0.0 from runtime buffers); ring has 0 triangles inside the plot; both surfaces at `y = 0` (max |y| 2.2e-14 m); plot footprint 256 × 256 m and flatness 1.6e-14 m unchanged; decoration min clearance 0.783 m unchanged (1,033 instances).
  - Pixel measurement at the projected boundary (close-up view): after-fix colour discontinuity medD6 ≤ 2.2 and dark-line dip ≤ 0.2, equal to the interior-ground control line (medD6 1.0–1.7, dip 0.1–0.2); before-fix the same boundary measured medD6 up to 29.3 with dips ~5 (kerb). Vision-model review confirms: no visible border, central area empty of objects, single continuous meadow.
  - Pan direction: content follows the pointer on both axes at all tested azimuths (0°–360°); browser-measured content shift 99.9–100.0 px for 100 px drags (mouse and touch), −99.9 px for left, ±(−99.9) vertical.
  - Gestures: right-drag rotates exactly −90°; wheel zoom 125 → 93.72 (predicted 93.71); pinch 125 → 250.00 exactly; two-finger twist +90° (clockwise) rotates azimuth exactly +90° with the content following the fingers (verified via camera-basis projection math); simultaneous pinch+twist applies both exactly; a mouse joining a touch pan changes nothing; after lifting one finger of a pinch, the remaining finger pans with exactly the drag delta (no jump); two-finger parallel drag produces no zoom/rotation.
  - Scene cost: 9 draw calls (was 10), 130,102 rendered triangles (was 162,918); no console errors; mobile portrait 390 × 844 renders correctly; `?quality=low` loads without errors.
- **Remaining:** real-finger validation on a physical device (TFA-003); no automated test framework added (audits run via `npx tsx scripts/…` / `python3 scripts/seam-analysis.py`, see TEST_REPORTS 2026-12-11 TFA-006 entry).
