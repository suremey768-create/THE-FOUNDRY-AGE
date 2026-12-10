# Repository Working Rules

## Source of truth

- Product intent and scope: `docs/GAME_DESIGN.md`
- World constraints: `docs/WORLD_DESIGN.md`
- Terrain acceptance criteria: `docs/TERRAIN_SPECIFICATION.md`
- Visual constraints: `docs/ART_DIRECTION.md`
- Technical decisions: `docs/TECHNICAL_ARCHITECTURE.md` and `docs/decisions/`
- Current work status: `docs/development/`

If documents conflict, do not silently choose. Identify the conflict and ask for or record an explicit decision.

## Required workflow

1. Inspect the current repository, branch, and relevant files.
2. State the intended change and its risks.
3. Implement the smallest coherent change.
4. Run relevant automated checks.
5. Review the diff for regressions, scope creep, and mobile performance risks.
6. Update documentation and the task log.
7. Report exactly what changed, what was tested, and what remains unverified.

## Engineering rules

- Use Three.js for rendering; do not assume it supplies a complete game framework.
- Prefer TypeScript, explicit module boundaries, and simple data-driven systems.
- Keep rendering, simulation, input, UI, and persistence concerns separated.
- Avoid adding dependencies without a concrete need.
- Do not add speculative economy, multiplayer, monetization, or progression systems before their design is approved.
- Never claim a test, device benchmark, or feature succeeded unless it was actually run and its result inspected.

## Mobile-first requirements

- Touch input is a first-class interaction path.
- Avoid unnecessary draw calls, geometry, material variants, and texture memory.
- Profile on representative physical devices; desktop performance is not a substitute.
- Treat 60 FPS as a target to measure, not a promise.

## Definition of done

A task is done only when its acceptance criteria are met, relevant checks pass, known limitations are recorded, and the repository documentation reflects the actual state.
