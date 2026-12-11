# Development Roadmap

## Phase 0 — Foundation
- [x] Establish project documentation baseline
- [x] Select Three.js for rendering
- [ ] Confirm target mobile device tier (TFA-003)
- [x] Scaffold TypeScript + Vite + Three.js (three 0.187.0, TypeScript 5.9.3, Vite 8.4.2)
- [x] Decide Nova Engine is game-specific and lives inside this repository

## Phase 1 — Terrain and camera prototype
- [x] Define coordinate convention (ADR-005)
- [x] Implement flat 256 × 256 buildable terrain (runtime-verified: dimensions, flatness, full buildability)
- [x] Add continuous ground/perimeter treatment (runtime-verified seam continuity)
- [x] Implement isometric camera pan, rotation, and zoom
- [ ] Validate touch behavior on physical devices (synthetic-event verification done; real devices pending TFA-003)
- [ ] Record performance measurements on physical devices (headless data is not a substitute)

## Phase 2 — Construction foundation (next)
- [ ] Define grid cell size and building footprint data using ADR-005 coordinates
- [ ] Implement build-mode grid overlay that does not alter the world ground
- [ ] Implement a translucent placement preview with valid/invalid states
- [ ] Implement snapping, rotation, bounds checks, and occupied-cell validation
- [ ] Place, select, move (if approved), and remove a test building
- [ ] Create one representative stylized industrial workshop/foundry asset or validated blockout
- [ ] Verify building ground contact, scale, camera readability, and mobile performance

## Phase 3 — Economy prototype
- [ ] Validate one small production and logistics loop using the test building
- [ ] Define resources, recipes, storage, and balancing only after prototype evidence

## Phase 4 — Progression and content
- [ ] Define progression, objectives, building catalogue, and content scope

## Phase 5 — Release preparation
- [ ] Platform, compatibility, performance, QA, save-data, and release planning

## Delivery rule

Each phase should produce a playable, testable increment. Do not build a large catalogue or backend before the construction and first-production loops are proven.
