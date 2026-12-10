# Image-Based Environment — Benchmark Plan

## Goal
Test whether generated imagery can be separated into spatial planes and animated with deterministic cinematic parallax to create a convincing environment with less production work than a procedural Three.js scene.

## Style and technique
- **Style:** image-based 2.5D environment.
- **Source:** a generated red-rock canyon at sunrise, initially intended as aligned background, midground and foreground planes.
- **Depth separation:** compare layered cutouts against continuous depth-based image warping.
- **Motion:** move the background slowly, the midground at a moderate rate, and the foreground more strongly; apply a restrained overall camera push.
- **Round 1 (rejected):** one black-hole image cut into hard polygon shapes. Visible hard edges and duplicated structures made the result look like a collage.
- **Round 2 (partial improvement):** soft alpha masks removed the obvious cutout artifacts, but the result still read mainly as a zoomed still image. A black-hole focal image was not a representative environment.
- **Round 3 (rejected):** canyon foreground/midground extraction introduced large smeared regions.
- **Round 4 (not validated):** a complete generated canyon plate with a feathered near-field overlay avoided inpainting but relied on duplicated pixels; the actual Remotion composition was never rendered.
- **Round 5 (rejected):** a smooth hand-authored pseudo-depth field drove per-pixel image remapping. The local 450-frame preview still read primarily as a moving photograph; stronger displacement risked bending the landscape.

## Scene
- A wide red-rock canyon at sunrise.
- Distant mesas and sky, central canyon walls and terraces, and a near sandstone ledge with vegetation.
- Warm low-angle light and atmospheric distance; no characters, vehicles, buildings, title card or narration.
- Silent environment and camera-motion benchmark.

## Timing and motion
- **Duration:** 15 seconds (450 frames at 30 fps).
- **Camera:** slow push-in with a gentle lateral tracking move.
- **Depth:** foreground should move most, midground moderately, and background least.
- All Remotion animation must be derived from the frame. No real-time animation loop or unseeded randomness.

## Review criteria
1. Does the canyon remain coherent with no holes or obvious seams?
2. Is foreground/midground/background separation immediately readable?
3. Is there convincing parallax rather than only a zoom?
4. Is motion noticeable but restrained throughout the full 15 seconds?
5. Does the generated landscape look visually competitive with Forest Valley?
6. Is the technique simpler to produce and revise than the procedural Three.js environment?

## Scope guardrails
This is one benchmark composition, not a new environment framework. Keep layer composition local until it has been tested on another materially different environment. Compare against Forest Valley only after actual rendered frames have been inspected.

## Final assessment
Five rounds have not produced a convincing image-based environment. Round 5 was a local OpenCV preflight, not a Remotion render or CI render; its depth map was heuristic rather than learned or measured scene depth. No independently generated three-layer asset set was validated. See `review-log/ImageBasedEnvironment/5/problems.md`.

**Recommendation:** do not merge PR #23 in its current state. Preserve its review history and generated assets, then stop the image-based environment experiment unless a materially better depth/layer-generation method becomes available.
