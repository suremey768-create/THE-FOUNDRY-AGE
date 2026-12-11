# Changelog

## Unreleased

### Fixed

- **Seamless buildable ground:** the buildable plot and the surrounding meadow now form one visually continuous surface. Removed the boundary kerb ring (an explicit visual boundary marker), removed the 8 cm elevation step (apron and plot are exactly coplanar at `y = 0`), removed the worn dry band along the plot edge, and unified surface sampling so both surfaces use the same world-space 8 m grid — the shared boundary has coincident vertices with bit-identical colours (verified from runtime buffers). The technical buildable boundary (ADR-003) is unchanged for game logic; only its visual marking is gone.
- **Map panning direction:** the vertical pan axis was inverted (dragging down moved the map up). `CameraController.panByPixels` now applies the screen-up basis with the correct sign, so the ground content follows the pointer on both axes (grab-the-map), verified numerically across azimuths 0–360° and with synthetic pointer events in a browser.

### Changed

- The perimeter ground is a ring with a rectangular hole exactly matching the plot (four merged strips on the shared 8 m grid) instead of a full plane under the plot; decorations now sit exactly on the surface (no 8 cm floating at their bases).
- `paintMeadowSurface` in `Terrain.ts` is the single shared colour law (palette + fBm fields + uniform dry cast) used by both the plot and the perimeter ring; the duplicated painting code in `Perimeter.ts` was removed.
- Touch input: two fingers now rotate the camera with a twist gesture (the map content follows the fingers) and pinch-zoom at the same time; one finger pans; a mouse pointer joining a touch never triggers two-finger gestures; gesture transitions re-baseline without camera jumps.
- Scene cost: 9 draw calls (was 10), ~130 k rendered triangles (was ~163 k), 3 materials (was 4) — kerb mesh and its material removed, plot mesh retessellated to the shared 8 m grid.
- HUD hint text now matches the actual controls (drag to pan, right-drag/two fingers to rotate, scroll/pinch to zoom).

### Added

- Runnable verification audits: `scripts/pan-direction-audit.ts` (numeric screen→world pan check across azimuths), `scripts/ground-continuity-audit.ts` (runtime seam/coverage/clearance checks), `scripts/seam-analysis.py` (pixel-level boundary discontinuity measurement).
- First runnable application: terrain prototype (ROADMAP Phase 0 + Phase 1 code items).
- Vite + TypeScript scaffold (`npm run dev / typecheck / build / preview`); dependencies pinned at three 0.187.0, typescript 5.9.3, vite 8.4.2, @types/three 0.187.0.
- Flat 256 × 256 m buildable terrain with seeded procedural grass-and-soil vertex colouring; no textures.
- Decorative perimeter outside the buildable area: meadow apron, boundary kerb, and instanced low-poly conifers, deciduous trees, bushes, rocks, grass tufts, and limited flowers (7 instanced meshes, 1,033 instances).
- Fixed daytime lighting with soft, one-shot directional shadows; quality presets (`?quality=low|medium|high`) controlling shadow map size, antialiasing, and device-pixel-ratio cap.
- Isometric orthographic camera with damped rotation and zoom; mouse drag, wheel, one-finger touch rotation, two-finger pinch zoom, gesture-conflict avoidance, and no page scrolling over the viewport.
- Render-on-demand loop (GPU idles between interactions), resize and visibility-change handling, and full listener/GPU-resource disposal.
- Runtime world audits behind `?debug=1` for automated verification (dimensions, flatness, buildability, perimeter clearance, renderer stats, frame-time percentiles).
- ADR-005: coordinate convention, terrain mesh/material strategy, boundary treatment, elevation tolerance, and prototype camera parameters.
- Verification evidence in `docs/development/TEST_REPORTS.md`; task log updated (TFA-004/TFA-005).

### Known limitations

- No physical-device testing has been performed yet (TFA-003 remains open); all automated verification ran in headless Chromium with CPU (SwiftShader) rendering, so the 60 FPS target is not yet measured on representative mobile hardware.
- Touch input was exercised with synthetic pointer events in headless Chromium, not with real finger input.
- The production JS bundle is ~562 kB (141 kB gzip) because three.js is a single required dependency; acceptable for the prototype, revisit if code-splitting becomes worthwhile.
