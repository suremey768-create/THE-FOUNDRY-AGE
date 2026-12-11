# Project Handoff

## Current state
- Project: The Foundry Age
- Stage: Pre-production / documentation baseline
- Rendering technology: Three.js selected
- Proposed app stack: TypeScript + Vite
- World baseline: flat 256 × 256 metre fully buildable plot
- Visual direction: realistic low poly
- Runtime code/assets/tests: none yet

## Blocking decisions
1. Representative mobile device tier and browser baseline
2. World origin, axes, and coordinate conventions
3. Camera projection, rotation limits, and touch gesture behavior
4. Terrain mesh/material approach and measurable performance budget

## Recommended next task
After confirming the target device tier, scaffold a minimal TypeScript + Vite + Three.js application. Implement only the terrain and camera prototype. Do not begin economy or building systems until the terrain/camera slice is tested.

## Verification status
The repository contains documentation only. No application build or physical-device test has been performed.
