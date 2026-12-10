# Review round 4 — generated canyon plate with near-field overlay

This round changes the construction after the Round-3 extraction failure. The new generated canyon image is used as the complete environment plate; a near-field foreground overlay is derived from the same image rather than trying to cut the entire canyon into separate terrain layers.

## What changed

- Generated a new cinematic canyon panorama with a foreground tree, rocky ledge, river, cliffs, mist and sunrise.
- Prepared a 1920×1080 background plate and a feathered near-field overlay locally.
- Replaced the benchmark composition source with a two-plane camera move: restrained background drift and a stronger foreground drift.
- Created a five-sample local compositing contact sheet for preflight.

## Review findings

1. The source panorama has a coherent composition and strong natural depth cues even before animation.
2. The overlay avoids the large smeared inpainting patches found in Round 3, because it reuses pixels from the same source image.
3. The overlay is not an independently generated transparent asset; it is a feathered mask from the full plate. The contact sheet is a local compositing preflight, not a Remotion render.
4. The foreground/background duplication can become visible as the planes diverge. Keep the movement restrained until the actual Remotion render is inspected.
5. The composition now expects:
   - `public/image-based-environment/canyon/canyon-background.jpg`
   - `public/image-based-environment/canyon/canyon-foreground.png`

## Status

- [x] New generated panorama created.
- [x] Local background plate and near-field overlay prepared.
- [x] Composition source switched to the two-plane camera move.
- [x] Local contact sheet created.
- [ ] Add the two image assets to the repository.
- [ ] Run TypeScript and actual Remotion still/contact-sheet renders.
- [ ] Render the full 450-frame composition.
- [ ] Compare with ProceduralForestValley.

## Decision

This is a more promising direction than full canyon segmentation, but it is not yet validated. The two assets are currently in the local Round-4 asset package and must be added to the repository before rendering. Do not merge this PR yet.
