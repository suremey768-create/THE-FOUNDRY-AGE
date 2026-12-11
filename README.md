# The Foundry Age

A mobile-first industrial city-builder about turning an empty frontier into a thriving industrial settlement.

> **Project status:** Flat terrain/camera prototype plus first construction vertical slice implemented; verification of the latest construction changes is pending.  
> **Working title:** The Foundry Age  
> **Rendering:** Three.js (r187)  
> **Application:** TypeScript + Vite + npm  
> **Internal runtime:** Nova Engine, developed in this repository specifically for The Foundry Age

## Current direction

- Stylized isometric industrial city-builder with an original industrial identity.
- Broad, completely flat plain; 256 × 256 m buildable plot.
- Mobile-first interaction, with desktop support.
- Terrain, perimeter, and placed structures should read as one coherent world.
- SimCity BuildIt is a high-level reference for readable city presentation and approachable construction only; do not copy its assets, branding, UI, or systems.

## World

- Buildable area: **256 × 256 metres**, exactly flat at Y = 0.
- The entire plot is available for construction from the start.
- The logical construction grid is provisionally 1 × 1 m (256 × 256 cells).
- The grid is a separate build-mode overlay; it does not modify terrain geometry.
- Perimeter vegetation and rocks remain outside the buildable plot.

## Current controls

| Input | Action |
| --- | --- |
| Left-drag / one finger (normal mode) | Pan the map |
| Right-drag | Rotate camera |
| Scroll wheel / two-finger pinch | Zoom |
| Two-finger twist | Rotate camera |
| **Build workshop** | Enter/exit build mode |
| Move pointer/finger in build mode | Move snapped placement preview |
| Tap/click in build mode | Place workshop if preview is green |
| Rotate button / R | Rotate workshop footprint by 90° |
| Cancel / Esc | Exit build mode |
| Tap/click a placed workshop | Select it |
| Delete / Backspace | Demolish selected workshop |

In build mode, single-pointer movement is used for placement. Two-finger camera gestures and wheel zoom remain available.

## Implemented prototype scope

- Flat 256 × 256 m terrain with procedural surface colours.
- Separate decorative perimeter, fixed daytime lighting, and isometric camera.
- Camera pan, rotation, zoom, and pointer/touch input.
- 1 m construction grid shown only in build mode.
- Snapped 12 × 10 m workshop blockout preview with green valid / red invalid feedback.
- Footprint rotation, plot-boundary checks, and occupied-cell validation.
- Placement, selection outline, and demolition of the test workshop.

The workshop footprint and grid size remain provisional until representative building sizes and the first gameplay loop are validated. Roads, production, economy, inventory, progression, persistence, and multiplayer are not implemented.

## Run locally

Requirements: Node.js ≥ 20.19 and npm.

    npm ci
    npm run dev

Other commands:

    npm run typecheck
    npm run build
    npm run preview

Use `npm run dev -- --host` to make the development server available to a phone on the same local network.

## Verification

The previous terrain/camera revision has browser-automated verification recorded in `docs/development/TEST_REPORTS.md`. The latest construction vertical slice is committed on a feature branch, but its typecheck, production build, browser interaction checks, and physical-device tests must still be run. Do not interpret earlier terrain/camera test results as verification of the new construction code.

## Development principles

1. Preserve the approved terrain/camera baseline.
2. Work on a feature branch and review diffs before merging.
3. Implement the smallest playable vertical slice.
4. Measure performance on representative devices; 60 FPS is a target, not a guarantee.
5. Record assumptions, test evidence, and limitations.
6. Do not claim completion without implementation and verification evidence.

## Documentation

- Game design: `docs/GAME_DESIGN.md`
- World design: `docs/WORLD_DESIGN.md`
- Terrain specification: `docs/TERRAIN_SPECIFICATION.md`
- Art direction: `docs/ART_DIRECTION.md`
- Technical architecture: `docs/TECHNICAL_ARCHITECTURE.md`
- Performance guidelines: `docs/PERFORMANCE_GUIDELINES.md`
- Roadmap: `docs/development/ROADMAP.md`
- Handoff: `docs/development/HANDOFF.md`
- Architecture decisions: `docs/decisions/`
