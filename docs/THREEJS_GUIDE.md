# Three.js guide for AI Video Studio

This guide adapts the upstream `CloudAI-X/threejs-skills` reference set (MIT; target: Three.js r186) to this repository. It is not a replacement for the upstream reference: it records the rules that matter in this codebase and the compatibility boundaries that prevent copying newer examples blindly.

## Runtime contract

Current dependencies on the project baseline:
- Three.js `0.180.0`
- React Three Fiber `9.8.2`
- React `19.1.1`
- Remotion and `@remotion/three` `4.0.544`
- TypeScript `5.9.3`

Rendering is through Remotion's `ThreeCanvas` and the WebGL renderer. Keep new scenes compatible with this stack unless a dependency upgrade is planned, justified, and separately reviewed.

### Version boundary

The uploaded skills target Three.js r186. Use their transferable principles, but verify every API against r180 before using it.

- Do not use `WebGPURenderer`, `three/webgpu`, TSL node materials, or WebGPU-only features in current compositions. The project is configured for WebGL through `@remotion/three`.
- Do not copy the r186 `THREE.Timer` recommendation without checking availability and behavior in r180. In Remotion compositions, prefer `useCurrentFrame()`, `useVideoConfig()`, and deterministic frame-derived values instead of a wall-clock timer.
- The skills describe `HDRLoader` as the replacement for `RGBELoader` starting in r180. Prefer the r180-compatible `HDRLoader` import from `three/addons/loaders/HDRLoader.js`; confirm the package export before adding it.
- `RenderPipeline` replaces the older WebGPU `PostProcessing` API in later releases. That is not our current WebGL post-processing path. Do not copy WebGPU examples into this project.
- The r186 advice about APIs deprecated in r182/r183 (for example `PCFSoftShadowMap` and `Clock`) is not automatically a statement about r180. Avoid deprecated patterns when straightforward, but do not assume an r186-only symbol exists in r180.
- Use `three/addons/...` import paths for Three.js addons. Avoid `three/examples/jsm/...` paths in new code.

## Remotion-first animation

A video frame must be reproducible when Remotion renders it out of order.

- Drive camera transforms, object transforms, shader uniforms, opacity, and procedural motion from `useCurrentFrame()` and `useVideoConfig()`.
- Use `interpolate()`, `spring()`, or explicit deterministic easing for motion. Clamp extrapolation where appropriate.
- Use `useMemo()` for deterministic geometry, materials, seed-generated placements, and other expensive scene data. Seed all procedural randomness; never call unseeded `Math.random()` during rendering.
- Use `useThree()` to access the camera or scene when needed, but set camera state from the Remotion frame on every render.
- Do not start `requestAnimationFrame`, `renderer.setAnimationLoop`, browser timers, or independent animation loops inside a Remotion composition.
- Do not rely on real-time `useFrame` accumulation for a video timeline. A `useFrame` callback may be used for renderer-side work only when its output is explicitly derived from the current deterministic Remotion frame.
- Avoid React state updates per frame. Mutate Three.js objects or uniforms through refs when an imperative update is necessary.

## Geometry and procedural environments

- Use `BufferGeometry` for custom terrain, cliffs, roads, rivers, shorelines, and other authored surfaces. Set indices and attributes deliberately, then call `computeVertexNormals()` and `computeBoundingSphere()` after vertex changes.
- Keep coordinate spaces explicit. Terrain, vegetation, water, rocks, and landmarks must use the same world-space height function and transforms.
- Use vertex colors for natural variation in terrain and large surfaces; avoid high-frequency height changes that create harsh normal/shading bands.
- Use `InstancedMesh` for repeated trees, grass, rocks, flowers, debris, and other repeated forms. Use merged static geometry when multiple static parts share a material and do not need independent movement.
- Use a small number of shared geometries and materials. Avoid hundreds of individually rendered meshes for repeated details.
- Build silhouettes from varied shapes and scales. Avoid repeating one primitive at identical intervals; break up spacing, rotation, height, and color with a seeded generator.
- Provide meaningful layers: foreground detail, midground subjects, background forms, and atmospheric distance. The camera path should reveal the environment instead of merely translating through it.
- Make water visually legible through shoreline transitions, depth/color variation, surface response, wave structure, foam or highlights, and surrounding banks. A single flat colored strip is not sufficient.

## Materials, textures, and lighting

- Prefer `MeshStandardMaterial` and `MeshPhysicalMaterial` for lit surfaces. Use `MeshBasicMaterial` only when an intentionally unlit result is needed (for example, graphic glows or overlays).
- Tune roughness and metalness by material identity; do not make every surface equally glossy or equally matte.
- When loading LDR color textures used as albedo/emissive color, set `texture.colorSpace = THREE.SRGBColorSpace`. Data textures such as normal, roughness, metalness, AO, and alpha maps remain in the default non-color space.
- Build lighting with a clear key/fill relationship and ambient contribution. Use fog for depth separation, not as a substitute for background detail or good exposure.
- Enable real-time shadows selectively. Start with a small number of shadow-casting lights and receivers; measure their render cost before expanding.
- If using environment maps, use the correct mapping and color-space settings. Dispose of generated render targets and textures when their lifecycle ends.

## Shaders and post-processing

- Use a custom `ShaderMaterial` only when built-in materials and geometry cannot produce the desired effect. Keep shader uniforms deterministic and derive time from the Remotion frame.
- The uploaded shaders skill includes both GLSL/WebGL and TSL/WebGPU material examples. Only its GLSL/WebGL material is in scope for the current renderer.
- For post-processing, verify that the chosen pass is compatible with WebGL and the pinned Three.js release. Do not use WebGPU's TSL `RenderPipeline` as a drop-in replacement for a WebGL `EffectComposer`.
- Prefer restrained color grading, bloom, depth of field, and ambient occlusion. Effects must support the scene's lighting and focal hierarchy, not obscure it.

## Asset pipeline

- Prefer procedural assets when the art direction benefits from control, low weight, and deterministic composition.
- When a loaded model is justified, prefer glTF/GLB. Keep loader setup explicit and avoid introducing Draco, meshopt, KTX2, HDR, or other pipelines until an actual composition needs them.
- Texture color spaces and flip/orientation must be set correctly before first use.
- Dispose geometries, materials, and textures that the component owns. A material's `dispose()` does not dispose its textures. Do not dispose shared resources from a component that does not own them.

## Performance and quality gates

- Optimize measured bottlenecks, not hypothetical ones. Watch draw calls, geometry count, texture memory, shadow cost, shader compilation, and overdraw.
- Prefer instancing, merged geometry, sensible segment counts, frustum culling, and shared materials before reducing visual quality.
- Avoid allocating vectors, colors, arrays, geometries, or materials inside per-frame loops.
- Do not disable frustum culling scene-wide. Recompute bounds after CPU-side vertex changes.
- Keep a composition visually rich at its delivery resolution, but make detail distribution intentional: large silhouettes first, medium structures second, fine detail last.
- Review actual rendered PNGs at the opening, middle, and ending frames (plus intermediate motion samples). Inspect both the individual frames and the contact sheet. Type-check and run the review workflow before claiming success.

## Source coverage

The supplied skill set contains:
- fundamentals (scene, cameras, renderer, transforms, cleanup)
- geometry (BufferGeometry, instancing, merging, batching)
- materials (PBR and material configuration)
- lighting (light types, shadows, IBL)
- textures (color spaces, UVs, filtering, render targets)
- animation (clips, mixers, procedural motion)
- loaders (glTF, HDR, texture loading and disposal)
- shaders (GLSL and TSL)
- post-processing
- interaction and camera controls
- performance
- React Three Fiber
- asset optimization

For scene creation, the most relevant chapters are fundamentals, geometry, materials, lighting, textures, shaders, post-processing, performance, and React Three Fiber. Animation, loaders, interaction, and asset-pipeline guidance should be consulted when a composition actually needs those capabilities.

Upstream reference: https://github.com/CloudAI-X/threejs-skills (MIT). Its documentation targets r186; this repository-specific guide takes precedence for compatibility with the current project runtime.
