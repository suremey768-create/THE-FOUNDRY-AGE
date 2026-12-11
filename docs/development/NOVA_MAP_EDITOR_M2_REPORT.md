# Nova Map Editor M2 — Shared Renderer Integration

- Status: implemented and CI-verified on `feature/nova-world-renderer-mobile-shell` (not merged).
- Scope: make the existing Three.js terrain renderer consume the canonical WorldDocument.
- Default remains the approved 256 × 256 m flat plain at Y=0.

## Changes
- Game startup now creates the default flat-plain WorldDocument and passes it to World.
- World validates and retains the canonical document.
- Terrain geometry dimensions and vertex elevations are derived from the document's dimensions and 1 m int16-decimetre heightfield.
- Existing procedural grass/soil vertex-colour treatment remains deterministic.
- Runtime footprint, elevation, and buildable-cell audits now read document-derived geometry/dimensions.
- Added renderer integration tests for flat dimensions, buildability, and quantized elevation.

## Verification
- GitHub Actions push run `48764393639`: world tests, TypeScript typecheck, and production build passed.
- GitHub Actions pull-request run `48764406378`: world tests, TypeScript typecheck, and production build passed.
- Browser visual QA and physical-device touch/performance QA remain outstanding.

## Mobile editor UI requirement
The next increment must ship a genuinely responsive integrated editor shell, not merely shrink desktop panels:
- phone: compact top status strip, canvas-first layout, bottom tool dock with large touch targets, contextual bottom sheet, safe-area padding, no page scroll;
- tablet: collapsible side inspector and tool rail;
- desktop: persistent tool rail and inspector;
- all essential actions touch-accessible; camera navigation must not accidentally commit edits;
- portrait and landscape layouts must both be tested.

## Not included
- No editor toolbar or terrain sculpting UI in M2.
- No top-down camera mode, history, save/export UI, or composition tools yet.
- No claim of physical-device or visual regression QA until performed.
