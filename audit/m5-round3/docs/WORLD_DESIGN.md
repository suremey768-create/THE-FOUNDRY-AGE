# World Design

## Map identity — V2

The constraints below describe the approved default gameplay fixture. Explicitly authored editor maps may use configurable dimensions and polygon permissions under ADR-009; this does not enlarge or alter the default template, introduce streaming/land progression, or change its appearance.

The selected map is a **broad, square, completely flat plain** designed for an industrial city-builder. It contains no natural elevation features. Its visual character comes from the ground surface, distant flat surroundings, restrained perimeter vegetation, lighting, and eventually the player's industrial construction.

## Playable plot

- Dimensions: **256 × 256 metres** for the first construction milestone.
- Shape: square.
- Elevation: exactly level at Y = 0 throughout the playable plot.
- Availability: the entire interior is buildable from the start.
- Initial contents: no buildings, roads, farms, trees, rocks, or other blocking structures.
- Coordinates: plot-centred origin (0, 0, 0), +Y up, +X east, +Z south; 1 world unit = 1 metre.
- Extents: X and Z each span [-128, +128].

The 256 × 256 m size is intentionally retained from the verified prototype. Do not enlarge the map until a representative building footprint, construction loop, and camera framing have been validated.

## Surface and world continuity

- The playable surface uses a restrained, continuous grassland treatment with subtle seeded colour variation.
- Avoid obvious texture repetition, harsh colour noise, or a visible tile pattern.
- The playable plot and surrounding ground must read as one continuous flat world.
- Mark the playable boundary subtly; do not use a tall wall or fence that makes the world feel like a boxed diorama.
- Decorative vegetation and rocks may exist only outside the buildable boundary. They must not intrude into or reduce the playable plot.
- No hills, slopes, cliffs, rivers, lakes, coastlines, or elevation variation are part of this map.

## Construction grid

- The provisional grid is 1 m per cell: 256 × 256 cells.
- Cell (i, j), where i and j are integers from 0 through 255, maps to centre (-127.5 + i, 0, -127.5 + j).
- The grid is hidden during normal play and appears only in build mode.
- The grid is a logical/build-mode overlay. It must not be baked into the terrain mesh or used as the buildability source of truth.
- Building footprints and 90-degree rotation must be validated before the provisional cell-size rule is frozen.

## Camera

The intended presentation is isometric by default, with user-controlled rotation, pan, and zoom. The camera must frame the whole plot on initial load and retain a usable view on portrait mobile screens. Camera limits must not expose a hard edge of the surrounding world.

## Future expansion

Map expansion is deferred. The initial playable milestone uses one complete 256 × 256 m plot. Any later expansion must be justified by actual gameplay and implemented without changing the coordinate convention or breaking existing placements.

## References

- Terrain requirements: docs/TERRAIN_SPECIFICATION.md
- Coordinate convention: docs/decisions/ADR-005-coordinate-convention.md
- Flat plain map decision: docs/decisions/ADR-007-flat-plain-map.md
