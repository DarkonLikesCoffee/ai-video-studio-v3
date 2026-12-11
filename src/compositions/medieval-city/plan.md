# Medieval City — round 15 sunset lighting and atmospheric shaders

- **Style:** 3D medieval European town, stylized architectural realism.
- **Technique:** Three.js r180 WebGL with GLSL fragment shaders, frame-deterministic cloud drift, and selective shadow maps.
- **Goal:** Preserve the urban layout and improve its visual mood. The prior pass introduced a visible sun and clouds, but they were too subtle and the general lighting remained pale and flat.

## Sky and atmosphere

- Replace the simple vertex-colour gradient with a GLSL sky shader that blends warm horizon scattering into a deeper blue zenith and adds a broad solar aureole aligned with the visible sun.
- Refine the cloud noise shader with larger billow shapes, more visible soft edges and slightly higher opacity.
- Keep three cloud layers at different depths and elevations. Drive horizontal drift from the Remotion frame only.
- Keep the sun disc and radial glow in the same position; avoid making the sun an oversized graphic element.

## Lighting

- Disable the shared default light rig for this composition only. It was washing out the intended sun/fill relationship.
- Use one warm directional key aligned with the sun and a cooler, lower-intensity fill.
- Keep the hemisphere contribution low enough to preserve shadow shape without crushing unlit façades.
- Retain the selective shadow-map configuration from round 14.

## Composition

- Preserve the round 13 town layout and round 14 camera framing.
- Do not alter the fountain or city blocks in this atmosphere-focused pass.

## Review gates

1. The sky has a clearly readable warm-to-cool gradient and solar scattering.
2. Sun disc and glow are visible during the plaza reveal and do not overpower the cathedral.
3. Clouds read as soft cumulus-like forms, move subtly, and do not obscure the skyline.
4. The warm key/cool fill relationship gives buildings and paving a consistent late-afternoon mood.
5. Existing shadow quality and urban composition remain stable.
6. TypeScript check, shader compilation, and inspection of frames 0, 90, 180, 270, 360 and 449.


# Round 18 refinement — masonry, paving and light balance

- **Style:** retain the existing stylized architectural realism; this is a refinement pass, not a style change.
- **Technique:** deterministic Three.js r180 WebGL geometry and instancing, with existing Remotion-controlled camera and sky shaders.
- **Paving:** use smaller nine-sided beveled stone setts in denser staggered courses. Keep all placements seeded and use one InstancedMesh so visual detail does not become a large number of independent draw calls.
- **Cathedral gable:** keep the corrected stone infill and add a restrained moulded frame along its two slopes and base, with one small central inset. Do not cover the rose window or restore the former roof end seam.
- **Lighting:** slightly reduce the warm key and strengthen hemisphere and frontal fill to lift the plaza shadow while retaining late-afternoon direction and colour.
- **Motion and continuity:** preserve the existing camera path, fountain placement, cloud drift and overall composition. All procedural choices remain deterministic; no wall-clock animation is introduced.
- **Review:** check frames 0, 90, 180, 270, 360 and 449 for paving scale, gable silhouette, shadow contrast, framing and scene continuity.


# Round 19 — procedural surface materials

- **Style:** retain the current stylized architectural realism; do not redesign the city layout.
- **Technique:** deterministic 128×128 DataTexture albedo and bump maps created once with useMemo, used with MeshStandardMaterial in Three.js r180 WebGL.
- **Masonry:** staggered block courses with mortar joints, subdued stone-colour variation and shallow relief on the cathedral, tower, stone houses, rear quarter and fountain.
- **Plaster:** low-contrast mottling and fine surface relief for rendered plaster houses and selected quarter façades. Preserve each building's palette tint.
- **Roofing:** a staggered terracotta tile pattern with darker joints and subtle relief, applied to the pitched roof planes through explicit geometry UVs.
- **Paving:** retain the instanced cobbles and add a restrained procedural bump only, avoiding a second strong colour tint on top of the seeded stone colours.
- **Texture handling:** albedo textures use SRGBColorSpace; bump textures remain non-colour data. Texture generation is seeded and occurs once, not per Remotion frame.
- **Composition:** preserve the existing ground, cathedral gable trim, fountain placement, camera path, and sky treatment.
- **Review:** compare frames 0, 90, 180, 270, 360 and 449 for texture scale, tiling, colour balance, excessive bump, roof readability and distance from the camera.


# Round 20 — architectural variety and façade detailing

- **Style:** retain stylized architectural realism; preserve the medieval town's established silhouette, street-to-square reveal, cathedral, fountain, sky, materials and camera path.
- **Architecture:** make foreground and middle-distance townhouses read as distinct buildings through restrained differences in roof pitch, chimney placement, stone corner quoins, base courses and façade framing.
- **Façade detailing:** add shallow stone window sills/lintels and coherent doorway surrounds. Keep details aligned to openings and avoid oversized trim, cross-bracing or decorative clutter.
- **Timber buildings:** use slimmer, structurally plausible horizontal and vertical framing integrated around windows; avoid broad X-shaped braces or oversized beams.
- **Roof silhouettes:** subtly increase pitch on narrow houses and give chimneys a consistent position on the roof mass so they read as functional stacks rather than floating props.
- **Performance and determinism:** use simple geometry, seeded placement and no per-frame allocation.
- **Do not:** change ground footprint, paving, fountain location, cathedral massing/gable repair, skyline layout, lighting rig, sky shader or camera path.
- **Review gates:** `npm run check`; WebGL render frames 0, 90, 180, 270, 360 and 449; inspect the contact sheet for readable building silhouettes, aligned opening surrounds, coherent timber framing, grounded chimneys, material continuity and unchanged camera composition.


# Round 21 — final cinematic polish and delivery

- **Style:** retain the established stylized architectural realism; this is a finishing pass, not a redesign.
- **Opening street:** add a restrained pair of arched openings to the camera-facing end elevations of the street houses so the large near walls no longer read as blank boxes. Use the same opening language/materials as the existing façades and keep the count low.
- **Corner masonry:** reduce the size, depth and frequency of the round 20 corner quoins so they read as integrated masonry rather than protruding applied blocks.
- **Sun:** reduce the hard disc's size and contrast, retaining the existing shader halo and warm sunset atmosphere.
- **Cinematography:** ease the existing camera parameter smoothly at the beginning and end of the same path. Preserve the existing start/end positions, look targets, FOV, reveal timing and landmark framing; do not introduce a new camera route.
- **Preserve:** cathedral geometry, fountain, plaza, town layout, materials, sky/cloud shader, lighting rig and deterministic banner/awning motion.
- **Delivery:** pass `npm run check`, render frames 0, 90, 180, 270, 360 and 449, inspect the contact sheet, then render the complete 15-second MP4. Inspect the final stills and video artifact before marking the experiment complete.
