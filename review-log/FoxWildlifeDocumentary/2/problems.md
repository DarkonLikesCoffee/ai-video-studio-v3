# Round 2 — visual review

## Three highest-impact aesthetic problems

1. **Foreground tree occlusion still breaks the story.** At frame 210 a large trunk/crown fills most of the picture and hides the fox; at frame 1079 a tree again covers most of the animal during the final retreat. The subject is technically on its path, but the camera corridor intersects the current tree placement. Round 3 moves trees beyond the portrait tracking corridor and frames the clearing from its edges.
2. **The fox still reads as a toy-like assembly of primitives.** The torso is visibly divided into separate round segments; the head looks too bulbous, eyes/ears feel detached, and the tail is assembled from separate ellipsoids. Round 3 replaces the torso with one ring-lofted BufferGeometry, uses a tapered lathed tail with a cream tip, and re-anchors the muzzle, eyes, ears and paws to the head/body silhouette.
3. **The clearing floor remains too empty and uniform.** The stream and empty green ground make the environment feel unfinished; ferns are sparse and too many are close to the camera. Round 3 adds a narrow winding dirt track, instanced grass, reduces fern scale and moves understory plants to creek banks. Pine crowns become one continuous custom low-poly silhouette instead of stacked tiers.

## Motion direction check

- Fox travel: increasing world X and decreasing world Z from the opening to the creek, then continues on the same heading toward the ending.
- Fox facing: body forward axis is local negative Z; yaw is slightly negative so its forward vector includes the positive-X component of its path. This aligns facing with travel rather than fighting it.
- Camera: samples showed the tracking camera was too close to the tree line; round 3 shifts trees laterally outside the viewing corridor and retargets the camera to the revised fox path.

## Technical issues

- Round 2 passed narration generation, soundscape generation, dependency installation, TypeScript validation, selected still rendering, contact-sheet creation and artifact upload.
- No compile or render failure occurred in round 2.
- Round 2 was stills-only; it did not measure final MP4 render time.

## Changes required for round 3

- One continuous fox torso with vertex-colour transition to the cream underside.
- Tapered brush tail, grounded articulated paws, attached eyes and tall ears.
- Side-biased trees with one coherent pine crown mesh; no trunks across the main tracking lane.
- Add a dirt trail and instanced grass to make the clearing read as a real path through the forest.
