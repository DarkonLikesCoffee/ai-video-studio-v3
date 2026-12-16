# LakesideWaterV1 — round 20 review

## Three highest-impact aesthetic problems

1. **The swamp still needs a more convincing depth hierarchy.** The added underwater seagrass and animated surface rings help, but foreground emergent plants and submerged plants should read as distinct layers rather than a single vegetation carpet.
2. **The distant environment may still feel too uniform.** The enlarged ground footprint and shorter fog range should hide the hard plane edge, but the next art pass should add a more deliberate distant tree-line silhouette and a few raised, dry hummocks.
3. **Water response remains intentionally simple.** Frame-driven rings create subtle motion, but there are no reflections, refraction, current direction or underwater light absorption.

## Technical issues

- Pending round-20 CI and review-render validation.
- Underwater seagrass is placed only inside configured water bodies and only where sampled depth is sufficient.
- Ripple animation is deterministic and driven by Remotion frame time; no browser animation loop is used.
- Existing catalogue assets are reused; no external assets were imported.

## Motion check

- No moving subject or travel direction; only the water-surface ripple treatment animates.
- Inspect consecutive rendered frames to verify the rings expand and fade smoothly without flicker.

## Round 20 changes

- Expanded the swamp ground footprint to push the procedural boundary beyond the camera's useful view and tightened atmospheric fog to hide the distant edge.
- Increased deciduous tree density, reed beds and understory coverage without changing the existing asset sources.
- Added deterministic submerged seagrass clusters based on water-body membership and sampled depth.
- Added subtle, deterministic, frame-driven ripple rings on the swamp pools.
