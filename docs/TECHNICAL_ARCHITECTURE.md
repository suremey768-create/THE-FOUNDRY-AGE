# Technical Architecture

## Selected rendering technology

**Three.js** is selected for 3D rendering.

Three.js is a JavaScript 3D library, not a complete game engine. The project must provide its own game loop and define the boundaries for input, simulation, placement, UI, persistence, and content workflows.

## Proposed application foundation

- Language: TypeScript
- Build tool and development server: Vite
- 3D rendering: Three.js
- Package management: npm

Exact dependency versions and browser support targets must be selected when the project scaffold is created and validated.

## Proposed module boundaries

- **World/Terrain:** world dimensions, ground mesh, perimeter decoration, coordinate utilities.
- **Build Area:** buildability queries and boundary rules.
- **Camera/Input:** camera control, pointer and touch gesture interpretation.
- **Placement:** grid display, snapping, rotation, footprint validation (later phase).
- **Rendering/Assets:** scene setup, lighting, materials, asset loading, quality tiers.
- **Game State:** runtime state and deterministic domain rules, introduced when gameplay scope is approved.
- **UI:** touch-first menus and contextual controls.
- **Persistence/Backend:** undecided; do not introduce until requirements justify it.

## Architecture approach

Begin with a modular application in a single repository. Avoid distributed services and premature abstraction. Keep domain rules testable without requiring a rendered scene wherever practical.

## Risks and constraints

- Browser and device support for WebGL/WebGPU varies; establish a WebGL baseline and evaluate alternatives only with measured benefit.
- Three.js does not supply complete game-engine systems.
- Mobile GPU, memory, thermal, and battery limits require physical-device profiling.
- 60 FPS is a target, not a guaranteed outcome.
