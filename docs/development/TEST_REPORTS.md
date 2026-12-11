# Test Reports

## Baseline — 2026-12-11

- **Repository state:** Documentation baseline created.
- **Automated tests:** Not run; no application code exists yet.
- **Build:** Not run; no application scaffold exists yet.
- **Device tests:** Not run.
- **Performance benchmarks:** Not run.
- **Conclusion:** Documentation-only milestone. No runtime feature is claimed as implemented or verified.

---

## TFA-004 / TFA-005 — Terrain + camera prototype — 2026-12-11

### Environment

- **Machine:** Linux sandbox (containerized CI-style environment), Node.js v24.23.0, npm 11.21.3.
- **Browser:** Headless Chromium 158.0.8127.107 (agent-browser/Playwright), WebGL2 via **SwiftShader (CPU software rendering, no GPU)**.
- **Application:** production build (`vite build`), served by `vite preview` at `http://localhost:4173`, medium quality preset unless noted.
- **Verification tools:** browser automation (navigation, synthetic input events, JS evaluation), screenshots analysed programmatically (pixel statistics) and semantically (vision model).

### Commands executed and results

| Command | Result |
| --- | --- |
| `npm install` | Pass — 0 vulnerabilities (npm audit) |
| `npm run typecheck` (`tsc --noEmit`) | Pass — after fixing 1 strict-null error |
| `npm run build` (`vite build`) | Pass — 562 kB JS / 141 kB gzip, 18 modules |
| `npm run preview` + browser checks | Pass — see below |

### Defects found and fixed during verification

1. `mergeGeometries()` failed on mixed indexed/non-indexed primitives (deciduous trees, flowers) → all merged parts are now normalized to non-indexed; geometry merge now throws loudly on failure.
2. `PCFSoftShadowMap` was removed in three r187 → switched to `PCFShadowMap` (the filtered implementation) with `shadow.radius = 3` for softness.
3. Visible hard apron edge at maximum zoom-out (found by screenshot review) → apron enlarged to 1680 × 1680 m, fog range retuned (480–1450 m), camera far plane raised to 1800 m; horizon now fades fully before any world edge.

### Terrain acceptance checks (from runtime data, `?debug=1` hook)

| Check | Requirement | Measured | Verdict |
| --- | --- | --- | --- |
| 1. Plot dimensions | exactly 256 × 256 m | 256 × 256 m (mesh bounding box) | Pass |
| 2. Interior flatness | uniform elevation | min −7.8e-15 m, max +7.8e-15 m, range 1.57e-14 m (tolerance 1e-6 m) | Pass |
| 3. Interior buildability | every cell buildable | 65,536 / 65,536 cells; boundary samples correct | Pass |
| 4. Perimeter non-overlap | no decoration inside plot | min clearance 0.78 m beyond plot edge (grass tufts; all types > their rule margin) | Pass |
| Grid visibility (TER-008) | hidden outside build mode | no grid exists yet (build mode out of scope) | Pass (trivially) |
| Coordinate-conversion tests | before placement completes | deferred to Phase 2 (placement) per spec | Not applicable |

Instance counts (runtime): conifers 43, deciduous 34, bushes 91, large rocks 45, small rocks 42, grass tufts 655, flowers 123 (total 1,033).

### Camera and input tests (synthetic PointerEvent/WheelEvent sequences)

| Test | Expected | Measured | Verdict |
| --- | --- | --- | --- |
| Desktop mouse drag +200 px (800 px canvas) | azimuth 45° → 315° (−90°) | 315.00° after damping settled; zoom unchanged | Pass |
| Desktop wheel zoom (deltaY −240) | half-height 125 → 93.7 | 93.8 (damping converged) | Pass |
| Two-finger pinch 200 → 280 px | zoom target 66.9 | 66.9 exactly | Pass |
| Two-finger pan (both fingers +100 px) | no rotation, no zoom | azimuth and zoom unchanged | Pass |
| One finger lifted after pinch, then drag +100 px | rotation resumes, −45° | 315° → 270.00° | Pass |
| Mobile portrait (390 × 844) one-finger drag +210 px | −89.57° | 315.43° (exact) | Pass |
| Mobile portrait pinch 200 → 300 px | zoom 340 → 226.7 | 226.7 | Pass |

### Responsiveness and page behaviour

- Viewport 1280 × 800 and 390 × 844: canvas matches container exactly (ResizeObserver), initial zoom fits the plot width on portrait (half-height 340 = clamp of fit rule).
- `touch-action: none` on canvas; `overflow: hidden` + `overscroll-behavior: none` on body; `document.scrollingElement.scrollTop === 0` and body scroll height equals inner height (no page scrolling).
- `?quality=low` and `?quality=high` load without errors; debug hook confirmed absent without `?debug=1`.
- Console: no errors, no warnings in the final build (checked after each fix and at the end of the session).

### Rendering cost (renderer.info, medium quality)

- Draw calls: **10** (plot, apron, kerb, 7 instanced decoration meshes).
- Triangles: **103,518**. Materials: 4. Shader programs: 5. Textures: 0 image textures (shadow map only).
- Render-on-demand: GPU work only while the camera animates or on resize.

### Visual verification (screenshots + pixel statistics + vision-model review)

- Default desktop, rotated/zoomed desktop, and mobile portrait views verified: flat grass-and-soil plot, visible boundary kerb, natural perimeter scatter, soft shadows under vegetation, no z-fighting/black areas/floating objects, realistic low-poly (not voxel), restrained composition, smooth fog fade at the horizon with no visible world edge.
- Shadow map confirmed rendering via on/off frame-diff (map exists at preset resolution; frames differ).

### Frame-time measurement (non-representative)

- `measureFrameTimes(3000)` under forced continuous rendering: 15 frames, avg 214.9 ms, p50 233.3 ms, p95 250.1 ms, p99 250.1 ms.
- **These numbers are artifacts of CPU (SwiftShader) software rendering in a headless browser and are NOT representative of any device, mobile or desktop.** They are recorded only as evidence that the measurement harness works.

### Not performed / limitations

1. **No physical-device testing.** No claim is made about real mobile frame rates; the 60 FPS target remains unmeasured (blocked by TFA-003 device-tier decision).
2. **Touch input via synthetic pointer events only.** Real browser gesture interception on physical touchscreens (iOS Safari especially) is unverified.
3. **Device pixel ratio cap untested above 1.0** (headless browser reports DPR 1); the cap logic is a single `Math.min` call.
4. `visibilitychange` pause/resume implemented but not browser-verified (headless tab-switching not exercised).
5. Sustained-session thermal/battery behaviour: out of scope for this report.


---

## TFA-008 — Construction vertical slice — 2026-12-11

### Implemented (not yet verified)
- Separate 1 m build grid (257 lines per axis) toggled by the Build Workshop HUD.
- Pointer-to-ground raycast and cursor-centred cell snapping.
- Green valid / red invalid 12 × 10 m workshop preview; 90-degree footprint rotation.
- Plot-boundary and occupied-cell validation.
- Workshop blockout placement, click selection with outline, and Delete/Backspace demolition.
- Build mode temporarily disables camera pointer pan/rotation while preserving wheel/pinch zoom.
- Terrain mesh and world buildability implementation are not modified.

### Verification status
- **Typecheck:** Not run in this environment.
- **Production build:** Not run in this environment.
- **Browser interaction/regression checks:** Pending preview deployment.
- **Physical-device touch/performance:** Not run.
- **Conclusion:** Source implementation is committed to the feature branch. No build, runtime, visual, or device pass is claimed until the corresponding checks are actually executed.
