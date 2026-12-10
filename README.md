# The Foundry Age

A mobile-first industrial civilization-building game about turning an empty frontier into a thriving industrial empire.

> **Project status:** Pre-production / documentation baseline  
> **Working title:** The Foundry Age  
> **Rendering technology:** Three.js  
> **Application stack (proposed):** TypeScript + Vite

## Current vision

- Begin with an entirely empty, level building plot.
- Build and expand an industrial civilization through production, logistics, and progression.
- Use a clean, readable **realistic low-poly** visual direction.
- Design for touch-first mobile play, with desktop support considered where practical.

## World baseline

- Buildable area: **256 × 256 metres**.
- The entire interior is level and buildable from the start.
- No pre-placed buildings, roads, farms, or blocking terrain features.
- Decorative vegetation and rocks are restricted to a separate perimeter outside the buildable area.
- Daylight is fixed for the initial prototype; shadows should be soft and economical.

## Technology decision

**Three.js is selected for 3D rendering.** It is a rendering library, not a complete game engine. Input, game state, placement, UI, persistence, and other systems must be designed and implemented separately. TypeScript and Vite are the proposed application foundation; versions and device targets remain to be confirmed.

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
- [Architecture decisions](docs/decisions/)

## Immediate next step

Create a minimal Three.js + TypeScript + Vite application and implement only the terrain and camera prototype. Confirm coordinate conventions and a representative mobile test device before expanding scope.
