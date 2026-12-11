# Technical Architecture

## Selected rendering technology

**Three.js** is selected for 3D rendering.

Three.js is a rendering library, not a complete game engine. The project owns the small set of runtime systems required by The Foundry Age.

## Nova Engine scope

Nova Engine is the internal name for the game-specific runtime and tooling layer inside this repository. It is not a separate repository, separately published package, or general-purpose engine.

Build only reusable boundaries that have a concrete use in The Foundry Age. Do not build speculative networking, scripting languages, physics frameworks, or generic plugin systems ahead of demonstrated gameplay needs.

## Application foundation

- Language: TypeScript
- Build tool and development server: Vite
- 3D rendering: Three.js
- Package management: npm
- Target: mobile-first browser runtime, with Android packaging evaluated after the web prototype is stable

## Runtime module boundaries

- **Engine Core:** startup/shutdown lifecycle, frame scheduling, shared runtime services, and resource disposal.
- **Renderer/Scene:** Three.js renderer, scene composition, lighting, quality settings, and render-on-demand/continuous rendering policy.
- **World Model:** renderer-independent, versioned World Document; coordinate rules; validation; defaults.
- **World/Terrain:** heightfield, surface layers, terrain sampling, continuous ground surface, and perimeter decoration.
- **World Serialization:** deterministic JSON serializer, loader, schema validation, and ordered migrations.
- **Camera/Input:** orthographic isometric and top-down cameras, transitions, pan, rotation, zoom, and touch gesture interpretation.
- **Build System:** grid coordinates, building footprints, snapping, placement preview, collision/occupancy validation.
- **Editor:** integrated authoring mode, tools, selection, inspector, commands, history, dirty state, and save/load UI.
- **Assets:** GLB/glTF loading, stable asset IDs, shared materials, asset lifecycle, and low-cost fallback assets.
- **Game Domain:** buildings, resources, recipes, production, storage, and progression. Keep domain rules independent of Three.js where practical.
- **UI:** touch-first construction controls, contextual building panels, editor tool panels, inventory, and feedback.

## Repository structure direction

```
src/
  world/
    model/
    terrain/
    serialization/
    assets/
  editor/
    tools/
  engine/
    core/
    rendering/
    camera/
    input/
  game/
    domain/
    buildings/
    economy/
    ui/
  main.ts
```

This is a target boundary, not a requirement to create empty folders immediately. Existing terrain, camera, and construction modules should be migrated only when there is a concrete benefit and regression coverage.

## World document and rendering contract

The canonical map is a plain TypeScript data model, independent of Three.js. The game and Nova Map Editor both consume this same document. Three.js meshes, materials, scene nodes, GPU buffers, and DOM elements are derived runtime state and must never be serialized.

The editor changes the world document through validated commands. The world renderer observes committed changes and updates affected scene regions. The game runtime loads a validated document and uses the same renderer and coordinate convention.

The default document represents the approved flat 256 × 256 m plain. Advanced terrain editing is available for other maps and must not silently change that default.

M5 uses schema V2 with explicit polygon permission fields and a detached V1 migration. `WorldBuildability` evaluates complete cells against permitted unions and restricted contact independently of Three.js. `NewMapDraft` owns unallocated authoring data; `NewMapController` owns 2D drawing/UI. Runtime replacement prepares world, grid, camera, lighting and fog participants before commit/rollback; only successful activation resets tool/construction state. Browser persistence commits through the active manifest, then writes a recovery commit record. Terrain remains one unchunked mesh; geometry budgets and memory peaks are documented limitations, not device-performance guarantees.

The commit point follows every participant's activation. Game applies its owned dirty/history/construction/interaction state before disposing superseded resources. Detached construction cleanup and independent history/construction/UI/render notifications follow; their errors remain in `worldReplacementDiagnostics` without reversing activation. A failed status callback may prevent on-screen publication. `OwnedResources` wraps public disposal-listener registration before renderer use and attempts instanced attributes independently; listeners predating ownership are outside that isolation. The renderer regression verifies geometry release in Three r187, not arbitrary shutdown/GPU-failure recovery.

Compact deterministic JSON has a 48 MiB hard payload cap and 1 MiB non-terrain budget, including extended ISO timestamp headroom and worst-case terrain growth. V1 preflight measures its prospective V2 representation and rejects overflow without changing input. Storage recovery uses manifest/commit evidence ordered by known sequence. Bare unconfirmed, corrupt and legacy snapshots remain retained; only older valid commit-record snapshots with two newer confirmed saves can be pruned after confirmation. Cross-tab coordination and a UI for explicit unconfirmed-snapshot recovery remain unimplemented. See `WORLD_DOCUMENT_FORMAT.md` and the Round 3 report for tested boundaries.

See:
- `docs/NOVA_MAP_EDITOR_SPECIFICATION.md`
- `docs/WORLD_DOCUMENT_FORMAT.md`
- `docs/decisions/ADR-008-integrated-nova-map-editor.md`

## Architecture approach

Start with a modular monolith. Keep domain rules deterministic and testable without rendering wherever practical. Avoid distributed services and premature abstraction. Deliver the editor in verified milestones: document/serializer, shared renderer, integrated shell/cameras, terrain/paint, composition tools, then hardening.

## Risks and constraints

- Browser and device support for WebGL/WebGPU varies; establish a WebGL baseline and evaluate alternatives only with measured benefit.
- Three.js does not supply complete game-engine systems.
- Heightfield edits must update only dirty regions; rebuilding the entire terrain on each brush sample is unacceptable.
- Undo/redo for brush operations needs bounded memory and compressed sample deltas.
- Stylized isometric scenes can become expensive through many unique meshes, materials, shadows, and transparent effects; use shared materials and instancing where appropriate.
- Mobile GPU, memory, thermal, and battery limits require physical-device profiling.
- 60 FPS is a target to measure, not a guarantee.
