# MedievalCity — review round 16

## Round 16 changes

### World grounding
- Replaced the short foreground ground slab with one continuous terrain substrate extending from the near street through the rear quarter.
- Added a continuous paved precinct beneath the plaza and rear neighbourhood, plus an approach-road surface bedded into the substrate.
- Reworked the scattered cobbles so their bases meet the paving surface rather than hovering above it; extended the field through the full visible quarter.
- Added slightly oversized stone footings beneath the foreground houses, side-quarter buildings and rear buildings.
- Lowered the cathedral's bottom plinth to meet the terrain.

### Sky and sun
- Removed the three rectangular cloud cards.
- Moved procedural cloud generation into the sky-dome fragment shader using direction-projected noise and frame-driven drift. The cloud field has no card edges or finite plane boundaries.
- Simplified the sun to one disc behind the radial glow, removing the double-circle outline.

### Camera
- Pulled the closing camera position back and widened the field of view to give the fountain and cathedral spires more breathing room in the final frame.

## Verification and visual review

- `npm ci`: passed.
- TypeScript project check: passed.
- Six requested still frames: rendered successfully.
- Contact sheet: rendered successfully.
- The sky-dome procedural cloud shader compiled in the CI WebGL renderer.
- Workflow run: [48782825404](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48782825404) — success.
- No final MP4 was requested in this review round.

### Improvements confirmed in the rendered frames

1. **Ground continuity:** the substrate now extends below the foreground street, plaza, cathedral and rear quarter. The former empty gaps beneath the distant buildings are gone.
2. **Foundations:** the foreground houses, side-quarter buildings and rear buildings now meet the terrain with visible stone footings. The cathedral plinth also meets the ground.
3. **Paving contact:** the stones no longer sit several centimetres above the old ground surface. Their bases are embedded against the paved bed.
4. **Cloud silhouette:** removing the three rectangular cards eliminated their hard side boundaries. The replacement cloud field runs continuously across the sky dome and retains deterministic frame-driven drift.
5. **Closing composition:** at frame 449 the fountain is fully inside the frame and both cathedral spires have clear space above them. Frames 360 and 449 are more balanced than the previous round.

### Remaining issues confirmed by inspection

1. The individual paving pieces still read as scattered rectangular slabs rather than a coherent, tightly laid cobblestone surface. Their ground contact is better, but the pattern itself needs redesign.
2. The cathedral roof still has a conspicuous dark horizontal seam/triangle at the front gable intersection.
3. Plaza shadows remain very hard and create a large dark wedge across the ground.
4. The architecture is still quite primitive: broad flat wall surfaces, repetitive quarter buildings and limited stone/material variation.
5. The sun disc is cleaner without the double-ring treatment, but still reads as a flat pale disc rather than a convincing solar source.
6. The cloud field no longer has card edges, but the shapes remain stylized and somewhat hazy; they are not volumetric clouds.

### Next pass priority

Replace the loose-looking paving pieces with a coherent cobbled surface, fix the cathedral roof intersection, then soften the shadow treatment without flattening the sunset lighting.
