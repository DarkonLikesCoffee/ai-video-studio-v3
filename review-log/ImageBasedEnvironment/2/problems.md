# Review round 2 — ImageBasedEnvironment

Inspected the complete contact sheet and the rendered opening (frame 0) and ending (frame 449) at 1920×1080. The CI and review-render workflows both completed successfully for this revision.

## Three worst aesthetic problems

1. **The camera move still reads mostly as a slow zoom, not as travel through a layered environment.** The opening and ending frames remain almost identical in composition. The disk moves slightly faster than the background, but the relative shift is too small to create a convincing spatial reveal.
2. **The depth separation is too narrow to validate environment parallax.** The masks now keep the accretion disk cleanly integrated with the image, but the scene consists of one central subject and a sparse space field. It does not test foreground, midground and background movement across a landscape.
3. **The source content is the wrong benchmark for the architectural question.** A black-hole hero image is useful for focal-object compositing, but it does not tell us whether image-based environments can replace procedural landscapes such as Forest Valley.

## Improvements verified

- The hard polygon cutout edges and duplicated arcs reported in round 1 are no longer visually obvious.
- The event-horizon silhouette remains readable and visually coherent.
- The cool accretion disk and lensed ring retain their detail without obvious mask seams in the sampled frames.
- The image quality is strong as a still composition.

## Technical checks

- TypeScript check: passed.
- Round-2 still render: passed.
- Contact sheet: generated and inspected.
- CI pull-request workflow: passed.
- No final MP4 rendered.

## Motion check

No independent character or vehicle is present. The whole composition receives a gentle camera push and slight leftward pan. The disk plane has greater horizontal drift than the background, while the event horizon remains anchored. Across frames 0, 30, 60, ... 420 and 449 the change is visible, but remains too subtle to read as a convincing camera move through an environment.

## Round-3 decision

Stop iterating on the black-hole-specific masks. Replace the source with a generated canyon environment that already has matching transparent foreground and midground layers plus a background plate. Animate those three spatial planes at distinctly different speeds, preserve the overall camera push, and judge whether the foreground/midground/background separation creates a clear parallax effect. Keep the implementation local to this benchmark.
