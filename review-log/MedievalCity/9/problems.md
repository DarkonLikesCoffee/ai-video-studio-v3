# MedievalCity — review round 9

## Round 8 findings addressed

1. The lateral camera move began before the camera had cleared the last house, causing a large façade to obstruct frame 270.
2. The cathedral was still viewed too close to head-on; the long nave side was not sufficiently visible.
3. The square props were too far from the revised camera composition.

## Round 9 changes

- Keep the camera on the street centreline until it clears the last row of buildings. Only then make the diagonal move into the right side of the plaza.
- Move the final camera position deeper into the square and farther to the right, increasing the view angle on the nave and transept.
- Raise the final look target so the full tower silhouette remains inside the frame.
- Reposition the fountain and stalls for the new path, keeping the central sightline clear.

## Motion check

The camera continues facing the cathedral and moving forward; the lateral move is delayed until the old-town façades are behind it. The final diagonal should expose the cathedral's side without crossing through the buildings. Banner and awning motion remains deterministic and frame-driven.

## Technical checks

Pending: TypeScript validation, six still renders, contact sheet inspection, and final-frame crop review.


## Round 9 visual review

The type-check and all requested renders passed. The delayed turn fixed the frame-270 obstruction, and frame 449 now reveals the nave's long side and the sequence of external buttresses. The plaza remains visibly open.

One remaining composition flaw is that the nearer tower spire touches and slightly exceeds the top edge in the final frame. The final landmark is still too close to the camera for that oblique angle. Round 10 will move the endpoint slightly back, widen the field of view, and lift the look target while preserving the diagonal approach.
