# The Foundry Age

A mobile-first industrial civilization-building game about turning an empty frontier into a thriving industrial city.

> **Project status:** Terrain and camera prototype implemented; construction systems not yet implemented  
> **Working title:** The Foundry Age  
> **Rendering:** Three.js (r187)  
> **Application:** TypeScript + Vite + npm  
> **Internal runtime:** Nova Engine, developed in this repository specifically for The Foundry Age

## Current vision

- Build a stylized isometric industrial city-builder.
- Use SimCity BuildIt only as a high-level reference for readable city presentation, building scale, colorful environments, and approachable construction interactions.
- Create an original industrial identity, original assets, UI, economy, and progression.
- Design for touch-first mobile play, with desktop support where practical.
- Keep terrain, perimeter, roads, and buildings visually coherent as one world.

## World baseline

- Buildable area: **256 × 256 metres**, exactly flat and fully buildable from the start.
- No pre-placed buildings, roads, farms, or blocking terrain features inside the plot.
- The buildable plot and surrounding ground form **one continuous meadow**; buildability is enforced by placement rules, not a visible border.
- Decorative vegetation and rocks remain outside the buildable area.
- Daytime lighting is fixed for the current prototype; shadows are soft and economical.

## Current controls

| Input | Action |
| --- | --- |
| Left-drag / one finger | Pan the map |
| Right-drag / two-finger twist | Rotate the camera |
| Scroll wheel / trackpad pinch | Zoom |
| Two-finger pinch | Zoom (can combine with twist) |

## Implemented scope

The current runnable prototype covers terrain, perimeter, lighting, camera, and input only. It does **not** yet contain buildings, roads, farms, workers, factories, economy, inventory, multiplayer, progression, or build mode.

The existing terrain/camera implementation has browser-automated verification recorded in docs/development/TEST_REPORTS.md. Physical-device touch and performance testing remain outstanding.

## Run the prototype

Requirements: Node.js ≥ 20.19 and npm.

    npm install
    npm run dev

Other commands:

    npm run typecheck
    npm run build
    npm run preview

Use npm run dev -- --host to make the development server available to a phone on the same local network.

## Development principles

1. Inspect the repository and current state before changing anything.
2. Implement the smallest testable vertical slice.
3. Preserve the continuous ground and verified camera behavior.
4. Test on real target mobile devices; do not treat 60 FPS as guaranteed.
5. Record decisions, assumptions, test evidence, and known limitations.
6. Do not describe a feature as complete unless implementation and verification support it.

## Documentation

- Game design: docs/GAME_DESIGN.md
- World design: docs/WORLD_DESIGN.md
- Terrain specification: docs/TERRAIN_SPECIFICATION.md
- Art direction: docs/ART_DIRECTION.md
- Technical architecture and Nova Engine scope: docs/TECHNICAL_ARCHITECTURE.md
- Performance guidelines: docs/PERFORMANCE_GUIDELINES.md
- Roadmap: docs/development/ROADMAP.md
- Handoff: docs/development/HANDOFF.md
- Architecture decisions: docs/decisions/
