# MedievalCity — review round 12

## Round 11 findings

1. The fountain at x=-4.5 read too far left in the final oblique camera view; the circular paving ring followed it, so the civic focus was not balanced in frame.
2. The cathedral met the plaza with no convincing foundation, plinth or approach steps, making the building appear to float.
3. The horizon was a flat background colour and there was no surrounding town fabric beyond the cathedral.
4. The merchant-house jetty was implemented as a broad mid-height box overlapping the main façade, creating awkward silhouettes.

## Round 12 changes

- Shift the fountain and its circular paving motif to x=+4.5 to balance their screen position from the established final camera angle while retaining a clear portal approach.
- Remove the oversized overlapping jetty blocks; preserve house variety through proportions, materials, rooflines, window rhythms, shop canopies and merchant balconies.
- Add a broad cathedral foundation and plinth, plus a stepped approach aligned with the main portal.
- Add a small cluster of town buildings around the cathedral and a distant roofline to establish the surrounding urban fabric.
- Replace the flat background with a vertex-coloured sky dome transitioning from warm horizon to cool upper sky.
- Strengthen the warm key and cool fill lighting without changing the camera path.

## Technical and visual review

Pending: TypeScript validation, six still renders, contact sheet inspection, and confirmation that the fountain balances in the final camera view, the cathedral reads as grounded, and the new quarter/sky establish depth without obscuring the landmark.


## Round 12 visual review

The CI type-check, six selected stills, and contact sheet all completed successfully. Frames 0, 90, 180, 270, 360 and 449 were inspected.

### Improvements
- The sky dome introduces a warm-to-cool horizon gradient instead of a single flat background colour. It is still restrained and reads as a simple stylized sky, but it is a visible improvement.
- The cathedral now has a broad foundation/plinth and a stepped entrance zone. It no longer meets the paving as a completely unsupported wall.
- The square reads more clearly by frame 270, and the fountain/paving ring form a legible civic feature.

### Remaining problems, ranked by impact
1. **The final composition is still unbalanced.** At frame 449 the fountain is pushed to the lower-left and clipped by the frame, while a large foreground building on the right occupies a substantial part of the image. At frame 360 the fountain is central and readable, so the late camera move is what breaks the final composition. Do not keep moving the fountain in world space to compensate; revise the final camera path/framing or intentionally end earlier.
2. **The cathedral quarter does not yet feel like a town.** The added buildings are a few isolated, boxy masses. The far roofline reads more like a row of angular hills than a coherent medieval skyline. More surrounding street blocks and varied roof silhouettes are needed, placed with a clear urban layout rather than as four standalone props.
3. **The cathedral still reads as a stylized façade on a large platform.** The base and steps help, but their horizontal slab proportions are too broad and the building-to-ground transition remains visually mechanical. The roof/crossing also still has an exposed awkward dark triangular mass and the twin-tower front dominates without enough articulated intermediate volumes.
4. **House variety is not fully convincing in motion.** Several visible houses still share broad blank walls, oversized roof overhangs and repeated pointed windows. Some timber framing appears oversized and cross-shaped. The merchant framing/balconies should be more restrained and integrated into each façade.
5. **The sky is still quite plain.** The gradient is visible but very subtle; no cloud shapes, atmospheric haze or distant colour separation establish depth. Avoid adding noisy cloud sprites; use a purposeful background silhouette and stronger distance layering.

### Motion/composition check
The camera advances down the street and reveals the square. The landmark stays in front of the camera. However, the last lateral move sends the fountain out of frame and brings the right foreground building into the composition; this is a framing failure at the final sampled point even though the earlier plaza-entry frame is stronger.

### Technical result
- npm ci: passed.
- npm run check / TypeScript validation: passed.
- Six requested still frames: rendered successfully.
- Contact sheet: rendered successfully.
- No final MP4 was requested in this review round.
