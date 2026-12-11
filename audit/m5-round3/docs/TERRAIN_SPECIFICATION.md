# Terrain Specification — V2 Flat Plain

TER-001–TER-012 protect the approved default map. M5 author-created maps use the same renderer with configurable dimensions and buildability under `docs/decisions/ADR-009-new-maps-freeform-buildable-areas.md`. Default geometry/colour/instance buffers and full-cell edge placement remain regression fixtures.

## Requirements

- **TER-001:** The playable plot measures exactly 256 × 256 world metres.
- **TER-002:** The entire playable interior is level at Y = 0, with an elevation range no greater than 1e-6 m.
- **TER-003:** The entire interior is available for construction from the beginning.
- **TER-004:** No prebuilt buildings, roads, farms, trees, rocks, or blocking features appear inside the plot.
- **TER-005:** The surface uses a continuous, restrained grassland treatment with subtle deterministic colour variation; avoid obvious repeating tiles and excessive noise.
- **TER-006:** Decorative perimeter elements remain outside the buildable boundary.
- **TER-007:** Perimeter elements do not block or reduce the buildable area.
- **TER-008:** The construction grid is hidden during normal play and shown only in build mode.
- **TER-009:** A one-metre logical placement cell is provisional until representative building footprints are validated.
- **TER-010:** Ninety-degree building rotation is provisional and must be validated against the placement design.
- **TER-011:** The playable plot and surrounding ground read as one continuous flat world; no hard world edge is visible within supported camera limits.
- **TER-012:** The map contains no hills, slopes, cliffs, rivers, lakes, coastlines, or heightmap-based terrain variation.

## Coordinate contract

- 1 world unit = 1 metre.
- Origin is the centre of the plot: (0, 0, 0).
- +Y is up, +X east, +Z south.
- Plot extent is X/Z in [-128, +128].
- Logical cell (i, j) maps to centre (-127.5 + i, 0, -127.5 + j), for i,j in [0,255].
- Buildability is determined by world bounds, not by whether a rendered grid line is visible.

## Acceptance checks

1. Verify plot dimensions from runtime geometry: exactly 256 × 256 m.
2. Verify interior elevation consistency within 1e-6 m.
3. Verify all 65,536 one-metre cell centres are buildable.
4. Verify perimeter decorations do not overlap the playable region.
5. Verify the build grid is hidden outside build mode and does not alter terrain geometry.
6. Test coordinate conversion, edge inclusion/exclusion, snapping, and building-footprint occupancy.
7. Verify camera rotation, pan, zoom, and mobile gesture behaviour after map changes.
8. Benchmark on representative physical mobile devices and record device details plus frame-time p50, p95, and p99.

## Implementation constraints

- Reuse the current Three.js world foundation; do not create a parallel terrain renderer.
- Keep terrain geometry, logical build grid, buildability validation, and perimeter decoration as separate responsibilities.
- Preserve the approved terrain/camera baseline and work only on the feature branch.
- Do not claim mobile performance or touch behaviour is verified without physical-device testing.

## Deferred

Map streaming, chunk loading, unlockable land, roads, buildings, resources, economy, multiplayer, persistence, and backend services.
