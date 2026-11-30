# CoastalCliffs — round 3 review

## Three worst aesthetic problems
1. The cliff face still has a repeated diamond/faceted pattern that overwhelms the sediment detail. It reads as a stylized cutout wall instead of a natural rock formation.
2. Tree canopies remain isolated low-poly blobs, and the scrub reads as light-colored stones scattered over the grass. The vegetation does not yet feel native to a Mediterranean coast.
3. The ocean is broad but too uniformly turquoise and still reads mostly flat. Small glints look like thin scratches rather than natural specular highlights.

## Composition and motion
- Opening: sea remains on the seaward side of the cliff. The lighthouse is clipped at the left edge and is not yet a useful opening landmark.
- Middle: lighthouse is visible at the left side, with the coast continuous through the frame.
- Ending: lighthouse is near the center and remains grounded; camera still follows the coast forward.
- Birds cross the sky and highlights move along the ocean, but water surface movement is too subtle.

## Technical checks
- TypeScript check passed.
- Five sampled still frames and contact sheet rendered successfully.
- No WebGL or workflow failure reported.

## Round 4 changes
- Remove flat-shaded cliff lighting to stop the repeated triangular shading pattern; soften the strata geometry and lighten limestone colors.
- Rework coastal trees into clustered multi-crown forms with more visible trunks.
- Use smoother, darker green scrub volumes so they read as plants rather than pebbles.
- Deepen the ocean palette, increase wave amplitude and reduce the thin scratched appearance of glints.
- Move the lighthouse slightly earlier along the flight path so it is visible before the final seconds.
