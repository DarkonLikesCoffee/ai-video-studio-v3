# CoastalCliffs — round 6 review

## Three worst aesthetic problems
1. The experimental custom ShaderMaterial made the ocean disappear from the rendered frames, leaving a sky-colored gap beneath the cliff. TypeScript and the workflow had passed, but visual inspection exposed the material output problem.
2. The cliff wall is less uniform at its base now, but still reads as a broad smooth beige shelf. It needs stronger rock structure and a more varied silhouette.
3. The trees and shrubs still feel stylized and repetitive, while the offshore stacks remain outside the camera's visible composition.

## Composition and motion
- Camera still follows the coast and the lighthouse is visible at mid/late frames.
- The coast and terrain remain continuous.
- The ocean is absent in all reviewed portions where it should be visible; this is a blocking visual defect.

## Technical checks
- TypeScript check passed.
- Five sampled still renders and contact sheet completed successfully.
- The custom ShaderMaterial did not render the water correctly despite the workflow succeeding. This confirms that successful CI is not sufficient without inspecting actual output.

## Round 7 change
- Remove the custom ShaderMaterial entirely.
- Keep a standard MeshPhysicalMaterial and update its BufferGeometry vertex heights and normals from the Remotion frame in a layout effect.
- This remains deterministic for out-of-order frame rendering and keeps the material on the known working WebGL path.
- Render again and explicitly check that water is visible, moving and continuous under the shoreline.
