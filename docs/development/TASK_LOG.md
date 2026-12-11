# Task Log

## TFA-001 — Documentation baseline
- **Status:** Done
- **Evidence:** Initial project, design, world, terrain, art, architecture, and performance documents committed.
- **Runtime implementation:** None.

## TFA-002 — Rendering technology selection
- **Status:** Done
- **Decision:** Three.js selected; see ADR-004.
- **Runtime implementation:** None.

## TFA-003 — Target mobile device baseline
- **Status:** Open
- **Next action:** Agree representative low/mid-tier test devices and browsers, then run on-device frame-time/thermal profiling and real-finger interaction tests.

## TFA-004 — Terrain prototype
- **Status:** Implemented — browser-automated verification passed; on-device profiling pending.
- **Scope:** Flat 256 × 256 buildable plot and surrounding perimeter.
- **Implementation:** Terrain, perimeter, world, lighting, and shared materials under src/game/.
- **Evidence:** Runtime terrain invariants, buildability, and perimeter clearance are recorded in TEST_REPORTS.md.
- **Remaining:** Physical-device performance profiling.

## TFA-005 — Camera and touch prototype
- **Status:** Implemented — browser-automated verification passed; physical-device validation pending.
- **Scope:** Isometric camera pan, rotation, zoom, and touch interaction.
- **Implementation:** CameraController.ts and InputController.ts.
- **Evidence:** Synthetic pointer-event and numeric gesture checks are recorded in TEST_REPORTS.md.
- **Remaining:** Real-finger validation on physical devices.

## TFA-006 — Continuous ground and map-control fixes
- **Status:** Done in code; physical-device validation pending.
- **Scope:** Continuous meadow across plot and perimeter, corrected map panning, and two-finger twist rotation.
- **Evidence:** Runtime geometry/color audits and headless interaction tests are recorded in TEST_REPORTS.md.

## TFA-007 — Nova Engine scope and visual direction
- **Status:** Decision recorded; implementation not started.
- **Decision:** Nova Engine is a game-specific runtime layer inside THE-FOUNDRY-AGE. No separate engine repository or general-purpose engine is planned.
- **Visual direction:** Stylized isometric industrial city-builder. SimCity BuildIt is a high-level reference for readability and presentation only; all game assets, UI, systems, and identity remain original.
- **Next:** Phase 2 construction foundation, beginning with grid/footprint rules and a placement preview.
