# Forest Environment V1 — scene plan

- **Style:** 3D stylized natural environment, as agreed.
- **Technique:** Three.js WebGL through the repository's pinned Remotion renderer; catalogue GLTF assets placed with a deterministic cluster system. No WebGPU, TSL, image background, or external rendering tool.
- **Purpose:** First prove that the real asset-library trees can create a dense, coherent woodland before adding secondary vegetation or a river.
- **Composition:** One static 1920×1080 diagnostic frame from inside a woodland. Near-camera tree groups frame both sides, overlapping midground clusters create continuous woodland, and distant trees close the horizon around a deliberately preserved central glade. The camera is tilted slightly downward and narrowed to reduce empty sky and establish foreground depth.
- **Palette:** Deep forest greens, muted moss ground, cool blue-green atmospheric background, warm directional sunlight.
- **Placement:** Seeded cluster centres with varied radius, species, scale and yaw. A deliberately reserved central glade prevents the scene becoming an undifferentiated wall of foliage. Bushes are sparse understory accents, not independent ground scatter.
- **Camera:** Fixed eye-level view into the woodland. Camera animation is intentionally deferred until the static composition passes review.
- **Motion:** None in this diagnostic render; it is a single-frame composition test, not a finished video.
- **Sound:** None; out of scope for a static environment test.
- **Timing and transitions:** One frame only; no title sequence or transitions.

## Review criteria

1. Does the scene read immediately as a dense stylized forest made from the real catalogue GLTFs?
2. Do near-camera trees frame the view and create clear foreground depth?
3. Is the sky proportion restrained, with the canopy filling more of the frame?
2. Are foreground, midground and background clearly separated?
3. Does the glade feel intentional and framed by trees rather than like a random empty hole?
4. Are the model scales, pivots, ground contact, lighting and fog convincing?
