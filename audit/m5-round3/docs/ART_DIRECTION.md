# Art Direction

## Chosen direction

**Stylized isometric industrial city-builder.** Use SimCity BuildIt as a high-level reference for approachable scale, readable silhouettes, colorful presentation, and clear construction feedback. The Foundry Age must retain a distinct industrial visual identity and original assets.

This is not a voxel game and not a photorealistic simulation. Prefer simplified, carefully proportioned 3D forms, controlled material variation, clean silhouettes, and enough surface detail to make factories recognizable at normal mobile zoom.

## Visual principles

- **One coherent world:** the buildable plot, perimeter, roads, and placed structures must share compatible scale, lighting, material response, and ground treatment.
- **Readable at mobile scale:** the purpose and footprint of a building should remain recognizable when zoomed out.
- **Industrial identity:** use furnaces, chimneys, workshops, sheds, tanks, conveyors, cranes, stockpiles, and service structures as visual vocabulary.
- **Color with restraint:** use a natural landscape base with stronger, purposeful colors on buildings, roofs, machinery, and production feedback.
- **Layered detail:** prioritize silhouette and large color groups first; add medium and small details only when they survive the target zoom range.
- **Consistent lighting:** fixed daytime lighting for the first playable slice, with economical soft shadows.
- **No artificial build boundary:** buildability is enforced by placement rules, not by a visible kerb, frame, or color discontinuity.

## Environment and terrain

- Preserve the current continuous meadow treatment across the buildable plot and surrounding ground.
- Keep the interior empty until the player constructs something.
- Perimeter vegetation and rocks remain outside the buildable area.
- Roads and future building foundations must sit naturally on the same world surface; avoid floating, clipping, or abrupt material seams.

## Building asset direction

- Use stylized 3D assets with a consistent world-unit scale and ground contact.
- Establish a small set of reusable proportions and material families before creating a large catalogue.
- The first representative asset should be a compact industrial workshop or basic foundry, with a clear footprint and readable roof/chimney silhouette.
- Prefer GLB/glTF for authored or generated 3D assets when practical; keep geometry and texture sizes appropriate for mobile.
- Use temporary primitive blockouts only for placement and scale validation. Do not treat primitive blockouts as final art.

## Avoid

- Photorealistic PBR detail that is unreadable at mobile zoom
- Minecraft/voxel aesthetics
- Randomly mixed low-poly styles or inconsistent building scales
- Excessive tiny props, particles, smoke, or shadow effects
- High-cost effects that compromise mobile readability or performance
- Copying SimCity BuildIt assets, logos, UI, or exact building designs

## Performance budgets

Do not invent hard polygon or texture budgets before measuring on representative devices. Begin with instancing and shared materials where appropriate, track draw calls, triangles, texture memory, and frame-time percentiles, and record measured limits in docs/PERFORMANCE_GUIDELINES.md.
