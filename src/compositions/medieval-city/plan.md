# Medieval City — round 14 atmosphere and lighting pass

- **Style:** 3D medieval European town, stylized architectural realism.
- **Technique:** Procedural Three.js environment with GLSL/WebGL shaders, frame-deterministic animation, and selective real-time shadows. This composition remains on the repository's pinned Three.js r180 WebGL stack.
- **Goal:** Keep the urban structure established in round 13, but give it a distinct late-afternoon mood: visible sun, soft moving clouds, warm directional light, cool sky fill, atmospheric horizon and readable contact shadows.

## Atmosphere

- Keep the existing vertex-coloured sky dome as the base.
- Add a visible warm sun disc with a subtle radial halo and restrained radial rays, implemented with a GLSL fragment shader.
- Add three broad cloud layers using a deterministic fractal-noise GLSL shader. Cloud drift is driven directly by the Remotion frame; no real-time animation loop.
- Add a restrained warm horizon haze layer behind the distant town skyline.
- Keep the clouds high and behind the cathedral silhouette so they frame rather than obscure the landmark.

## Lighting and materials

- Align a warm low-angle directional key with the visible sun; enable shadow maps only for this composition through an optional ThreeScene prop.
- Keep a cool, low-intensity fill and subdued hemisphere contribution to preserve shadow colour and detail.
- Enable the plaza to receive shadows and the fountain/market structures to cast them.
- Use broad, soft-looking shadow coverage with a large shadow-camera frustum; avoid excessive shadow contrast.
- Preserve rough stone, plaster and roof materials; let the lighting and shader atmosphere provide the colour mood rather than recolouring every asset.

## Camera

- Keep the round 13 urban layout and camera path. A small field-of-view increase and a slightly lower final look target give the near tower and foreground square more breathing room.

## Review gates

1. Sun disc and halo are visible but do not compete with the cathedral.
2. Clouds have soft, broken silhouettes and drift subtly across the shot; they must not look like opaque flat cards.
3. Warm key and cool fill produce a readable late-afternoon mood.
4. Plaza receives contact shadows, especially around the fountain, stalls and buildings.
5. The cathedral silhouette remains unobstructed against the sky.
6. TypeScript validation and actual inspection of frames 0, 90, 180, 270, 360 and 449.
