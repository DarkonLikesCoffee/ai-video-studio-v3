# CoastalCliffs — round 5 review

## Three worst aesthetic problems
1. The ocean shader compiled and rendered, but the result still looks nearly flat turquoise in the sampled images. The vertex displacement and crest contrast are too subtle at the camera distance.
2. The cliff face is smoother now but still dominates the lower half as one continuous beige slab. Its base and silhouette need more variation.
3. The shoreline vegetation is more clustered, but still has a toy-like low-poly look. The trees resemble lollipops and some scrub appears as small round lumps. Sea stacks are not visible in the reviewed camera frames.

## Composition and motion
- Frame 0: lighthouse is clipped at the left edge; the coastline and sea are continuous.
- Frame 180: lighthouse remains left of centre; coast direction and framing are consistent.
- Frame 449: lighthouse is readable and grounded near the right-centre; camera continues forward.
- Bird movement is visible; ocean changes were not visually strong enough to read as waves.
- Offshore stacks are outside the visible composition after their repositioning.

## Technical checks
- TypeScript check passed.
- Custom material compiled in the WebGL still-render path.
- Five sampled stills and the one-second contact sheet rendered successfully.
- No workflow failure reported.

## Round 6 changes
- Replace the patched MeshPhysicalMaterial with a focused ShaderMaterial that explicitly computes wave displacement, approximate wave normals, crest highlights and moving specular variation from the Remotion frame.
- Declare the vertex color attribute explicitly for the custom shader.
- Vary the cliff base elevation so the visible cliff wall has a less uniform lower silhouette.
- Bring sea stacks slightly closer to the camera path at smaller scale so they can be seen as offshore formations.
