# Terrain Specification — V1

## Requirements

- **TER-001:** The buildable plot measures exactly 256 × 256 world metres.
- **TER-002:** The buildable interior is level and has uniform elevation.
- **TER-003:** The entire interior is available for construction from the beginning.
- **TER-004:** No prebuilt buildings, roads, farms, or blocking features appear inside the plot.
- **TER-005:** The surface uses a restrained grass-and-soil visual treatment.
- **TER-006:** Decorative perimeter elements remain outside the buildable boundary.
- **TER-007:** Perimeter elements do not block or reduce the buildable area.
- **TER-008:** The construction grid is hidden during normal play and shown only in an appropriate build mode.
- **TER-009:** A one-metre placement snap is a provisional starting point, subject to building-footprint validation.
- **TER-010:** Ninety-degree building rotation is provisional and must be validated against the eventual placement design.

## Acceptance checks

1. Verify the generated plot dimensions from runtime data, not visual estimation.
2. Verify interior elevation consistency within a documented numerical tolerance.
3. Verify that every valid interior cell is reported as buildable.
4. Verify that perimeter decorations do not overlap the buildable region.
5. Verify grid visibility changes correctly with build mode.
6. Add automated tests for coordinate conversion and provisional snapping before placement is considered complete.
7. Benchmark the terrain on representative physical mobile devices and record frame-time percentiles (p50, p95, p99), device details, and thermal conditions.

## Open decisions

- World origin and axis convention
- Terrain mesh and material strategy
- Exact boundary treatment
- Elevation tolerance
- Target mobile device tier
- Whether one-metre snapping works for all planned building footprints
