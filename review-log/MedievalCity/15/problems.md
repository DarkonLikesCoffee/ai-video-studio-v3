# MedievalCity — review round 15

## Round 14 findings addressed

1. Shared wrapper lights flattened the sun/fill lighting relationship and washed the city out.
2. Cloud noise silhouettes were too faint and wispy.
3. The vertex-gradient sky had no directional solar scattering or deeper zenith.

## Round 15 changes

- Replaced the vertex-colour sky with a GLSL sky shader: warm horizon scattering, cooler blue zenith, and broad solar aureole aligned with the sun.
- Changed the cloud shader toward larger cumulus billows, stronger soft edges and more visible cloud coverage.
- Kept three cloud layers and deterministic Remotion-frame-driven drift.
- Added an optional switch to disable ThreeScene's shared default light rig; MedievalCity now uses only its own warm directional key, cool fill and hemisphere light.
- Preserved the round 13 urban layout, round 14 sun placement, shadow maps and camera framing.

## Technical and visual review

Pending: TypeScript validation, six still renders, contact sheet inspection and confirmation that the sun/cloud shaders compile in CI, the late-afternoon colour mood is stronger, and the city structure remains legible.


## First visual check and lighting correction

The first round 15 render compiled and rendered successfully. The new sky shader produced a stronger blue-to-amber sunset gradient and a visible solar aureole, while cloud silhouettes became more distinct. However, disabling the shared lights exposed excessive backlighting: the cathedral front and shaded plaza became too dark.

Correction before sign-off:
- Add a soft, non-shadow-casting frontal directional fill.
- Increase hemisphere illumination and add a restrained warm ambient contribution.
- Retain the warm directional sun key and the cool fill so the scene keeps directional shadows without reducing the church to a silhouette.
