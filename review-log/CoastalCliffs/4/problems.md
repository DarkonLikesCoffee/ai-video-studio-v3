# CoastalCliffs — round 4 review

## Three worst aesthetic problems
1. The cliff shading is now smoother and warmer, which removes most of the repetitive diamond pattern. However, the cliff still reads as a broad, nearly uniform slab rather than an irregular eroded coastline.
2. The trees are now visibly trunked, but the crowns remain simple round blobs. The scrub is improved but still reads as repeated low-poly spheres rather than multi-leaf coastal plants.
3. The ocean remains a mostly uniform turquoise surface. The tiny highlight strokes are subtle, but there is not enough visible wave motion or changing surface shading.

## Composition and motion
- Opening and middle: the sea remains on the seaward side of the coastline. The lighthouse is visible but small and far to the left.
- Ending: the lighthouse is prominent and grounded; the camera continues forward and keeps the same side of the coast in view.
- The sea-stack geometry was previously too close to the camera and appeared as one huge partial boulder. Round 5 moves the stacks farther offshore.

## Technical checks
- TypeScript check passed.
- Five sampled stills and the one-second contact sheet rendered successfully.
- No WebGL or workflow failure reported.

## Round 5 changes
- Replace the static water surface with a WebGL vertex shader driven by the Remotion frame clock; add wave-crest brightness variation.
- Build scrub as clusters of overlapping plant volumes and make tree trunks thicker.
- Move sea stacks farther offshore and keep them to modest scale so they read as distant rock formations.
- Preserve deterministic geometry and the existing Remotion WebGL path; do not introduce a WebGPU dependency.
