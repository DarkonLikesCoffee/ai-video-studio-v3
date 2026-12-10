# Image-Based Environment — Benchmark Plan

## Goal
Test whether generated imagery can be separated into spatial planes and animated with deterministic cinematic parallax to create a convincing environment with less production work than a procedural Three.js scene.

## Style and technique
- **Style:** image-based 2.5D environment.
- **Source:** a generated red-rock canyon at sunrise, supplied as a matching background plate plus transparent midground and foreground planes.
- **Depth separation:** use the three pre-separated image planes as spatial layers. No hard polygon segmentation is needed in the composition.
- **Motion:** move the background slowly, the midground at a moderate rate, and the foreground more strongly; apply a restrained overall camera push.
- **Round 1 (rejected):** one black-hole image cut into hard polygon shapes. Visible hard edges and duplicated structures made the result look like a collage.
- **Round 2 (partial improvement):** soft alpha masks removed the obvious cutout artifacts, but the scene still read mainly as a zoomed still image. A black-hole focal image was not representative of a landscape environment.
- **Round 3:** switch to a canyon landscape with explicit foreground, midground and background separation. This is the first round intended to test environmental parallax rather than focal-object compositing.

## Scene
- A wide red-rock canyon at sunrise.
- Distant mesas and sky in the background plate.
- A central canyon wall and terraces in the transparent midground layer.
- A near sandstone ledge and dry vegetation in the transparent foreground layer.
- Warm low-angle light and atmospheric distance; no characters, vehicles, buildings, title card or narration.
- A small technical readout identifies the three depth speeds.

## Timing and motion
- **Duration:** 15 seconds (450 frames at 30 fps).
- **Camera:** slow push-in with a gentle leftward tracking move.
- **Background:** slowest drift.
- **Midground:** moderate drift and slight scale change.
- **Foreground:** fastest drift and slight scale change to create near-camera movement.
- All animation is derived from the Remotion frame. No real-time animation loop or unseeded randomness.

## Audio
Silent. This is an environment and camera-motion benchmark.

## Review criteria
1. Does the canyon remain coherent with no holes or obvious seams between planes?
2. Is foreground/midground/background separation immediately readable?
3. Is there a convincing parallax effect rather than only a global zoom?
4. Is motion noticeable but restrained throughout the full 15 seconds?
5. Does the generated landscape look visually competitive with Forest Valley?
6. Is the technique simpler to produce and revise than the procedural Three.js environment?

## Scope guardrails
This is one benchmark composition, not a new environment framework. Keep layer composition local until it has been tested on another materially different generated environment. Compare against Forest Valley only after the actual rendered frames have been inspected.


## Round 3 asset preflight update

The initial canyon alpha layers were rejected after full-resolution inspection: midground and foreground extraction introduced large smeared regions, and the five-frame local preview overstated the quality of the result. A local `CanyonParallax` component has been staged, but it is not registered in `Root.tsx` and cannot be considered validated until clean assets are available. See `review-log/ImageBasedEnvironment/3/problems.md`. No Remotion render or final MP4 has been produced for round 3.


## Round 4 — generated plate with near-field overlay

Round 3's damaged midground extraction has been abandoned. A new complete canyon panorama was generated and used locally as the environment plate, with a feathered near-field overlay derived from the same image to avoid inpainting artifacts. The composition source now uses a restrained two-plane camera move. The preview remains a local preflight, not a Remotion render; the two required image assets are not yet committed. See `review-log/ImageBasedEnvironment/4/problems.md`. The next gate is to add the assets, render actual Remotion frames and inspect the full 15-second output.
