# Round 1 — visual review

## Three highest-impact aesthetic problems

1. **Fox silhouette did not read as a fox.** The rendered body was a near-spherical orange mass with a small head, short thin legs and a tail that ended in a separate round cream ball. The muzzle/ears were not prominent enough to establish a fox at a glance. The model was also visually too low and close to the left frame edge in the opening. This was the largest subject-quality problem.
2. **The woodland felt like a bare procedural set.** The stream was a wide straight teal sheet occupying too much of the lower frame. Tree crowns repeated as obvious rows of cones, while the logs and sparse fern clusters looked like scattered primitives rather than an integrated forest floor. There was little separation between forest floor, bank, water and distant trees.
3. **Camera coverage lost the story subject.** The close stream passage and final pullback did not keep the fox inside the portrait frame. In the late samples, the fox was partially clipped or completely outside the frame, leaving an empty landscape. Shot scale also stayed too similar for too long.

## Motion direction check

- Opening to stream: fox's root position travelled toward increasing world X and decreasing world Z (forward along the trail); the head's initial yaw included a lateral component in the opposite direction, weakening the sense that it was leading its movement.
- At the stream: fox paused, but the camera's continued lateral travel made the animal leave the composition.
- Closing samples: fox continued toward increasing X and decreasing Z, but camera keyframes did not follow that movement; the fox was lost by the end.
- The round 2 change corrects the lateral facing direction and recalibrates the camera path around the fox's actual trajectory.

## Technical issues

- The first CI attempt did not reach rendering because of invalid TimedWord fields, a useThree import from the wrong package, and an overly narrow inferred camera-key type. These were fixed before this visual review.
- Round 1 CI subsequently passed TypeScript, rendered the selected stills, and created the contact sheet.
- Audio generation and rendering passed; this round was stills-only, so no final MP4 timing was measured.

## Changes required for round 2

- Rebuild the fox with a longer torso, lifted pointed muzzle, tall ears, dark lower legs, articulated foot motion and a proportionate bushy tail.
- Narrow and curve the stream; replace repeated loose props with instanced trees, fern foliage, creek stones and atmospheric motes.
- Improve the morning sky, terrain variation and light layering.
- Retarget portrait camera keyframes so the fox remains readable through the pause and the final retreat.
