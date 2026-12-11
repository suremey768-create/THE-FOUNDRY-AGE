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

## TFA-006 — Seamless buildable ground + map-control fixes — 2026-12-11

### Environment

- **Machine:** Linux sandbox, Node.js v24.23.0, npm 11.21.3, Python 3.12.16 (Pillow 11.3.0, NumPy 2.1.3).
- **Browser:** Headless Chromium via agent-browser (Playwright), WebGL2 via SwiftShader (CPU software rendering).
- **Application:** production build (`vite build`) served by `vite preview`, medium quality, `?debug=1` hook.
- **Before/after comparison:** the parent commit (6e7e1e7) was built in a git worktree and served side-by-side; both builds captured at identical, verified camera states (azimuth 45°, zoom 125 default / zoom 70 close-up, 1280 × 800 viewport).

### Commands executed and results

| Command | Result |
| --- | --- |
| `npm ci` | Pass |
| `npm run typecheck` (`tsc --noEmit`) | Pass — no errors |
| `npm run build` (`vite build`) | Pass |
| `npx tsx scripts/pan-direction-audit.ts` | Pass — 13/13 rows (4 directions + diagonal + azimuth sweep 0°–360°), content shift equals pointer delta within 1.5 px |
| `npx tsx scripts/ground-continuity-audit.ts` | Pass — 10/10 checks (see below) |
| `python3 scripts/seam-analysis.py …` | Pass — boundary at interior-noise level after the fix (see below) |

### Ground continuity (runtime buffer audit, `ground-continuity-audit.ts`)

| Check | Measured | Verdict |
| --- | --- | --- |
| No kerb mesh in scene | none (was: 4-box ring at ±128.7 m, 0.12 m tall) | Pass |
| Ring has no triangle inside the plot | 0 of 86,152 triangles | Pass |
| Ground coverage complete | 0 holes on the 8 m grid over [-840, 840]² | Pass |
| Plot and ring coplanar at y = 0 | max \|y\| = 2.2e-14 m (was 8 cm step) | Pass |
| Shared-boundary vertices coincide, identical colours | 128 vertices matched, 0 mismatches, max delta 0.0 | Pass |
| Boundary vertices on the shared 8 m grid | 0 off-grid | Pass |
| No decoration inside the plot | min clearance 0.783 m beyond the edge; 1,033 instances | Pass |
| Plot flatness (TER-002) | range 1.6e-14 m (tolerance 1e-6) | Pass |
| Plot footprint (TER-001) | exactly 256 × 256 m | Pass |
| Buildability (TER-003) | every interior cell buildable | Pass |

### Pixel-level seam measurement (`seam-analysis.py`, RGB distance ±6 px across the projected boundary)

| Build | Boundary (median per edge) | Interior control line | Dark-line dip |
| --- | --- | --- | --- |
| Before (zoom 70 close-up) | up to 29.3 (west edge) | 1.4 | 4.9–5.5 (kerb) |
| After (zoom 70 close-up) | 0.0–2.2 (all four edges) | 1.0–1.7 | −0.1–0.2 |

After the fix the boundary measures at or below the natural colour variation of interior ground; a vision-model review of the same screenshots independently confirms: no visible border/frame/line/step, the central area is empty of objects, and the ground reads as one continuous meadow.

### Camera and input tests (synthetic PointerEvent/WheelEvent via the real input pipeline)

| Test | Expected | Measured | Verdict |
| --- | --- | --- | --- |
| Left-drag right +100 px | content +100 px | +99.9 px | Pass |
| Left-drag down +100 px | content +100 px | +99.9 px | Pass |
| Left-drag left −100 px | content −100 px | −99.9 px | Pass |
| Left-drag up −100 px | content −100 px | −99.9 px | Pass |
| One-finger touch drag +100 px | content +100 px | +100.0 px (after damping settled) | Pass |
| Numeric audit across azimuths 0–360° | content = pointer delta | 13/13 PASS | Pass |
| Right-drag +200 px (desktop rotate) | azimuth 45° → 315° | 315.00° | Pass |
| Wheel deltaY −240 | zoom 125 → 93.71 | 93.72 | Pass |
| Two-finger pinch 400 → 200 px | zoom 125 → 250 | 250.00 | Pass |
| Two-finger twist +90° clockwise | azimuth +90°, content follows fingers | 134.97°; probe position matches the camera-basis prediction exactly | Pass |
| Simultaneous pinch + twist | both applied | zoom 250 → 131.58 (= 250·400/760), azimuth +90° | Pass |
| Mouse pointer joining a touch pan | no pinch/rotate, pan continues | content +100 px, azimuth/zoom unchanged | Pass |
| Pinch → lift one finger → drag +80 px | pan resumes, no jump | exactly +80.0 px | Pass |
| Two-finger parallel drag (both +100, +60 px) | no zoom, no rotation | azimuth 45°, zoom 125 unchanged | Pass |

### Rendering cost and page behaviour

- Draw calls: **9** (was 10); triangles: **130,102** (was 162,918); materials: 3; kerb mesh and material removed.
- Mobile portrait 390 × 844 (iPhone 14 emulation): canvas 780 × 1688 (DPR 2), zoom clamps to fit the plot width, 9 draw calls, no console errors.
- `?quality=low` and `?quality=low&debug=1` load with shadow maps enabled and no console errors.
- Console: no errors and no warnings in the final build.

### Not performed / limitations

1. **No physical-device testing.** Real finger input (especially iOS Safari gesture interception for two-finger twist) remains unverified (TFA-003).
2. Headless screenshots use SwiftShader software rendering; colours are production-accurate but frame times are not measured in this session (render-on-demand loop unchanged).
3. The pan/twist semantics were verified with synthetic events and numeric projection math, not with real touch hardware.
