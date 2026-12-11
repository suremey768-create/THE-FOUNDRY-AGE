# ADR-006: Nova Engine Scope and Repository Placement

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

The Foundry Age needs a small runtime layer for rendering, world management, camera/input, construction, assets, and game-specific systems. A separate general-purpose engine repository would add package/version coordination and maintenance overhead before a second game or external engine user exists.

The project also needs a clear visual direction: a stylized isometric industrial city-builder. SimCity BuildIt is a high-level reference for readable presentation and construction feedback, not a source of copied assets, UI, branding, or game systems.

## Decision

1. Nova Engine will live inside the THE-FOUNDRY-AGE repository.
2. Nova Engine is a game-specific runtime and tooling layer, not a general-purpose engine or separately published package.
3. Three.js remains the rendering foundation.
4. The repository remains a modular monolith. Modules are introduced when a playable vertical slice needs them; empty framework scaffolding is not required.
5. The game adopts a stylized isometric industrial city-builder visual direction with original industrial assets and identity.
6. The current terrain/camera baseline must be preserved. New work proceeds on feature branches and is reviewed before merging.

## Consequences

### Benefits

- One repository and one version history for the game and its runtime.
- No premature package publishing or cross-repository dependency management.
- Faster iteration across camera, terrain, placement, and game-specific rendering.
- Clear separation can still exist at the source-module level.

### Costs and constraints

- Engine modules are coupled to the game's needs and should not be marketed as reusable across unrelated games.
- Module boundaries need discipline to prevent game rules from leaking into rendering code.
- The isometric visual target requires consistent scale, lighting, materials, and mobile performance budgets.

## Initial module boundaries

Introduce these only as implementation requires:

- Engine core and lifecycle
- Rendering and scene management
- World and terrain
- Camera and input
- Build grid and placement
- Asset loading and resource disposal
- Game domain and UI

Economy, persistence, networking, multiplayer, and editor tooling remain out of scope until separately justified.

## Next implementation slice

Phase 2 is the construction foundation: define grid/footprint conventions, add a non-invasive build grid, implement placement preview and validation, then validate scale with one representative industrial workshop/foundry asset or blockout.
