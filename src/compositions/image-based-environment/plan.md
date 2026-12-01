# Image-Based Environment — Benchmark Plan

## Goal
Test whether one still image, separated into depth planes and animated with deterministic cinematic parallax, can create a convincing environment shot with less production work than a procedural Three.js scene.

## Style and technique
- **Style:** image-based 2.5D composition.
- **Technique:** one wide image is used as a softened full-frame plate, with cropped foreground and background visual elements moved at different speeds.
- **Why this source:** the existing black-hole reference provides a readable dark focal shape, an accretion disk, a lensed rear arc, and sparse deep-space background details. This is a materially different visual environment from Forest Valley and CoastalCliffs.
- **Important limitation:** the source is the existing user-provided `reference/black-hole/frame-03.jpg`, not a newly generated image. This iteration tests image-plane separation and parallax; it does not yet measure image-generation quality.
- **Depth separation:** masks are hand-authored polygon clips for this first benchmark. This tests the parallax technique, not automated depth estimation or semantic segmentation.

## Scene
- A large black-hole silhouette against a sparse deep-space field.
- Cool white/cyan lensed arc and a broad blue accretion disk.
- The event horizon remains visually anchored; disk and lensing layers receive restrained relative drift.
- No additional props or dense particle effects.
- A small technical readout identifies the benchmark and displays render progress.

## Timing and motion
- **Duration:** 15 seconds (450 frames at 30 fps).
- **Camera:** slow push-in with a subtle lateral drift.
- **Background:** softened and slow-moving.
- **Lensed arc:** slight movement, treated as a rear visual plane.
- **Accretion disk:** stronger parallax than the background.
- **Event horizon:** remains anchored and readable.
- All animation is derived from the Remotion frame. No real-time animation loop or unseeded randomness.

## Audio
Silent. This is a visual environment and camera-motion benchmark.

## Review criteria
1. Does the image retain a clear focal hierarchy at 1920×1080?
2. Do the clipped planes create a coherent sense of depth without obvious doubled edges or sliding?
3. Is the motion noticeable but restrained?
4. Does the scene remain visually rich throughout the full 15 seconds?
5. Is the technique materially simpler than building the same scene procedurally?

## Scope guardrails
This is one benchmark composition, not a new environment framework. Keep all depth-plane logic local until the technique has been reviewed in more than one materially different environment. Replace the temporary source with a newly generated environment image before treating image generation itself as validated.
