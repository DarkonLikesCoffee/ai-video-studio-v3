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

### Render failures investigated
- Run [49123695648](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49123695648) was cancelled by the branch concurrency group after the next review-trigger push superseded it. Its logs show the style-test step was trying to render `SpermWhaleStyleTest`, but that ID was absent from the production `src/Root.tsx` registry. Remotion reported: `Could not find composition with ID SpermWhaleStyleTest`.
- Run [49123741560](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49123741560) failed at `npm run check`. The logged TypeScript errors were: duplicate declaration of `OrcaTopDown` (the SVG illustration component and the wrapper reused the same name); the composition component exposed required `AnimalProps` instead of a zero-prop Remotion component; and the references to `OrcaTopDown` were then type-checked as the wrong component.
- Fix: use one `SpermWhaleStyleTest` component with no required props; derive the whale/orca/marguerite panel from the current frame; rename the underlying orca SVG primitive to `OrcaIllustration`; register the style-test composition in the actual `src/Root.tsx` used by `src/index.ts`; remove the unused alternate Remotion root; and remove the duplicate workflow render step.
- Corrected run [49125534221](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49125534221) succeeded. `npm run check`, all three still renders (frames 0, 30 and 60), contact-sheet generation, artifact collection and upload all passed. Render artifact: `review-SpermWhaleStyleTest-round-1`.

### Visual comparison and decision
- Inspected the actual 1080×1920 rendered PNGs for the sperm whale, orca and marguerite against the uploaded reference ZIP's 720×1280 frames.
- The environment treatment (deep blue gradient, vertical light bands, soft ripples and particles) is directionally close to the reference.
- The animal artwork is not yet close enough: the sperm whale lacks a sufficiently distinctive blunt head/body profile and convincing fin/fluke anatomy; the orca is too narrow and geometric, with insufficient anatomical detail; the formation has too little visual scale and its repeated silhouettes remain schematic.
- **Decision: style gate does not pass. Stop full production here.** Do not generate narration/music, full scenes, review rounds or MP4 until the user adds the requested transparent PNG animal assets to `public/animals/`.
- The marguerite circle should be assembled and animated from repeated rotations of the top-down sperm-whale asset; a separate flattened formation image is not required.
- No merge, PR, or change to `main`.
