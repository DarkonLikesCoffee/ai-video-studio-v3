# Sperm Whale Explainer — Production Plan

## Format and approach
- Composition: `SpermWhaleExplainer`
- Style: **2D SVG / Remotion**, explicitly chosen by the user; no Three.js or 3D assets.
- Canvas: 1080×1920, 30 fps. Duration is narration-led; target approximately 50–60 seconds after Kokoro word timing is known.
- Visual technique: original layered SVG illustrations (sperm whales, orcas, squid, fish, particles, light shafts and chips) animated in Remotion. Build large, readable silhouettes with soft gradients, restrained internal shading, subtle grain, three or more independently moving depth layers, and camera-like movement.
- Captions: reuse `src/shared/captions/WordCaptions.tsx`; place at top, large, active word bold white, inactive words grey.
- Audio: exact supplied English narration, Kokoro `af_heart`; original calm underwater ambient bed, using the repository's existing procedural audio workflow as a reference, but distinct from its workout music.
- Palette (maximum six core colors): midnight navy, deep ocean blue, blue-teal, whale slate, pale mist, warm pale-cyan highlight.

## Reference treatment
- Borrow: deep blue vertical gradient, soft rippled light, flat illustrated marine-animal silhouettes, top-down and side views, occasional data chips, calm pacing, darkening descent.
- Ignore: all reference artwork, poses, frame layouts, watermark/branding, typography placement where it conflicts with requested top captions, and all source wording. All animals and compositions are original.

## Mandatory art gate
Before scene production, render a 3-frame SVG style test:
1. Sperm whale top-down.
2. Orca top-down.
3. Marguerite defensive circle, heads inward and tails outward.
Inspect actual rendered PNGs beside reference frames. If animal silhouettes, shading, scale and readability are visibly too crude, stop and report exact transparent-PNG assets (filename, view, dimensions) needed. Do not proceed to full production until this gate passes.

## Scene plan
1. Hook — three orcas cross the blue water, then a close sperm-whale reveal; quick scale contrast.
2. Size — sperm whale shown vertically, orca for scale; animated `18 m` and `~50 tons` chips.
3. Defense — powerful tail detail, then whales rotate and converge into the marguerite formation; orcas remain outside the tail perimeter.
4. Brain/team — brain callout integrated into a whale silhouette; pod converges into coordinated formation.
5. Sound — expanding click rings from the head, fish scatter, squid reacts; `230 dB` chip.
6. Dive — whale descends as the light field darkens; depth counter to `2,000 m`, duration chip `1 hour+`.
7. Closing — orcas return at a respectful distance; group of sperm whales fills the closing composition.

## Narration and timing
Use exactly the user-provided narration, without paraphrase. Generate English Kokoro voice `af_heart` and use the generated alignment data for shared timed word captions. Set total composition duration to the generated narration duration, with brief visual lead-in/out only if timing allows.

## Motion, transitions and sound
- All scenes: moving camera/world group, layered parallax (light shafts, midwater haze, particles), subject motion, and a concise animated information overlay.
- Use eased/staggered entrances and transitions rather than frame-quantized hard cuts. No static hold over ~2 seconds.
- Ambient sound: original slow underwater pad, filtered airy movement, sparse soft bubbles/texture; no percussion-led workout groove. Duck gently under narration with `AudioSystem`.

## Review rounds
- Round 1: render start/middle/end and one-second samples across the full timeline; inspect the actual PNGs/contact sheet; write ranked aesthetic and technical findings to `out/review/SpermWhaleExplainer/1/problems.md`; commit small review stills and review notes under `review-log/SpermWhaleExplainer/1/`.
- Round 2: fix the highest-impact findings; render and inspect the same coverage; write `problems.md` and commit selected stills under `review-log/SpermWhaleExplainer/2/`.
- Final: run `npm run check`, create a final render trigger on this review branch with `final=true`, inspect final stills/contact sheet and MP4, verify stream metadata and audio, and report measured render time.
- Do not merge this branch or alter `main`. Do not commit MP4 files; provide the MP4 and contact sheet through workflow artifacts.

## Style-gate outcome (2026-12-13)
- The SVG style-test source and three composition wrappers were authored.
- The repo's mandated review workflow was invoked, but the renders did not reach a successful image artifact. The first run failed because the test ID was not registered in the production Remotion root; a subsequent correction was made, but no successful render result is available yet.
- Per the mandatory stop/go rule, full video production is paused. The artwork has not been declared to have passed visual comparison.
