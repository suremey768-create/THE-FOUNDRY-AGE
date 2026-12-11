# Nova Map Editor M3 — Responsive Editor Shell

- Status: initial shell implementation; verification pending.
- Branch: `feature/nova-map-editor-mobile-shell`
- Base: M2 renderer integration branch.

## Working controls
- Enter/exit the integrated editor shell without reloading the game.
- Switch between orthographic isometric and top-down camera views.
- Export the current validated WorldDocument as deterministic JSON.
- Close the editor with a touch-sized close control.
- Existing construction controls are hidden while the editor shell is open.

## Responsive behavior
- Phone portrait: canvas-first, top-right editor entry, bottom contextual control sheet, safe-area-aware spacing, 48–50 px touch targets.
- Phone landscape: compact side sheet that respects short viewport height.
- Tablet/desktop: floating inspector-style panel; game canvas remains full-size.
- The document suppresses page scrolling and viewport gestures remain owned by the game canvas.

## Not yet implemented
Terrain sculpting, surface painting, water/roads/zones, object/building authoring, selection inspector, undo/redo, map import/recovery, and physical-device QA. The shell must not be mistaken for a complete map editor.
