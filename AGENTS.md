# Video production rules

## Plan and composition
1. Before coding, write a per-scene plan stating the style (2D, 3D, or mixed) and whether the user chose it; name the technique and why, and plan story, palette, motion, sound, timing, and transitions.
2. Style follows the request. If the user asks for a flat/2D video, build it with SVG motion graphics. If they ask for 3D, use Three.js via `src/shared/three-scene.tsx`. If they ask for both, combine them (for example SVG graphics or titles over a 3D scene, or a 3D scene inside a flat layout). If they don’t specify, choose by content, and state the choice and why in the plan. Never switch to a different technique than the one requested; if you think the requested style is a poor fit, say so in the plan, then build what was asked. Generated images are optional.
3. Create a new Remotion composition under `src/compositions/<slug>/`, with substantial scene files in `scenes/`. Keep scene files focused. Preserve existing compositions when adding alternatives for comparison.
4. Every scene needs real camera or subject motion, multiple depth layers moving at different speeds, an animated code overlay, and a distinct composition. Use real transitions; avoid hard cuts caused by `Math.floor(frame / N)`.
5. Keep the main subject large and readable. For trains or vehicles, show visible motion through most of the video, at least about a quarter of frame width, and avoid edge-cropping beyond brief moments. Three.js geometry constraints apply only to 3D scenes.
6. Title/caption cards may last at most 2 seconds and must not overlap high-contrast scenery lines. Prefer short captions fading in/out over moving scenery.
7. For 2D/SVG scenes, define a palette of at most 6 colors once; use at least 3 layers moving at different speeds, soft gradients, shading and subtle grain instead of only flat fills, easing/spring and staggered timing on motion, and camera-like pans/zooms on a single “world” group. No static hold longer than about 2 seconds.
8. User references. If the user provides reference images or videos, or names a set in `reference/<name>/`, the plan lists for each reference what to BORROW (palette, composition, lighting, typography, camera movement, pacing, transitions) and what to IGNORE. Take the look, never copy characters, logos, branding, or footage.
9. A reference set lives in `reference/<name>/` with at most 6 frames (JPG or PNG, 1280 px wide max, ideally under 800 KB each) plus a `notes.md` (source, what to take, what to ignore, motion/pacing notes, and one line per frame describing what is actually visible). The existing frames directly in `reference/` are the default 3D set; leave them where they are.

## Review loop
10. Run `npm run check`. Render scene start, middle, end, and additional one-second samples for motion review. Open and inspect actual rendered PNGs/contact sheet before making visual claims.
11. Each round writes `out/review/<CompositionId>/<round>/problems.md` with the three worst aesthetic problems ranked by impact; list technical issues separately. Commit small PNG stills and that round's `problems.md` to `review-log/<CompositionId>/<round>/`. Do not create extra review docs such as `implementation.md`.
12. When a user reference set exists for the video, compare at least two of its frames instead of the default ones, and name concrete gaps against them in `problems.md`, stating which reference files were compared. Otherwise keep the current behavior (3D: default frames in `reference/`; 2D: the style target in the plan; mixed: both).
13. If problem #1 is the technique itself (flat, vector-like, illustrative, or lacking depth) and the user did not specify a style, the next round must change technique. If the user specified a style, fix problem #1 within that style. Each round must change code to address problem #1 or #2, then re-render and inspect the same coverage.
14. Motion check every round in `problems.md`: state the direction the subject faces and the direction it travels across the sampled frames; they must match (vehicles move nose-first). Compare at least two consecutive stills and confirm every moving subject faces its travel direction. If 3 or more consecutive one-second samples are nearly identical, list insufficient motion as an aesthetic problem. Never hold a static frame for more than about 2 seconds.
15. Complete at least two review/fix rounds. Never say output looks good unless you viewed its rendered frames.

## External tool lanes

Before adding or combining an external production tool (for example Manim, Blender, or image generation), follow [`docs/TOOL_LANES.md`](docs/TOOL_LANES.md). It documents the current lanes, the composition-local lane contract, CI constraints, review requirements, and known `review.yml` exceptions.

## Rendering and delivery
16. For review renders, edit `.github/review-render-trigger` on a `review/**` branch with `composition=<id>`, `frames=<comma-separated-frames>`, `round=<n>`, and `final=true|false`, then push the commit. The review workflow runs only when this file changes; it renders stills/contact sheet and, when final=true, MP4 plus measured elapsed time. Ordinary work commits should not touch the trigger file unless a render is requested.
17. Use `npm run still -- <id> <frames>`, `npm run sheet -- <id>`, and finally `npm run render -- <id>`. CI uses `--gl=swangle`.
18. Keep Three.js geometry low-poly and render-efficient in 3D scenes only. Report the measured final MP4 render time, not an estimate.
19. Never commit video files. For videos, extract evenly spaced frames and commit only those. After committing any reference image, read each file back from the repo and confirm its size and that it opens as an image; if it doesn't, re-upload it and don't claim success.

## Branch workflow
20. Work happens on `review/<slug>` branches created from `main`; merge to `main` by PR when approved.

## Three.js implementation standards

21. Follow `docs/THREEJS_GUIDE.md` before implementing 3D scenes. It adapts the supplied CloudAI-X Three.js skills to this repository's pinned runtime; those skills target r186, while the project currently uses Three.js r180. Do not copy WebGPU/TSL or later-version APIs without verifying compatibility.
22. Three.js scenes must be deterministic and Remotion-frame-driven. Use `useCurrentFrame()` / `useVideoConfig()` for camera, object and shader motion; do not start independent browser animation loops or accumulate real-time deltas.
23. Seed all procedural randomness. Use `BufferGeometry` for custom surfaces, consistent world-space height functions for terrain and props, vertex colors for controlled natural variation, and `InstancedMesh` or merged geometry for repeated details.
24. Build a deliberate visual hierarchy: foreground, midground, background, atmospheric depth, and a camera path that reveals the environment. Avoid flat placeholder surfaces, primitive repetition, and unmotivated high-frequency terrain normals.
25. Use PBR materials and a purposeful key/fill/ambient lighting setup. Set loaded color textures to `SRGBColorSpace`; keep data maps in their proper non-color space. Use shadows and post-processing selectively and only with APIs supported by the pinned WebGL stack.
26. A 3D environment is not considered a reusable system merely because one composition is procedural. Test techniques in a second, materially different environment before extracting abstractions; extract only components that prove reusable.
27. Narrated videos must use `WordCaptions` from `src/shared/captions/WordCaptions.tsx`, passing timed words, FPS, and a shared caption `presetId`; use the preset's group size unless the user asks for a different grouping.
28. Directional assets (animals, characters, vehicles) must be oriented with `AssetModel`'s scene-space `heading={[x,0,z]}` prop, never hand-typed Euler yaw angles. `heading` is resolved against the asset's catalogue `facing` vector; use `rotation` only for non-directional props. The importer derives facing from world-space head/tail skeleton bones when both exist; otherwise it records `+Z` with `facingSource: "gltf-convention"` and that convention is explicitly unverified.

## Caption styling system
28. The canonical reusable caption library is `src/shared/captions/caption-presets.json`. Its schema and validation live in `caption-preset-schema.ts`; the typed lookup and style resolver live in `caption-presets.ts`. Narrated videos must use the shared `WordCaptions` renderer so timing/highlighting behavior remains consistent.
29. For every natural-language caption-style request, inspect preset IDs, names, descriptions and tags before creating anything. Reuse the closest existing preset when it satisfies the request; do not create near-duplicates just because the user uses different wording.
30. For a small, composition-specific change to an existing preset, use `styleOverrides` on `WordCaptions`. Overrides are partial CSS properties for `container`, `activeWord` and/or `inactiveWord`; they affect only that composition and must not mutate the canonical JSON preset.
31. When a composition must not use a preset, supply complete `WordCaptionStyles` through `customStyles` and an explicit `groupSize`. Do not supply `presetId`; custom mode must not resolve the library default or inherit any preset properties. Do not combine `customStyles` with `presetId` or `styleOverrides`.
32. If no existing preset satisfies the requested visual style and the style should be reusable, create a new preset in `caption-presets.json`: use a unique lowercase kebab-case ID, a descriptive name, accurate description and discoverable tags; fill every required layout, typography and word-highlighting property; preserve all existing presets; validate with `npm run test:captions` and `npm run check`; then use its ID in the target composition. Prefer composition-local `styleOverrides` for small one-off changes and `customStyles` only when the user explicitly wants a preset-free composition.
33. When the user asks to change a reusable preset, edit that preset in the library. When they ask to change only one video's reusable look, duplicate the closest preset first and apply the duplicate to that composition so other videos are not changed. Do not create a new preset for a small temporary adjustment.
34. Do not silently change the library's `defaultPresetId`. Change it only when the user explicitly asks to change the default.
35. The browser editor is `tools/caption-preset-editor/index.html`. Run `python3 -m http.server 4173` from the repository root and open `http://localhost:4173/tools/caption-preset-editor/`. It supports live preview, edit, create, duplicate, delete, import and JSON export. Browser changes are local until exported JSON is copied back to `src/shared/captions/caption-presets.json` and committed.
36. Previously rendered videos are immutable. Updating a global preset affects future renders only; never imply that already-rendered MP4s have changed.


## Reusable procedural environments

The shared world engine is in `src/shared/world/`:
- `environment-world.ts` evaluates model-independent terrain height, density, and curved corridor fields from an `EnvironmentWorldFieldConfig`.
- `spatial-hash-2d.ts` provides neighbour lookup for deterministic placement and spacing checks.
- `environment-asset-types.ts` defines common model-instance and batch data contracts.
- `src/shared/three/environment/EnvironmentAssetBatch.tsx` renders repeated GLTF assets with instancing.

Keep environment-specific concerns inside their composition directory. Forest tree/understory sampling belongs in `forest-world.ts`; desert rock sampling belongs in `desert-world.ts`; village lot sampling belongs in `village-world.ts`. Model selection, species rules, vegetation palettes, and environment-specific validation also stay local. Do not expand `ForestConfig` or import forest placement code as the API for a different environment. The village prototype demonstrates modular building assembly from catalogue assets without changing the shared instance/batch contract. For interchangeable modules, compare catalogue bounds and pivot-transformed extents, derive small alignment offsets from transformed bounds, and test the transformed ground and top edges instead of assuming raw `sizeMeters` values are identical.

For a new procedural environment, configure the shared world fields, call `createEnvironmentWorldFields`, and implement a local seeded placement and asset-mapping module using the shared spatial hash and asset batch contract. Validate catalogue IDs against that composition's `assets.json`. Add deterministic tests for bounds, corridor clearance, spacing, seed independence, and asset-manifest membership. Test a second materially different environment before extracting any additional abstraction.
