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


## Full visual audit and final correction (2026-12-13)

### Audit of the first full delivery
- Reconstructed and inspected a timeline contact sheet from the MP4 at three-second intervals, plus full-resolution stills at the opening, scale scene, marguerite, brain/pod, echolocation, dive and closing scene.
- The largest visual weaknesses were the repeated narrow top-down animal silhouettes, repetitive scene layouts, insufficiently clear orca-versus-whale scale, an omnidirectional-looking echolocation effect, and a final scene that did not communicate a coordinated pack.
- The science captions needed tighter context: dimensions are specified for a mature male; the 230 dB value is identified as an underwater level; the brain mass is shown as an approximate upper value.
- Kept the user-approved SVG visual direction and replaced the repeated vertical composition with distinct side-profile and overhead scenes, more visible motion, a directional sonar field, a depth scale, and a defensive-pack finale.

### Render reviews and final fix
- Review round 4: type-check, ten selected PNG renders, contact sheet, MP4 render, audio mastering, media probe and artifact upload all succeeded.
- Visual inspection of the full-resolution round-4 stills found one stale on-screen label: "A HUMAN-SIZED COMPARISON OF SCALE" even though the comparison animal was an orca.
- Replaced that text with "AN ORCA FOR SCALE" and triggered review round 5. The corrected label was confirmed in the new rendered still.
- Review round 5: `npm run check`, all ten stills, contact sheet, MP4 render, audio mastering/inspection, media probe, artifact collection and upload all succeeded.
- Final review artifact: `review-SpermWhaleExplainer-round-5`; Actions run [49137618786](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49137618786).

### Final export validation
- Duration: 51.90 seconds; narration generated as 50.48 seconds with 134 aligned words.
- Video: H.264, 1080×1920, 30 fps.
- Audio: AAC stereo, 48 kHz; integrated loudness -15.9 LUFS, LRA 2.2 LU.
- Measured final MP4 render time: 78.80 seconds.
- Final MP4 and contact sheet are provided from the round-5 artifact. No merge was performed; `main` remains unchanged.
