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
- [x] Add separate non-blocking perimeter decoration (runtime-verified clearance)
- [x] Implement isometric default camera, rotation, and zoom
- [ ] Validate touch behavior on physical devices (synthetic-event verification done; real devices pending TFA-003)
- [ ] Record performance measurements on physical devices (headless data is not a substitute)

## Phase 2 — Construction foundation
- [x] Define provisional 1 m grid and 12 × 10 m workshop footprint using ADR-005 coordinates
- [x] Implement build-mode grid overlay as a separate scene object; terrain geometry remains unchanged
- [x] Implement translucent green/red workshop placement preview
- [x] Implement cell snapping, 90-degree footprint rotation, plot-boundary checks, and occupied-cell validation
- [x] Place, select, and demolish a test workshop blockout
- [x] Create a lightweight stylized industrial workshop blockout with foundation, walls, roof, vent, and chimney
- [ ] Verify build/typecheck, automated placement edge cases, visual scale, camera readability, and physical-device performance

**Implementation status:** First vertical slice committed on `feature/nova-engine-single-repo-baseline`. Runtime/build verification is pending; do not treat Phase 2 as QA-complete.

## Phase 3 — Economy prototype
- [ ] Validate one small production and logistics loop using the test building
- [ ] Define resources, recipes, storage, and balancing only after prototype evidence

## Phase 4 — Progression and content
- [ ] Define progression, objectives, building catalogue, and content scope

## Phase 5 — Release preparation
- [ ] Platform, compatibility, performance, QA, save-data, and release planning

## Delivery rule

Each phase should produce a playable, testable increment. Do not build a large catalogue or backend before the construction and first-production loops are proven.
