# ADR-007: Flat Plain World Map V2

- **Status:** Accepted
- **Date:** 2026-12-11
- **Scope:** The Foundry Age only

## Decision

The next world-map iteration is a broad, open, completely flat plain intended for an industrial city-builder.

### Map geometry

- Keep the current square playable plot at **256 × 256 metres** for the first playable construction milestone.
- Keep the plot centred at world origin `(0, 0, 0)`, with `+Y` up, `+X` east and `+Z` south.
- Keep the playable surface exactly at `Y = 0`; no hills, slopes, rivers, cliffs, lakes, or elevation noise are permitted inside the buildable plot.
- Keep the full plot buildable from the start. Do not place trees, rocks, decorative props, roads, or buildings inside it.
- Do not increase the map size until building scale, camera framing, and a first construction loop have been validated. A larger map now would increase camera, visibility, and content costs without proving gameplay value.

### Surface and visual identity

- Use a broad, continuous grassland surface with restrained natural colour variation; avoid obvious repeating tiles and noisy high-frequency detail.
- The plot must read as a usable city-building surface, not as a fenced miniature diorama.
- The transition to the surrounding world must be visually continuous. The boundary may be readable through subtle material/ground treatment, not a tall wall or obstructive fence.
- Keep low-density decorative vegetation and rocks outside the playable plot only. No natural terrain relief is introduced.
- Use fixed daytime lighting and economical shadows for the initial map.

### Construction coordinates

- Retain the provisional 1 m grid mapping from ADR-005 for the first placement prototype: 256 × 256 cells, cell centres at `(-127.5 + i, 0, -127.5 + j)`.
- The grid is a gameplay overlay, hidden during normal play and shown only in build mode.
- Validate the 1 m cell against real building footprints before treating it as a permanent rule. Buildings may occupy multiple cells; 90-degree rotation remains provisional.
- Keep map rendering, buildability rules, and grid coordinates separate. A visual grid must never modify terrain geometry or define whether a point is buildable.

### Runtime and performance

- Reuse the existing Three.js world and render-on-demand architecture; do not add a second terrain system or a generic map editor.
- Preserve the approved terrain/camera baseline. All map iteration remains on this feature branch until reviewed.
- Keep deterministic procedural decoration and shared materials. Profile before adding more geometry, textures, shadows, or draw calls.
- The current 60 FPS objective remains a measured target, not a guarantee.

## Why this decision

The current prototype already satisfies the essential geometric requirements of a flat plain: a 256 × 256 m level buildable plot with a separate decorative perimeter. Replacing that geometry wholesale would add regression risk without delivering a gameplay benefit. V2 therefore treats the map as a deliberate world-design iteration over the existing world foundation, not as a second parallel terrain implementation.

## Explicitly out of scope

- Terrain heightmaps, hills, valleys, rivers, lakes, coastlines, and biomes.
- Map streaming, chunk loading, procedural expansion, and unlockable land.
- Roads, buildings, farms, resources, economy, and production systems.
- Multiplayer, persistence, backend services, and a general-purpose map editor.

## Acceptance criteria for the next implementation slice

1. Existing plot remains exactly 256 × 256 m and flat within the documented tolerance.
2. All 65,536 one-metre cells remain buildable; perimeter decorations never overlap the plot.
3. Surface and perimeter read as one continuous flat world, with no visible hard world edge at supported camera limits.
4. Build-grid visibility can be toggled without changing terrain geometry or buildability.
5. Coordinate-to-cell conversion and boundary cases have automated tests.
6. Existing camera rotation, zoom, pan, and touch behaviour remain regression-tested.
7. Build and typecheck pass; browser checks are repeated; physical-device performance is explicitly marked unverified until tested.
