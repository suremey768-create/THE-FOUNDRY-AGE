# Development Roadmap

## Phase 0 — Foundation
- [x] Establish project documentation baseline
- [x] Select Three.js for rendering
- [ ] Confirm target mobile device tier (TFA-003)
- [x] Scaffold TypeScript + Vite + Three.js (three 0.187.0, TypeScript 5.9.3, Vite 8.4.2)

## Phase 1 — Terrain and camera prototype
- [x] Define coordinate convention (ADR-005)
- [x] Implement flat 256 × 256 buildable terrain (runtime-verified: dimensions, flatness, full buildability)
- [x] Add separate non-blocking perimeter decoration (runtime-verified clearance)
- [x] Implement isometric default camera, rotation, and zoom (mouse, wheel, and touch verified in headless browser)
- [ ] Validate touch behavior on physical devices (synthetic-event verification done; real devices pending TFA-003)
- [ ] Record performance measurements (headless CPU-rendering smoke data recorded in TEST_REPORTS.md; on-device percentiles pending)

## Phase 2 — Construction foundation
- [ ] Define building footprint data
- [ ] Implement build-mode grid and placement validation
- [ ] Validate snapping and rotation rules

## Phase 3 — Economy prototype
- [ ] Validate a minimal production and logistics loop
- [ ] Define resources, recipes, storage, and balancing only after prototype evidence

## Phase 4 — Progression and content
- [ ] Define progression, objectives, and content scope

## Phase 5 — Release preparation
- [ ] Platform, compatibility, performance, QA, and release planning
