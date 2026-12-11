# MedievalCity — review round 10

## Round 9 findings addressed

1. The delayed camera turn clears the house row and leaves frame 270 unobstructed.
2. The final camera position now reveals the cathedral's nave side and repeated external buttresses.
3. The near tower spire is still too close to the top edge in the final frame.

## Round 10 changes

- Move the final camera position slightly farther back while keeping its lateral offset.
- Widen the field of view to 60° and raise the final look target, giving the near tower more headroom.
- Preserve the plaza entry timing and oblique direction that worked in round 9.

## Motion check

The camera continues facing the cathedral and advancing forward; it holds the street centreline until the old-town houses are behind it, then moves diagonally into the square. Banner and awning motion remains deterministic and frame-driven.

## Technical checks

Pending: TypeScript validation, six still renders, contact sheet inspection, and final-frame crop review.


## Round 10 visual review

The CI type-check, six selected stills, and contact sheet all completed successfully. The actual opening, middle, plaza-entry and final PNGs were inspected.

- Frame 0 establishes the narrow old-town street and the cathedral as a distant destination.
- Frames 90 and 180 continue the forward street approach with the landmark held in view.
- Frame 270 reveals the wider plaza without the large close-up house obstruction seen in round 8.
- Frame 360 holds the full twin-tower silhouette as the camera approaches the square.
- Frame 449 shows both tower spires fully inside frame and exposes the cathedral's side nave and repeated buttresses from an oblique angle.

The three largest remaining aesthetic problems are:
1. The cathedral façade and surrounding houses still use large, mostly untextured surfaces. The composition now reads correctly, but the architecture remains a stylized low-poly blockout rather than richly finished medieval stonework.
2. The lighting and sky remain simple and even; the scene lacks convincing cast shadows, material response, and atmospheric depth.
3. The market and square are sparsely populated. The stalls and fountain establish scale, but the plaza still lacks the activity and secondary detail of a lived-in town.

## Technical result

- npm ci: passed.
- npm run check: passed.
- Six requested still frames: rendered successfully.
- Contact sheet: rendered successfully.
- No final MP4 was requested in this review round.

## Motion check

Across the sampled frames the camera advances from the old street toward the cathedral, holds the centreline until it clears the final houses, then shifts diagonally into the square. The landmark remains the forward-facing subject. Banner and awning motion is deterministic and frame-driven.
