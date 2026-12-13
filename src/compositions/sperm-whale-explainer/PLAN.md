# Sperm Whale Explainer — Production Plan

## Format and approach
- Composition: `SpermWhaleExplainer`
- Style: **2D SVG / Remotion**, explicitly chosen by the user; retain the established SVG animal art rather than replacing it with stock imagery.
- Canvas: 1080×1920, 30 fps. Timing is narration-led.
- Visual language: a mix of readable top-down whale silhouettes for pod formations and new side-profile SVGs for scale, anatomy, movement and orca encounters. Layered ocean light, particles, caustics, depth haze and restrained teal information graphics.
- Captions: shared `WordCaptions` at the top, four-word groups, active word bold white and inactive words muted grey. Keep all important animal features below the caption safe area.
- Audio: Kokoro `af_heart`; original calm underwater ambient bed, with gentle ducking below narration.

## Content corrections from the full-timeline audit
- Describe the 18-metre / ~45-tonne dimensions as adult-male maximum-scale figures, rather than a general size for every sperm whale.
- Compare mass, not vague overall "size", against an orca.
- Clarify that the ~230 dB click figure is an underwater measurement; the on-screen chip specifies the underwater reference pressure (`re 1 μPa`).
- State that the sperm whale brain can weigh up to about 9 kg.
- Preserve the deep-dive claim (>2,000 m, more than an hour), which is supported by NOAA technical material.
- Keep the defensive marguerite orientation exact: heads inward, tails outward.

## Scene plan
1. Hook — a large, anatomically legible side-profile sperm whale moves through frame while orcas approach from multiple depths.
2. Scale — a proportioned side-profile whale with a measurement rule, a clearly smaller orca, and adult-male size / mass data.
3. Defence — a rotating overhead marguerite with all eight whale heads facing inward, tail flukes outward, and orcas outside the perimeter.
4. Brain and pod — visible whale profile, a connected brain callout and a small pod moving together.
5. Echolocation — directional click beam from the whale's head toward fish and squid; show the underwater sound-level reference.
6. Dive — overhead whale descending into darker water; animate the depth marker from the surface to 2,000 m.
7. Orca hunt — several orcas approach as a coordinated pack while the sperm-whale group holds a protective perimeter.

## Motion and transitions
- Add subject-specific swimming motion, tail beats, moving prey, drifting environmental particles and slow light movement.
- Cross-dissolve scene changes instead of fading to an empty background.
- Maintain a caption-safe band at the top and a consistent title safe area at the bottom.
- Keep scene compositions varied; avoid extended holds on a single static animal arrangement.

## Review findings — previous render
- The previous full render was technically valid (1080×1920, 30 fps, AAC stereo, 54.73 s; -16 LUFS integrated), but the aesthetic review found repeated narrow upright animal icons, limited subject motion, weak communication of directional echolocation and the coordinated hunt, and captions intruding on the sperm-whale head.
- The previous marguerite formation was oriented correctly but felt static and too small.
- The prior on-screen 230 dB figure omitted its underwater reference context; revised chip now includes it.
- Fixes in this round: more recognisable side profiles, stronger motion, clearer relative scale, dynamic pod formation, visible brain mass callout, directional sonar, depth progression, a larger multi-orca hunt composition and cross-dissolves.

## Validation
- Regenerate narration and word timings from the updated JSON config during the review workflow.
- Run `npm run check`, render representative frames across each scene and a contact sheet, then render the final MP4.
- Inspect actual rendered frames at scene boundaries and within scenes; verify the new duration, stream metadata and audio loudness before calling the result complete.
- Do not merge this branch or alter `main`.
