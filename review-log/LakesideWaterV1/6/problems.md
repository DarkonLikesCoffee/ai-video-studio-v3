# LakesideWaterV1 — review round 6

## Three worst aesthetic problems

1. **Upland ground reads as one flat tan material.** The bank-to-upland palette weights were incorrectly dominated by soil/silt even far from the shore; the terrain relief is present but its colour variation is too weak to communicate it.
2. **Tree silhouettes are too primitive and repeated.** Single cone crowns read as placeholder markers rather than layered conifers.
3. **Shore reeds look like isolated spikes.** They need to be clustered into small multi-stem clumps and batched for a more natural shoreline edge.

## Technical issues

- Basin terrain, water surface and shoreline data now share one signed union-distance field.
- Water-aware scatter excludes trees from the water body and bank buffer; reed scatter samples the near-shore exterior band.
- Review still is a deliberate static composition; motion direction is not applicable.
- CI on the pre-fix render commit found a basin-adapter regression test where the interior bed was not reached beyond the transition band. Fixed by returning configured bed elevation for interior points past the transition width.
