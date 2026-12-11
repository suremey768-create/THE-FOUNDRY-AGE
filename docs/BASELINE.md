# Approved Development Baseline

**Status:** User-approved baseline for subsequent development  
**Approved:** 2026-12-11  
**Repository:** `suremey768-create/THE-FOUNDRY-AGE`

## Canonical baseline

- **Branch:** `restore/pre-terrain-with-camera-controls`
- **Commit:** `ac2a5a3cc72eafee06d3bf760f7ef13f9dbbb7a0`
- **Preview deployment:** https://the-foundry-qwz6ovz6f-iranstargrp-2550.vercel.app
- **Vercel deployment ID:** `dpl_4VHZEYCsXDWTVkzMY4B1kjWjzGGJ`
- **Deployment state at approval:** `READY`

## Baseline scope

This baseline starts from the earlier world/terrain implementation at commit
`2782a33248da9ed9e200b1bffef35e6f134f1c2b` and carries forward the camera and
input-control improvements.

Preserved:
- Original terrain and perimeter appearance from the selected earlier version.
- Camera pan with damping.
- Desktop controls: left-drag pan, right-drag rotate, mouse-wheel zoom.
- Touch controls: one-finger pan, two-finger pinch zoom, and two-finger twist rotation.
- Camera pan damping configuration.

Not included:
- Later terrain/perimeter appearance experiments and grass-colour changes from
  `fix/map-pan-and-ground-continuity`.

## Change-control rules

1. Continue future development from this branch and baseline commit (or its
   descendants), not from `main` or Production.
2. Keep this baseline available as the known approved reference.
3. Do not change the Production deployment or move the Production alias without
   the user's explicit approval.
4. Do not rewrite or reset this baseline; implement future work as new commits.
5. A Vercel `READY` state confirms deployment completion, not exhaustive
   real-device validation of every pointer/touch gesture.
