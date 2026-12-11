# Changelog

## Unreleased

### Added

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
