# Nova Map Editor M4 — Terrain Sculpting and Persistence

- Status: implemented and CI-verified on `feature/nova-terrain-sculpting-history` (not merged).
- Branch: `feature/nova-terrain-sculpting-history`, based on M3 mobile shell.
- Raise, lower and flatten radial brush tools with adjustable radius and strength.
- Pointer-based mouse/touch editing; a second pointer cancels the brush stroke so two-finger camera gestures remain available.
- Bounded undo/redo (80 strokes and 250,000 changed samples maximum); only changed samples are retained.
- Edits update the canonical WorldDocument int16-decimetre heightfield and the Three.js terrain mesh.
- Mesh normals and safe raycast bounds are refreshed at stroke end.
- Explicit save to browser localStorage, deterministic JSON export, validated JSON import.
- Browser save is local to the current browser/device; it does not sync across devices.
- Imports are size-limited, schema-validated and restricted to matching 256 × 256 m dimensions.
- Material paint, roads, water, zones, full object authoring and physical-device QA are not included.
\n\n## Verification\n- GitHub Actions run `48805723665`: all 11 world tests, TypeScript typecheck, and Vite production build passed.\n- Browser visual QA and physical-device touch/performance QA remain outstanding.\n