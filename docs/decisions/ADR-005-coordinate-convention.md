# ADR-005: Coordinate Convention and Prototype Rendering Parameters

- **Status:** Accepted for the terrain prototype
- **Decision owner:** Implementation task (resolves open decisions left by ADR-001/ADR-002 and TERRAIN_SPECIFICATION.md)
- **Revisit when:** gameplay placement is designed (grid/snap rules), or a representative device tier (TFA-003) forces camera/rendering changes.

## Decision

### World coordinate convention

- **Unit scale:** 1 world unit = 1 metre.
- **Axes:** three.js defaults — `+Y` up, `+X` east, `+Z` south.
- **Origin:** the centre of the buildable plot is the world origin `(0, 0, 0)`.
- **Plot extent:** the 256 × 256 m buildable area spans `x ∈ [-128, +128]` and `z ∈ [-128, +128]`.
- **Buildable surface:** exactly flat at `y = 0`.
- **Provisional grid mapping** (for the future placement phase): cell `(i, j)` with `i, j ∈ [0, 255]` maps to cell centre world position `(-128 + i + 0.5, 0, -128 + j + 0.5)`. This is provisional until building-footprint validation (TER-009/TER-010).
- **Buildability invariant (ADR-003):** a world point is buildable iff `|x| ≤ 128 && |z| ≤ 128` (inclusive boundary).

### Terrain mesh and material strategy

- Single shared vertex-colour law `paintMeadowSurface` (Terrain.ts): seeded fBm value noise, no textures, no normal maps, no texture memory. The buildable plot is an indexed `PlaneGeometry(256, 256, 32, 32)` and the perimeter ring is four merged indexed strips (`1680×712`, `712×256` etc.), ALL sampled on the same world-space 8 m grid, so the shared boundary has coincident vertices with identical colours (seamless by construction).
- One shared `MeshStandardMaterial` (`vertexColors: true`, `flatShading: true`) reused by the plot, the perimeter ring, and vertex-coloured decorations. The whole scene uses three materials.

### Boundary treatment

- **Revised 2026-12-11 (TFA-006): the buildable boundary is visually invisible.** The earlier kerb ring and the 8 cm apron offset were removed as explicit boundary markers; a dry worn band near the edge was replaced by a uniform dry cast so no colour band marks the boundary.
- The perimeter ground is a ring with a rectangular hole exactly matching the plot, coplanar with it at `y = 0`: no step, no overlap, no z-fighting; the ground reads as one continuous meadow. The technical buildable boundary (`|x| ≤ 128 && |z| ≤ 128`, ADR-003) is unchanged for game logic and placement — future build-mode UI must render its own grid/highlight, not rely on a visible edge.
- Distance fog blends the ring's far edge into the sky before it can reach the frame at any zoom.

### Elevation tolerance

- Interior flatness tolerance: **1e-6 m** (TER-002). Measured prototype flatness range: `1.57e-14 m` (float rounding of the plane rotation).

### Camera parameters (prototype)

- Orthographic, true-isometric default: elevation `35.264°` (`atan(1/√2)`), initial azimuth `45°`, fixed orbit distance `420 m`, near/far `10/1800`.
- Zoom = orthographic half-height in metres, clamped to `[64, 340]`; default view fits ~200 m of width (clamped), so portrait phones still frame the full plot.
- Input: left-drag (mouse) / one finger (touch) pans with grab-the-map semantics (the ground content follows the pointer on both axes; the screen basis is `right = (cos az, −sin az)` and `up = (−sin az, −cos az)/sin(elevation)`); right-drag rotates (one full viewport-height drag ≈ one revolution); two-finger twist rotates the map with the fingers while two-finger pinch zooms, both simultaneously; wheel/trackpad-pinch zooms. Pointer Events only (no Touch Events), so gestures never fire twice.

### Quality configuration

- `?quality=low|medium|high` (default `medium`): shadow map 1024/2048/4096, max device pixel ratio 1.5/2/2, MSAA off/on/on.
- Shadows: one directional light, PCF filter with radius 3 texels (three r187 removed `PCFSoftShadowMap`; `PCFShadowMap` is the filtered implementation). The static scene renders the shadow map once (`autoUpdate = false`).
- Render-on-demand: frames render only while the camera animates, on resize, or when quality changes.

## Consequences

- Placement, save-data, and multi-tile logic can assume plot-centred coordinates and 1 m = 1 unit.
- The grid mapping remains provisional and must be validated against building footprints before Phase 2 (TER-009/TER-010).
- Camera limits and the fog/apron extents are coupled (see `src/game/config.ts`) and were sized so no world edge is visible at maximum zoom-out.

## Trade-offs

- Vertex-colour terrain avoids texture memory and asset pipelines at the cost of lower close-up surface detail; acceptable for the prototype, revisit with an art budget pass.
- The 8 m shared sampling grid keeps the plot/ring seam mathematically invisible and cheap (ground total ~88 k triangles, single mesh each for plot and ring, no draw-call cost); the ground lost the 2 m fine colour detail of the earlier plot mesh in exchange — acceptable at prototype zoom levels, revisit if close-up detail matters.
- An invisible boundary means placement UI cannot rely on a visible edge; the build-mode grid (TER-008) must communicate the buildable area instead.
