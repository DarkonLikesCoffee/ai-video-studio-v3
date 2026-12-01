# Image-Based Environment — Benchmark Plan

## Goal
Test whether one still image, separated into depth planes and animated with deterministic cinematic parallax, can create a convincing environment shot with less production work than a procedural Three.js scene.

## Style and technique
- **Style:** image-based 2.5D composition.
- **Source:** existing `reference/black-hole/frame-03.jpg`, copied into `public/image-based-environment/black-hole.jpg`.
- **Source limitation:** this is user-provided reference imagery, not a newly generated image. This benchmark tests image-plane separation and parallax; it does not yet measure image-generation quality.
- **Round 1 technique (rejected):** hand-authored polygon cutouts for the upper lensing arc, disk fragments and event horizon. The render showed obvious collage-like edges and doubled structures.
- **Round 2 technique:** replace hard object polygons with complementary, feathered alpha masks. Keep the image continuous as a background plate, remove the disk band from that plate, then move one soft-masked disk plane at a different speed. Keep the event horizon anchored with a soft radial mask.
- **Why this is a useful test:** it changes the segmentation method rather than spending more rounds refining the same failed polygon approach. All masking remains local to this benchmark.

## Scene
- A large black-hole silhouette against a sparse deep-space field.
- Cool white/cyan lensed arc and a broad blue accretion disk.
- The event horizon remains visually anchored; the accretion disk receives restrained relative drift.
- No additional props or dense particle effects.
- A small technical readout identifies the benchmark and displays render progress.

## Timing and motion
- **Duration:** 15 seconds (450 frames at 30 fps).
- **Camera:** slow push-in with a subtle lateral drift.
- **Background:** continuous image plate, drifting minimally.
- **Accretion disk:** soft alpha boundary and stronger parallax than the background.
- **Event horizon:** anchored and readable.
- All animation is derived from the Remotion frame. No real-time animation loop or unseeded randomness.

## Audio
Silent. This is a visual environment and camera-motion benchmark.

## Review criteria
1. Does the image retain a clear focal hierarchy at 1920×1080?
2. Do the soft masks create a coherent sense of depth without obvious cutout edges or ghosting?
3. Is the motion noticeable but restrained?
4. Does the scene remain visually rich throughout the full 15 seconds?
5. Is the technique materially simpler than building the same scene procedurally?

## Scope guardrails
This is one benchmark composition, not a new environment framework. Keep all depth-plane logic local until the technique has been reviewed in more than one materially different environment. Replace the temporary source with a newly generated environment image before treating image generation itself as validated.
