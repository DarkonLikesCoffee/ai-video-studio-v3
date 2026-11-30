# CoastalCliffs — round 7 review

## Three worst aesthetic problems
1. The ocean is visible again and the shore connects, but the waves remain difficult to read at the full composition scale. A simple PBR plane still looks too calm from this camera angle.
2. The cliff wall is smoother and has an uneven base, but it dominates the frame as a continuous beige shelf. Its surface lacks prominent strata, outcrops and variety in the silhouette.
3. The offshore sea stacks are still not visible in the selected frames. The trees and shrubs are improved from the first round but remain stylized and repetitive.

## Composition and motion
- Frame 0, middle and ending preserve the same coast orientation.
- Lighthouse is visible at mid/late frames and grounded on the terrain.
- Water is present beneath the cliff in all sampled images; no more sky-colored hole.
- Vertex displacement and normal recomputation execute from the Remotion frame. The visual wave amplitude is still too subtle for the wide scene.

## Technical checks
- TypeScript check passed.
- Five sampled stills and the one-second contact sheet rendered successfully.
- Standard MeshPhysicalMaterial is retained; the failed experimental ShaderMaterial has been removed.

## Round 8 changes
- Widen and raise the coastal camera so the shot reads as a broader seascape rather than a close-up of the cliff wall.
- Darken the open-water palette with a faster depth gradient.
- Increase wave relief so the surface movement reads at the final 1920×1080 camera distance.
- Move the sea stacks closer to the camera's visible seaward region, at smaller scale.
