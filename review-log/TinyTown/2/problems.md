# TinyTown — review round 2

## Visual findings (ranked)

1. The fox is partially occluded at the beginning and end. In frame 000 it starts behind the large rock; by frame 359 it passes behind the wagon. The middle frame makes the animal and Walk clip easy to see, but the complete travel path is not yet a clean proof.
2. The town still feels sparse. One pine is visible while the second is hidden behind the house or outside the camera framing. Much of the ground plane is empty and the vegetation is concentrated in one small cluster.
3. The upper-right asset-count label overlaps the pine. It remains readable, but the text and tree compete for the same space.

## Motion and camera check

The fox's visible travel is left-to-right and the source model's orientation is consistent with that direction. Camera motion is continuous across the 13 sampled frames; the village grows slightly in frame as the camera moves in. The fox is clearly visible at frame 180, but not consistently visible at the endpoints because of the occlusions listed above.

## Technical checks and measured output

- The final Remotion render completed successfully in GitHub Actions using the Three.js software-rendering path.
- npm run check and npm run test:assets both passed.
- Video: 1920×1080, H.264, 12.000 seconds, 7,184,325 bytes (about 7.18 MB).
- Measured render time: 296.22 seconds (4m 56.22s).
- Selected asset cache: 135,469,783 bytes (about 129.2 MiB).
- 13 review stills were rendered and inspected. No model binaries were added to Git.

## Round 3 changes

Keep the animal on the road centreline, away from the rock and wagon; reposition the hidden pine and distribute the bushes more evenly; move the metadata label into the title block so it no longer competes with the tree.
