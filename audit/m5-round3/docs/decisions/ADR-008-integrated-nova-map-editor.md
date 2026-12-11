# ADR-008: Integrated Nova Map Editor and Shared World Documents

- **Status:** Accepted
- **Date:** 2026-12-11
- **Scope:** The Foundry Age / Nova Engine

## Context

The project needs a map-authoring workflow for terrain, roads, zones, water, objects, and buildings. The current runtime creates its flat world directly from Three.js objects and does not yet have a canonical serializable map document. Adding editor controls directly on top of the current meshes would couple editing to rendering and make save/load, undo/redo, migration, and runtime reuse fragile.

The current approved gameplay map is a flat 256 × 256 m plain. The new editor requirement includes advanced terrain authoring, which must not implicitly overturn that map decision.

## Decision

1. Nova Map Editor is integrated into The Foundry Age and shares the same application, world renderer, asset registry, coordinate convention, and runtime.
2. The editor and game consume one canonical, versioned, renderer-independent World Document.
3. Three.js objects are derived render state and are never the authoritative map data or serialized format.
4. The editor supports advanced terrain, surface paint, water, roads, zones, environment objects, and buildings, plus selection, transforms, undo/redo, validation, save/load, and JSON import/export.
5. Both orthographic isometric and top-down camera modes are supported.
6. The default map template remains the approved 256 × 256 m flat plain. Advanced terrain is an authoring capability for other map documents; it does not change the approved map unless the user explicitly edits and saves a different document.
7. Delivery is incremental, with a full v1 feature target. No speculative multiplayer, cloud collaboration, plugin framework, or general-purpose modelling tools are introduced.

## Consequences

### Positive
- The game and editor cannot silently diverge into different world formats.
- Maps can be saved, loaded, validated, versioned, migrated, and tested without a WebGL context.
- Terrain and composition tools can be added independently.
- The existing flat map remains a compatibility and regression fixture.

### Costs and risks
- A world data model and serializer must be implemented before the editor UI can become functional.
- Terrain heightfield editing requires careful dirty-region rendering and history memory management.
- Camera mode switching, tool gestures, and touch navigation need explicit interaction design and device testing.
- The full v1 scope is substantial; it must be split into verified milestones.

## Rejected alternatives

- **Editor as a separate app/scene:** rejected because it risks maintaining a second world implementation and duplicated assets/rendering.
- **Direct mesh editing as source of truth:** rejected because Three.js runtime objects are difficult to validate, serialize, migrate, and test.
- **Only flat terrain tools:** rejected because the user selected advanced terrain authoring.
- **Implement all tools in one pass:** rejected because failures would be difficult to isolate and regression risk would be high.

## Baseline protection

Implementation starts from the reviewed Nova Engine feature branch in a new editor-specific branch. The approved terrain/camera baseline and the existing construction work are preserved. No merge to main or to the earlier construction PR occurs without explicit approval.
