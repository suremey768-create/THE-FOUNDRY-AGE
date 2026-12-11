# The Foundry Age

A mobile-first industrial civilization-building game about turning an empty frontier into a thriving industrial empire.

> **Project status:** Terrain prototype implemented and browser-verified  
> **Working title:** The Foundry Age  
> **Rendering technology:** Three.js (r187)  
> **Application stack:** TypeScript + Vite + npm

## Current vision

- Begin with an entirely empty, level building plot.
- Build and expand an industrial civilization through production, logistics, and progression.
- Use a clean, readable **realistic low-poly** visual direction.
- Design for touch-first mobile play, with desktop support considered where practical.

## World baseline

- Buildable area: **256 × 256 metres**, exactly flat, fully buildable from the start (verified from runtime data).
- No pre-placed buildings, roads, farms, or blocking terrain features inside the plot.
- Decorative vegetation, rocks, and a boundary kerb are restricted to a perimeter outside the buildable area.
- Daytime lighting is fixed; shadows are soft and economical.

## Run the prototype
Requirements: Node.js ≥ 20.19 and npm.

```bash
npm install
npm run dev        # development server (LAN-accessible for on-device testing)
```

Other commands:

```bash
npm run typecheck  # tsc --noEmit
npm run build      # production build to dist/
npm run preview    # serve the production build locally
```

URL parameters (used by the automated verification harness):

- `?quality=low|medium|high` — shadow map size / antialias / device-pixel-ratio preset (default `medium`)
- `?debug=1` — expose the `window.__TFA__` runtime hook (world audits, renderer stats, frame-time measurement)

## Controls

| Input | Action |
| --- | --- |
| Left-drag (mouse) / one finger (touch) | Pan the map |
| Right-drag (mouse) | Rotate the camera around the plot |
| Scroll wheel / trackpad pinch | Zoom in / out |
| Two-finger pinch | Zoom in / out (touch) |

## Implemented scope

The first runnable prototype contains exactly the terrain slice (ROADMAP Phase 0 + Phase 1 code items):

- Flat 256 × 256 m buildable terrain with procedural grass-and-soil surface colouring (no textures).
- Decorative outer perimeter: meadow apron, boundary kerb, instanced low-poly trees, bushes, rocks, grass tufts, and limited flowers — all outside the buildable area.
- Fixed daytime lighting with soft, one-shot shadow maps and configurable quality presets.
- Isometric orthographic camera with damped pan, rotation, and zoom; mouse and touch input.
- Shared world-space grass/soil colour field across the buildable plot and outer apron, with matching samples along the plot boundary.
- Render-on-demand loop, resize/visibility handling, and full GPU-resource disposal.

Not implemented (by design): buildings, roads, farms, workers, factories, economy, inventory, multiplayer, progression, build mode, grid overlay.

## Project structure

```
index.html
src/
  main.ts                 # bootstrap, quality/debug parameters, HMR disposal
  game/
    Game.ts               # renderer, scene, render-on-demand loop, resize/visibility
    World.ts              # world composition + runtime invariants (audits)
    Terrain.ts            # buildable plot mesh + procedural surface colouring
    Perimeter.ts          # apron, kerb, instanced decorations + scatter
    CameraController.ts   # isometric orthographic camera, damped rotation/zoom
    InputController.ts    # pointer/touch/wheel gestures
    Lighting.ts           # fixed daytime lights + one-shot soft shadows
    materials.ts          # shared materials (4 total)
    config.ts             # world/camera/quality tunables
    random.ts              # seeded PRNG + value noise
  styles/main.css
```

## Development principles

1. Inspect the repository and current state before changing anything.
2. Implement the smallest testable slice.
3. Test on real target mobile devices; do not treat 60 FPS as guaranteed.
4. Record decisions, assumptions, test evidence, and known limitations.
5. Do not describe a feature as complete unless implementation and verification support that claim.

## Documentation

- [Game design](docs/GAME_DESIGN.md)
- [World design](docs/WORLD_DESIGN.md)
- [Terrain specification](docs/TERRAIN_SPECIFICATION.md)
- [Art direction](docs/ART_DIRECTION.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Performance guidelines](docs/PERFORMANCE_GUIDELINES.md)
- [Roadmap](docs/development/ROADMAP.md)
- [Architecture decisions](docs/decisions/) (incl. [ADR-005: coordinate convention](docs/decisions/ADR-005-coordinate-convention.md))

## Immediate next step

Validate the prototype on a representative physical mobile device (TFA-003: agree the device tier, then record frame-time percentiles and thermal behaviour). After that, start Phase 2 (construction foundation) — see [HANDOFF](docs/development/HANDOFF.md).
