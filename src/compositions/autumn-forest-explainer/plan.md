# Autumn Forest Explainer — production plan

- **Style:** 3D, explicitly requested by the user.
- **Technique:** Three.js via `src/shared/three-scene.tsx`, with catalogue GLTF assets from the Stylized Nature packs. Repeated ground-cover detail is placed deterministically; the hero trees remain individual GLTF assets so their silhouettes and species remain legible.
- **Format:** Vertical 9:16, 1080×1920, 30 fps, approximately 35 seconds.
- **Story:** A cinematic walk into a layered autumn forest. The environment establishes the visual language before the later narration explains the hidden yellow/orange pigments and newly made red pigment.
- **Palette:** Burnt orange, amber, russet red, muted birch gold, deep pine green, moss and earthy brown; cool blue atmospheric distance; warm low sun.
- **Lighting:** Warm low-angle key light, cool sky fill, gentle fog and a restrained vignette. No hard black opening or ending.
- **Environment:** A clear central walking corridor framed by foreground grass, bushes and flower clumps; maple and birch hero trees in the midground; pines and smaller tree silhouettes receding into blue-tinted haze. Falling leaves are reserved for the animated production pass.
- **Camera:** Gate 1 validates three independent still compositions: wide establishing view, midground tree composition, and low foreground-framed view. Gate 2 will develop the approved environment into a continuous slow camera glide along the corridor.
- **Motion:** Gate 1 is intentionally static for composition approval. The production pass will add deterministic Remotion-frame-driven camera movement and subtle falling leaves.
- **Sound:** No audio in Gate 1. Later pass will use the exact user-approved narration, Kokoro voice generation and a restrained music bed.
- **Transitions:** Gate 1 is a still-image review only; final transitions are deferred until the camera path is approved.

## Gate 1 review criteria

1. Does the forest read as a coherent, deep environment rather than a row of isolated models?
2. Is the central corridor open and readable, with no tree blocking the camera's route?
3. Do the wide, midground and low views each have a distinct visual purpose?
4. Are the warm key light, cool atmospheric distance and autumn palette balanced?
5. Are the foreground plants framing the scene rather than obscuring the subject?
