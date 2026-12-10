# ADR-004: Rendering Technology Selection

- **Status:** Accepted
- **Decision:** Use Three.js as the project's 3D rendering library.
- **Rationale:** It provides a flexible browser-based 3D foundation suitable for a mobile-first web prototype and leaves control over the game's systems and architecture with the project.
- **Trade-offs:** Three.js is not a complete game engine. The project must implement or select input, camera controls, simulation, placement, UI, persistence, asset workflows, and other game systems. Browser/device GPU capabilities and thermal constraints require real-device testing.
- **Proposed companion stack:** TypeScript + Vite + npm. This is a proposed scaffold, not yet implemented or version-pinned.
- **Decision owner:** User-selected technology.
- **Revisit when:** A prototype demonstrates unacceptable performance, platform limitations, or development cost on the agreed target devices.