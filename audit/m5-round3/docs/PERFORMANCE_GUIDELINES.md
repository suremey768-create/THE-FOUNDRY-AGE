# Performance Guidelines

## Target

The initial performance objective is 60 FPS on an agreed representative mobile device tier. This is a target for measurement, not a guarantee across all phones.

## Measurement

Record at minimum:

- Device model, OS, browser, and display resolution
- Scene content and test duration
- Frame-time p50, p95, and p99
- Average and peak memory where measurable
- Thermal state and any sustained performance degradation
- Battery impact during longer sessions where practical

## Optimization priorities

1. Profile before optimizing.
2. Keep draw calls and material changes controlled.
3. Reuse geometry and materials where appropriate.
4. Keep textures and shadow maps within measured budgets.
5. Avoid unnecessary per-frame allocations.
6. Test touch responsiveness and camera smoothness under load.

## Open items

A representative low-, mid-, and high-tier device matrix and concrete geometry/texture budgets must be agreed after the first prototype.
