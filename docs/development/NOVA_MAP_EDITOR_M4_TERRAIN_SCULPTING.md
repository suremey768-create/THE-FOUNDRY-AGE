# Nova Map Editor M4 — Terrain Sculpting and Persistence

- Status: implementation on feature branch; automated verification pending.
- Branch: `feature/nova-terrain-sculpting-history`, based on M3 mobile shell.
- Raise, lower and flatten radial brush tools with adjustable radius and strength.
- Pointer-based mouse/touch editing; a second pointer cancels the brush stroke so two-finger camera gestures remain available.
- Bounded 80-stroke undo/redo; only changed samples are retained.
- Edits update the canonical WorldDocument int16-decimetre heightfield and the Three.js terrain mesh.
- Mesh normals and safe raycast bounds are refreshed at stroke end.
- Explicit save to browser localStorage, deterministic JSON export, validated JSON import.
- Browser save is local to the current browser/device; it does not sync across devices.
- Imports are size-limited, schema-validated and restricted to matching 256 × 256 m dimensions.
- Material paint, roads, water, zones, full object authoring and physical-device QA are not included.
