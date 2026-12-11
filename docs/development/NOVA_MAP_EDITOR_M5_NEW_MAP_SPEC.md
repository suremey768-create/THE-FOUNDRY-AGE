# Nova Map Editor — New Map and Freeform Buildable Regions (M5)

## Goal

Allow a player/designer to create a world from scratch, define its physical dimensions, draw one or more freeform buildable regions, optionally draw restricted regions, preview the result, and then open it in the integrated editor.

## User flow

1. Choose **New Map**.
2. Enter map name, width and depth in metres.
3. Show estimated terrain samples `(width + 1) × (depth + 1)` and cells `width × depth`; reject dimensions exceeding the configured memory/sample budget before allocating arrays.
4. Open a top-down map-boundary canvas.
5. Draw one or more buildable polygons by tapping/clicking vertices; close the polygon to finish it.
6. Optionally switch to **Restricted Area** and draw forbidden polygons inside or across buildable regions.
7. Edit a polygon by selecting it and moving vertices; undo last vertex, cancel current polygon, delete selected polygon, or clear all.
8. Preview: neutral terrain, green permitted areas, red restricted areas, and map boundary/dimensions.
9. Confirm creation. Create a fresh WorldDocument, initialize terrain, set buildability data, validate, then atomically replace the active world only after validation succeeds.
10. Enter the existing editor with the new world.

## First implementation scope

### Included
- New Map modal/panel integrated into Nova Map Editor.
- Width/depth integer inputs and sample-budget feedback.
- Top-down drawing canvas with mouse and touch.
- Multiple concave buildable polygons.
- Multiple restricted polygons.
- Polygon vertex editing and deletion.
- Validation messages and preview legend.
- New world generation for selected dimensions.
- Versioned schema migration preserving existing maps as fully buildable.
- Build placement validation against the full footprint.
- Unit tests for geometry, migration, dimensions, and placement.

### Explicitly deferred
- Curved boundaries / bezier editing.
- Polygon holes as nested rings (restricted polygons provide the v1 equivalent).
- Terrain templates, random seeds, biomes, rivers, roads, and automatic decoration.
- Cloud map storage or cross-device synchronization.
- Arbitrary map dimensions beyond the configured sample/memory budget.

## World data contract

Add a versioned buildability section to the canonical world document:

- `buildableAreas: Polygon[]`
- `restrictedAreas: Polygon[]`

Each polygon is an ordered array of at least three finite `{x,z}` points in world metres. The closing edge is implicit. Polygons must be simple (no self-intersection), non-degenerate, and entirely within map bounds.

For existing schema-v1 documents, migration creates a single rectangular buildable polygon equal to the map bounds and an empty restricted list. The migration must not mutate the original input.

## Placement rule

For every 1 m cell covered by a building footprint:
- the cell's complete square must lie inside the union of buildable polygons;
- the cell must not intersect or touch any restricted polygon;
- it must remain within world bounds;
- it must not be occupied.

This conservative cell-based rule prevents buildings from protruding beyond irregular edges. A footprint that crosses a polygon boundary is invalid even if its centre is inside.

## Acceptance criteria

- A 500 × 400 m map can be created when within sample limits.
- A concave L-shaped buildable polygon is accepted and rendered accurately.
- Two disjoint buildable polygons are supported.
- A restricted polygon inside a buildable region blocks construction.
- A building with its centre inside but a corner outside is rejected.
- A rotated footprint is checked using its rotated occupied cells.
- Invalid/self-intersecting/out-of-bounds polygons are rejected with actionable errors.
- Existing 256 × 256 maps load as fully buildable without visual or placement regression.
- Failed import or creation leaves the currently active world untouched.
- All operations work with mouse and touch; no page scrolling while drawing on mobile.
