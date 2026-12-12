# QuaterniusCharacterShowcase — round 1

Frames inspected: 0, 30, 90, 150, 240, 330, 419.

## Three worst aesthetic problems

1. **Characters are undersized in the frame.** The three models occupy roughly the middle third of the 1080p image, leaving too much unused space above and around them. Round 2 tightens the camera and slightly increases model scale.
2. **The background has limited depth separation.** The first render is a mostly empty dark gradient behind isolated pedestals. Round 2 adds restrained halo rings behind each character to give the three silhouettes clearer separation.
3. **The showcase reads more like a static product lineup than a 3D stage.** The center character's wave is clear, but the other animation differences are less obvious at a glance. Keep the three separate animation choices and make the characters larger so the different silhouettes and poses read better.

## Motion check

All three characters face generally toward the camera. They remain on their individual platforms rather than travelling across the stage; the left character cycles a walk-in-place clip, the centre character waves, and the right character idles. The intended motion is character animation, not locomotion across the set. The sampled frames show no unintended camera or subject drift.

## Technical issues

- Initial TypeScript check found two errors in the new provider (callback-assigned skinned-mesh narrowing and a material identifier field). Both were corrected before this review render.
- The corrected branch passes `npm run check`, `npm run test:recipes`, and the repository's existing ThreeSmoke still render.
- The Quaternius review render loaded the pinned GLB assets and completed all seven requested frames without renderer errors.
