# Lakeside water review — restored composition baseline (commit 715e75a)

## Provenance

- Composition files restored exactly from commit `715e75a3edc41223aaf986196049bece66f720e6`.
- Shared infrastructure remains at the PR head immediately before this restore.
- Generated review renders are not committed wholesale from `out/review/`. The selected still used for review and its inspection notes are kept under `review-log/` so the reviewed visual result remains traceable.

## Previous round-8 observations

# LakesideWaterV1 — review round 8

## Three worst aesthetic problems

1. **Tree silhouettes remain visibly procedural and repetitive.** Layered conifer crowns read better than single cones, but they are still primitive forms. Catalogue-backed tree models would improve the biome significantly.
2. **The lake surface is still visually uniform.** The basin and curved shoreline now read correctly, but there is no specular reflection, subtle surface variation or shallow-water colour transition.
3. **The wider terrain still lacks ground-detail density.** The green upland palette is corrected and the reeds form multi-stem clumps, but foreground rocks, grasses and more varied vegetation would make the lake feel embedded in a complete biome.

## What improved in this round

- Upland ground now reads green rather than uniformly tan; soil/silt tones are confined to the shoreline transition.
- Tree trunks and two crown layers are instanced; reed stems are batched into instanced clumps.
- Tree scatter excludes the water body and near-bank buffer. Reed scatter is restricted to the near-shore exterior band.
- The round-8 1920×1080 still rendered successfully and was inspected.

## Technical checks

- Environment validation, environment-validation tests, forest tests (including water and scatter regressions), TypeScript, recipe tests, caption tests, asset tests and the ThreeSmoke render all passed on the same head commit.
- Dedicated Lakeside review validation, TypeScript and frame rendering passed.
- This is a static still, so subject travel direction/motion review is not applicable.
