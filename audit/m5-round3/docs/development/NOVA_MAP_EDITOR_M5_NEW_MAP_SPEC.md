# Nova Map Editor — New Map and Freeform Buildable Regions (M5)

Implementation and staged verification: [M5 report](NOVA_MAP_EDITOR_M5_REPORT.md). Approved decisions: [ADR-009](../decisions/ADR-009-new-maps-freeform-buildable-areas.md).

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
- Terrain templates, random seeds, biomes, rivers, roads, and automatic decoration authoring. Existing surrounding scenery is retained and adapted to the chosen dimensions.
- Cloud map storage or cross-device synchronization.
- Arbitrary map dimensions beyond the configured sample/memory budget.

## World data contract

Add a versioned buildability section to the canonical world document:

- `buildableAreas: Polygon[]`
- `restrictedAreas: Polygon[]`

Each polygon is an ordered array of at least three finite `{x,z}` points in world metres. The closing edge is implicit. Polygons must be simple (no self-intersection), non-degenerate, and entirely within map bounds.

Schema V2 stores both fields at the top level. Safety budgets: at most 64 polygons, 256 vertices per ring and 1,024 total vertices. No epsilon enlarges construction permissions; coverage is exact over the stored finite binary64 coordinates.

For accepted schema-v1 documents, migration creates a single rectangular buildable polygon equal to the map bounds and an empty restricted list, preserving the original fields without mutating input. Preflight includes prospective V2 permission fields and timestamp headroom; an over-budget legacy document is rejected unchanged with guidance to shorten metadata in a copy.

## Placement rule

For every 1 m cell covered by a building footprint:
- the cell's complete square must lie inside the union of buildable polygons;
- touching an allowed polygon or map boundary is permitted when the complete cell remains contained;
- the cell must not intersect or touch any restricted polygon;
- it must remain within world bounds;
- it must not be occupied.

This conservative cell-based rule prevents buildings from protruding beyond irregular edges. A footprint that crosses a polygon boundary is invalid even if its centre is inside.

Crossing an individual source-polygon edge is allowed if other permitted polygons cover the complete cell; only the union's exposed boundary matters.

## Saving and runtime replacement

- Dimension/sample limits remain 2,048 m per axis and 4,194,304 samples. The UI warns above the default sample count; maximum dimensions are not claimed mobile-safe.
- Compact deterministic JSON uses one 48 MiB payload cap across export/import/save reload. The 1 MiB non-terrain budget includes extended ISO timestamp headroom; conservative int16/paint reservation covers terrain growth. Limit options cannot raise hard ceilings; malformed options, sparse arrays and non-JSON programmatic data are rejected. Browser quota is separate and may reject saving a valid map without damaging earlier valid saves.
- New Map retains the legacy surrounding environment with document-driven bounds. The default fixture preserves its existing buffers and behavior.
- Import and creation prepare detached document/geometry, construction grid, camera, lighting and fog. All participants must activate before the commit point. Tested earlier failures restore old scene references/children and preserve tool/construction state; secondary rollback/cleanup failures are collected while other participants are still handled. After commit, core dirty/history/construction/interaction state resets before disposal. Detached construction cleanup and independent notifications/UI/render publication follow. Errors remain in `worldReplacementDiagnostics` and do not reverse activation; a failing status callback may prevent on-screen publication. Disposal isolation covers listeners registered after ownership through public listener APIs, with independent instanced attribute cleanup. It does not establish general shutdown or GPU-exhaustion recovery.
- Camera viewport changes recalculate zoom ceilings in both views. A fitted map remains framed after landscape/portrait changes; an intentional close-up and pan target are preserved.
- Save writes a fresh immutable snapshot, a backup predecessor pointer when present, the active manifest (commit point), then a sequenced commit record. Pre-commit quota failure preserves the prior valid save and dirty state; confirmation/cleanup failure after commit is a diagnostic for an already saved map. Recovery reads manifest/commit evidence and legacy data in descending known sequence without deleting data. Bare unconfirmed snapshots are retained and reported without automatic activation; there is no UI to browse/export them. Only older valid commit-record snapshots with two newer confirmed saves are pruned after confirmation. Unknown/corrupt/legacy/unrelated data remains, so retention can exceed two snapshots. No cloud sync, autosave or cross-tab writer coordination is implied.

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
