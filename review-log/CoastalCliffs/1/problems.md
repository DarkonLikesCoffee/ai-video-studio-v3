# CoastalCliffs — round 1 review

## Three worst aesthetic problems
1. The cliff face reads as one smooth, oversized wall. It lacks readable sediment layers, fractured ledges and surface variation.
2. A bright seam runs along the land/cliff boundary. The cliff-top rocks are too large and form an almost continuous row.
3. Vegetation is too primitive: tall cone trees and single vertical grass spikes. The ocean also reads too flat, with little visible wave movement.

## Composition and motion
- Opening: sea is on the left and the coastline recedes into the distance. The lighthouse is visible but very small.
- Middle: lighthouse becomes a clear landmark, but the cliff face dominates the lower part of the image.
- Ending: the camera has passed the lighthouse and the framing turns around the coastline; the sea shifts to the opposite side of the frame. The camera target was interpolated independently of the coast path, causing the move to feel like it swings around rather than follows the coast.
- Birds move across the sky, but remain small enough to function as atmosphere.

## Technical checks
- TypeScript check passed.
- The five selected stills rendered successfully and the contact sheet completed.
- No rendering failure was reported by the review workflow.

## Round 2 changes
- Add finer cliff geometry and a procedural limestone texture, with UVs and sRGB color space.
- Extend the grassy land slightly over the cliff top to remove the visible seam.
- Reduce and spread the boulders so they no longer form a wall along the edge.
- Replace needle-like grass and cone trees with lower scrub clumps and broader canopies.
- Increase ocean surface variation and move specular glints deterministically.
- Make the camera follow the changing coastline, keep facing down-coast, and move the lighthouse farther along the route so it is revealed instead of passed.
