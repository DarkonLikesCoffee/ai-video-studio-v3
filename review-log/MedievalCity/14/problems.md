# MedievalCity — review round 14

## Round 13 structural findings

The square and surrounding town now read more coherently than in rounds 11–12. The cathedral is framed by inward-facing townhouses and a distant gabled roofline. The final shot still benefits from slightly more vertical breathing room, but the urban structure is retained for this pass.

## Round 14 changes

- Added three deterministic GLSL cloud layers using fractal noise, soft vertical falloff and frame-driven horizontal drift.
- Added a visible sun disc, radial halo and restrained rays using a GLSL shader.
- Added a subtle warm horizon-haze shader behind the distant town.
- Shifted the key light to align with the visible sun and retained a cool fill for colour contrast.
- Added optional shadow-map support to the shared ThreeScene wrapper; enabled it only for MedievalCity.
- Expanded the directional shadow camera and marked the plaza as a shadow receiver; fountain and market structures now cast shadows.
- Increased camera FOV to 66° and slightly lowered the final look target to improve final-frame breathing room.

## Technical and visual review

Pending: TypeScript validation, six still renders, contact sheet inspection, shader compilation, and confirmation that the sun/cloud layers are visible and soft, the lighting creates a warm late-afternoon tone, and shadows add depth without making the plaza too dark.


## Initial validation correction

The first review workflow stopped at TypeScript parsing because the GLSL template-string delimiters had been written with literal escape characters. The delimiters have been corrected; that first run did not reach shader compilation or still rendering. A corrected run is required before visual review.


## Round 14 visual review

The corrected workflow passed TypeScript, rendered the six still frames and generated the contact sheet. Shader materials compiled successfully in the WebGL CI renderer.

### Improvements
- The sun disc and a soft halo are visible in the plaza reveal.
- Procedural cloud forms are visible behind the city; frame-driven shader time produces deterministic drift.
- Shadow maps are enabled only for this composition. The plaza receives clear directional shadows around the buildings and square.
- The horizon haze separates the distant town from the sky.

### Remaining atmosphere problems
1. The overall image remains too pale because the shared ThreeScene default ambient, directional and point lights flatten the intended warm-sun/cool-fill relationship.
2. Cloud coverage is too wispy and low contrast. It reads more like faint haze streaks than distinct soft cloud masses.
3. The sky's simple vertex gradient lacks stronger solar scattering and depth toward the zenith.

The next pass should refine the sky/cloud shaders and isolate the scene's lighting rig without changing the established town layout.
