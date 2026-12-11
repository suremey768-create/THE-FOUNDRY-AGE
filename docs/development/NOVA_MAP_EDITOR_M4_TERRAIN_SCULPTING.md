# Nova Map Editor M4 — Terrain Sculpting and Persistence

- Status: implementation on feature branch; automated verification pending.
- Adds radial raise/lower/flatten brushes, adjustable radius/strength, bounded undo/redo, direct WorldDocument heightfield edits, browser-local save, JSON export and validated JSON import.
- Mesh vertices update during a stroke; normals and bounds are recomputed once at stroke end to reduce mobile cost.
- A second pointer cancels the active stroke; camera pinch remains a separate gesture.
- Browser save is local to this device/browser and does not sync across devices. Save is explicit; export JSON for portable backup.
- Imports are validated and limited to the active 256 × 256 m dimensions.
- Roads, water, material paint, zones, full object authoring and physical-device QA are not included.
