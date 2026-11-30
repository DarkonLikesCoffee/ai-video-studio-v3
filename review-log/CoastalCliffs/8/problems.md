# CoastalCliffs — round 8 review

## Three worst aesthetic problems
1. The wider, higher camera improves the panoramic composition and puts more open water in frame, but the coastline is still dominated by a continuous smooth cliff shelf.
2. One offshore rock stack is now visible, but it appears as an isolated foreground boulder rather than a chain of distant sea stacks. The other stacks remain outside the selected view.
3. The ocean reads darker and more varied, with visible wave shading and glints, but it still has a stylized procedural look rather than realistic ocean detail.

## Composition and motion
- Frame 0: the camera opens on a broad view, but the land surface ends at the far right edge, exposing the plane boundary. The lighthouse is clipped at the left edge.
- Frame 180: sea occupies more of the foreground, the lighthouse is readable, and one rock stack is visible in the near water.
- Frame 449: the lighthouse is prominent and grounded; the camera continues along the coastline.
- The water is continuous and visible; wave and glint detail is stronger than round 7.

## Technical checks
- TypeScript check passed.
- Five sampled stills and the one-second contact sheet rendered successfully.
- No WebGL or workflow failure reported.

## Round 9 changes
- Extend the terrain, ocean and shoreline geometry beyond the widened camera frustum so no mesh edge is visible.
- Move the rock stacks farther along the coast path, reduce scale and spread them so they read as distant offshore formations rather than a foreground boulder.
- Shift the lighthouse slightly inland to keep it from clipping in the opening view.
