# CoastalCliffs — round 6 review

## Review targets
1. Does the explicit ShaderMaterial produce visible moving waves and changing crest highlights across the frame samples?
2. Does the cliff silhouette vary naturally from waterline to headland rather than appearing as one flat continuous shelf?
3. Are offshore sea stacks now visible and correctly submerged at the waterline?

## Composition and motion
- Verify the coastline continues along one side of the camera path.
- Verify lighthouse is not clipped at the opening or ending.
- Confirm sea stacks, lighthouse, plants and rocks are grounded.
- Compare ocean at frames 0, 90, 180, 270 and 449; wave movement should be visibly different and deterministic.

## Technical
- Confirm type-check, custom GLSL compilation and WebGL review render.
- Inspect actual screenshots before accepting the shader.

The first round-6 type-check caught an optional-uniform typing issue; it has been corrected before rerendering.
