# HorseForestAssetTest — round 4

## Three worst aesthetic problems carried forward from round 3

1. **Horse orientation contradicted its travel direction.** The horse appeared to look sideways while moving deeper into the forest. Rotated the model to face along the path and will verify this in the rendered frames.
2. **Foreground trees obscured the subject.** Trees were moved farther out from the camera corridor, and the camera was brought closer to the path centre to keep the horse unobstructed.
3. **The horse was too small in frame.** Increased model scale and tightened the follow-camera framing.

## Motion check

Expected: horse faces nose-first along the path toward negative Z and travels toward negative Z. Verify that facing and travel direction match across the sampled frames, and confirm the horse remains visible in every sample.

## Technical issues

None known before this render. TypeScript, asset validation, still rendering and final MP4 rendering must pass in CI.
