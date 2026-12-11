# Technical Architecture

## Selected rendering technology

**Three.js** is selected for 3D rendering.

Three.js is a rendering library, not a complete game engine. The project owns the small set of runtime systems required by The Foundry Age.

## Nova Engine scope

Nova Engine is the internal name for the game-specific runtime and tooling layer inside this repository. It is not a separate repository, separately published package, or general-purpose engine.

Build only reusable boundaries that have a concrete use in The Foundry Age. Do not build speculative editor tooling, scripting languages, networking, physics frameworks, or generic plugin systems ahead of demonstrated gameplay needs.

## Application foundation

- Language: TypeScript
- Build tool and development server: Vite
- 3D rendering: Three.js
- Package management: npm
- Target: mobile-first browser runtime, with Android packaging evaluated after the web prototype is stable

## Proposed module boundaries

Keep modules small and explicit. Introduce them as each vertical slice needs them:

- **Engine Core:** startup/shutdown lifecycle, frame scheduling, shared runtime services, and resource disposal.
- **Renderer/Scene:** Three.js renderer, scene composition, lighting, quality settings, and render-on-demand/continuous rendering policy.
- **World/Terrain:** world dimensions, continuous ground surface, perimeter decoration, and coordinate utilities.
- **Camera/Input:** orthographic isometric camera, pointer/touch gesture interpretation, pan, rotation, and zoom.
- **Build System:** grid coordinates, building footprints, snapping, rotation, placement preview, and collision/occupancy validation.
- **Assets:** GLB/glTF loading, shared materials, asset lifecycle, and low-cost fallback assets.
- **Game Domain:** buildings, resources, recipes, production, storage, and progression. Keep domain rules independent of Three.js where practical.
- **UI:** touch-first construction controls, contextual building panels, inventory, and feedback.
- **Persistence/Backend:** undecided; do not introduce until a concrete offline-save or online requirement is approved.

## Repository structure direction

Keep the application and Nova Engine in this single repository. As modules become real, prefer a structure such as:

    src/
      engine/
        core/
        rendering/
        world/
        camera/
        input/
        assets/
        build/
      game/
        domain/
        buildings/
        economy/
        ui/
      main.ts

This is a target boundary, not a requirement to create empty folders immediately. Existing terrain and camera modules should be migrated only when there is a concrete benefit and regression coverage.

## Architecture approach

Start with a modular monolith. Keep domain rules deterministic and testable without rendering wherever practical. Avoid distributed services and premature abstraction. Preserve the current working terrain/camera prototype while adding construction as the next vertical slice.

## Risks and constraints

- Browser and device support for WebGL/WebGPU varies; establish a WebGL baseline and evaluate alternatives only with measured benefit.
- Three.js does not supply complete game-engine systems.
- Stylized isometric scenes can become expensive through many unique meshes, materials, shadows, and transparent effects; use shared materials and instancing where appropriate.
- Mobile GPU, memory, thermal, and battery limits require physical-device profiling.
- 60 FPS is a target to measure, not a guarantee.
