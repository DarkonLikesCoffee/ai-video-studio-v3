# Review round 1 — ImageBasedEnvironment

Rendered 16 stills at 1920×1080 from frames 0 through 449. TypeScript check passed. The contact sheet and frame PNGs are retained in the GitHub Actions run artifact: https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/46638526864

## Three worst aesthetic problems

1. **The manual polygon segmentation reads as a cut-and-paste collage.** The upper lensed arc and left/right disk fragments have visible hard boundaries that do not follow the image's natural contours. At full resolution the effect is immediately noticeable.
2. **The depth planes duplicate the same structures.** The softened full-frame plate still contains the original disk and arcs, so the moving sharp cutouts slide over ghost copies. This weakens the illusion of a camera move.
3. **The motion is too subtle to justify the extra segmentation.** The 15-second push is visible across the contact sheet, but the hard edges dominate the impression more than the parallax does.

## Technical checks

- `npm run check`: passed.
- Review still render: passed.
- Contact sheet: generated.
- No final MP4 rendered.

## Motion check

The scene has no moving subject. The camera pushes in and drifts slightly left. The disk plane moves left relative to the background; the event horizon is intended to remain anchored. Start and end frames do not contain a strong enough change to overcome the segmentation artifacts.

## Round-2 decision

Do not continue refining the same hand-drawn polygons. Replace them with complementary soft alpha masks: remove the disk band from the background plane, feather the disk plane's edges, and keep the event horizon anchored. Keep the experiment local; do not extract a shared helper.
