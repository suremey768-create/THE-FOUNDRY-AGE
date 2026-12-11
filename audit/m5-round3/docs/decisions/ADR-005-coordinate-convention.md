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

- Single indexed `PlaneGeometry(256, 256, 128, 128)` (2 m colour resolution) with a procedural **vertex-colour** layer from seeded fBm value noise: no textures, no normal maps, no texture memory.
- One shared `MeshStandardMaterial` (`vertexColors: true`, `flatShading: true`) reused by the plot, the perimeter apron, and vertex-coloured decorations. The whole scene uses four materials.

### Boundary treatment

- A low, flush **kerb ring** of merged boxes (1.35 m wide, ~0.09 m proud of grade) placed entirely outside `|x|, |z| = 128`, so it visually marks the buildable boundary without entering it.
- A darker meadow **ground apron** (1680 × 1680 m) surrounds the plot at `y = -0.08`; distance fog blends its far edge into the sky before it can reach the frame at any zoom.

### Elevation tolerance

- Interior flatness tolerance: **1e-6 m** (TER-002). Measured prototype flatness range: `1.57e-14 m` (float rounding of the plane rotation).

### Camera parameters (prototype)

- Orthographic, true-isometric default: elevation `35.264°` (`atan(1/√2)`), initial azimuth `45°`, fixed orbit distance `420 m`, near/far `10/1800`.
- Zoom = orthographic half-height in metres, clamped to `[64, 340]`; default view fits ~200 m of width (clamped), so portrait phones still frame the full plot.
- Input: drag rotates (one full viewport-height drag ≈ one revolution, matching OrbitControls feel); wheel/trackpad-pinch and two-finger pinch zoom; rotation is suppressed while two pointers are down.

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
- A 1680 m apron adds ~21 k triangles but no draw calls (single mesh) and removes the visible world edge.
