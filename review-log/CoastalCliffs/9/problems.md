# CoastalCliffs — round 9 review

## Three worst aesthetic problems
1. The extended ground mesh still ends at the far-right edge of the opening frame, revealing a sharp terrain boundary. The 220-unit width was not enough for the wider camera frustum.
2. The cliff remains a broad uninterrupted shelf and dominates the lower part of the image. The camera still looks too far inland across the cliff rather than tracking parallel to the coastline.
3. Sea stacks appear, but one is still quite close to the camera. The distant rocks are not yet a strong part of the composition.

## Composition and motion
- Frame 0: lighthouse remains clipped at the left edge, and the land boundary is visible at far right.
- Frame 180: one sea stack is visible offshore; lighthouse is readable; camera maintains its forward coast direction.
- Frame 449: lighthouse is grounded and prominent, and coast continues in the same direction.
- Ocean is deeper and the geometry updates with frame-derived waves; the sea still looks stylized but is more legible than round 6.

## Technical checks
- TypeScript check passed.
- Five sampled stills and the one-second contact sheet rendered successfully.
- No workflow failure reported.

## Round 10 changes
- Extend the terrain far beyond the visible frustum.
- Shift camera path farther offshore and aim closer to the seaward side of the coastline, so it travels parallel to the shore instead of looking inland across a continuous cliff wall.
- Make the cliff base more irregular and keep sea stacks aligned with the seaward camera corridor.
