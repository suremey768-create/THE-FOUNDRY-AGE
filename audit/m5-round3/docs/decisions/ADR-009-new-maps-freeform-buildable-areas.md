# ADR-009 — New Maps and Freeform Buildable Areas

- Status: Accepted; implemented on the M5 branch, verification recorded separately
- Date: 2026-12-11
- Branch: `feature/nova-new-map-polygon-build-zones`
- Parent baseline: M4 `a41a697c47fedeaa0b3c26884e4147d10ad3afee`
- Numbering: originally added as a second ADR-008; renumbered to ADR-009 during the approved M5 implementation to distinguish the integrated-editor ADR.

## Context

Nova Map Editor currently edits an existing 256 × 256 m world. New-map creation must allow the user to choose world dimensions and author the buildable footprint freely rather than being restricted to a centred rectangle. Non-buildable terrain remains part of the world; it is not deleted or treated as outside the map.

## Decision

1. Add a New Map workflow with integer width/depth in metres, bounded by the existing terrain sample safety limits.
2. Store construction permissions as world-space polygons in the canonical WorldDocument:
   - `buildableAreas`: one or more allowed polygons. Their union is the permitted construction region.
   - `restrictedAreas`: zero or more forbidden polygons. They subtract from the permitted region.
3. A point is buildable only when it is inside at least one buildable polygon and outside every restricted polygon.
4. Polygon editing must support mouse and touch: place vertices, close polygon, undo last vertex, cancel, select/edit/delete polygons, and create additional regions.
5. Validate polygons for finite coordinates, map bounds, minimum area, duplicate adjacent vertices, and self-intersection. Invalid polygons must not be committed.
6. Building placement validates the entire rotated footprint against the buildable union and restricted polygons. Checking only the building centre is explicitly insufficient.
7. Existing maps migrate with one buildable polygon covering the full map and no restricted polygons, preserving current behaviour.
8. The default 256 × 256 flat-plain map remains unchanged in appearance and remains fully buildable.
9. Map dimensions are data-driven. Renderer, terrain, grid and camera bounds must use document dimensions, not the old fixed 256 m constant.

## Geometry policy

- Coordinate system remains centred, metres, X east, Z south.
- Map bounds are `[-width/2, width/2] × [-depth/2, depth/2]`.
- Polygons are closed implicitly; do not repeat the first vertex at the end.
- Buildable polygons may be concave and disjoint.
- Restricted polygons may be inside or overlap buildable polygons.
- Approved boundary clarification: every complete footprint cell must be contained by the allowed union; contact with allowed/map boundaries is permitted. Touching, crossing, overlapping or enclosing a restricted region is forbidden. This preserves all legacy edge cells.
- Polygon boolean operations are not required for v1; the editor stores source polygons and evaluates permissions against them.

## Consequences

- World schema requires a versioned migration from existing documents.
- The creation UI needs a top-down 2D drawing surface and a live preview.
- Terrain generation remains separate from buildability; a non-buildable area can still receive terrain sculpting, paint, water, roads, and environment objects according to each tool's own rules.
- Large maps must respect the terrain sample cap; UI must show estimated sample count and reject unsafe dimensions before allocation.
- Approved M5 scope: New Map, dimensions, polygon buildability, validation and construction integration. Composition authoring remains deferred; the older editor delivery plan is updated accordingly.
- New maps retain the existing surrounding environment adapted to dimensions. This is compatibility scenery, not an automatic-decoration authoring feature. Default scenery buffers remain unchanged.
- Save/restart restores the latest loadable confirmed candidate identified by manifest/commit evidence. Immutable snapshots and an active-manifest commit preserve the prior valid save on pre-commit quota failure; confirmation follows commit and may report diagnostics. Recovery reads never delete data. Bare unconfirmed snapshots are retained without automatic activation.
- The original 2,048 m axis and 4,194,304 sample ceilings are retained and accompanied by large-map warnings. They are not mobile-safety claims.
- Audit remediation, reconciled to the tested Round 3 implementation: compact JSON has a shared 48 MiB payload cap, 1 MiB non-terrain budget, worst-case terrain reservation and extended ISO timestamp headroom. V1 preflight measures its V2 representation and rejects overflow unchanged. After every runtime participant activates, core history/construction/dirty state resets before disposal; independent notifications retain diagnostics even when UI publication fails. Recovery/save share sequenced evidence selection. Pruning after confirmation removes only older valid commit-record snapshots with two newer confirmed saves; corrupt, unknown, unconfirmed and legacy data is retained even above two snapshots. Public disposal-listener wrappers require ownership before external listeners. See the M5 report for evidence and limits; no new feature or broader recovery guarantee is implied by this documentation reconciliation.
