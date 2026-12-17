# AI Video Studio

A Remotion-based video studio. Videos are authored as code-first compositions in `src/compositions/<slug>/`, with shared components in `src/shared/`.

## Reference sets

User reference sets live in `reference/<name>/` and contain up to 6 JPG or PNG frames plus a `notes.md` describing what to borrow and ignore.
Keep frames at 1280 px wide max (ideally under 800 KB each); the existing images directly in `reference/` remain the default 3D references.
For videos, use evenly spaced extracted frames rather than committing video files.

## Uploading user reference sets

Create an issue titled `Reference set: <name>` and attach JPG, PNG, WebP, MP4, MOV, or WebM files. The issue author must be the repository owner. The workflow downloads the attachments, prepares up to six frames (images resized to 1280 px wide max; videos sampled at evenly spaced timestamps), verifies the committed images by reading them back from `main`, and commits `reference/<name>/` directly to `main`. Original videos are never committed.

Add optional notes as plain lines in the issue body:

- `TAKE: ...` — visual qualities to borrow.
- `IGNORE: ...` — elements to avoid.
- `MOTION: ...` — camera movement and pacing.
- `FRAME 1: ...` — factual description of the first prepared frame; repeat for each frame.

The workflow does not generate AI image descriptions. If a FRAME description is omitted, notes.md explicitly marks it for inspection. The set is available as soon as the workflow succeeds; the issue receives a link to the commit.

## npm scripts

- `npm run check` — run the TypeScript check.
- `npm run test:recipes` — validate the declarative scene-recipe contract with the built-in Node test runner.
- `npm run test:captions` — test caption timing, preset schema and preset rendering styles.
- `npm run still -- <id> <frames>` — render selected frames.
- `npm run sheet -- <id>` — create a contact sheet.
- `npm run render -- <id>` — render the composition to MP4.

## Review branches and render trigger

Create each task branch from `main` using the name `review/<slug>`. To request a review render, edit `.github/review-render-trigger` on that branch:

```text
composition=<id>
frames=<comma-separated-frames>
round=<n>
final=true
```

Push the commit that changes this file. The review workflow runs on `review/**` branches only when `.github/review-render-trigger` changes. It renders the selected stills and contact sheet; when `final=true`, it also renders and validates the MP4. Set `final=false` for a stills-only review. Ordinary code commits that do not change the trigger file do not start a review render. Once the work is approved, merge the review branch into `main` through a pull request.

## Caption presets

Caption appearance is stored independently from caption timing and word highlighting. The shared renderer in `src/shared/captions/WordCaptions.tsx` receives a `presetId`; visual properties and the default group size are resolved from `src/shared/captions/caption-presets.json`. This keeps the renderer reusable and makes the same designs available to every composition.

The starter library includes:

- `tiktok-karaoke` — bold short-form captions with yellow active-word highlighting.
- `documentary-ocean` — a translucent deep-blue panel with white and aqua-blue text.
- `fitness-lime` — the existing Biceps Routine appearance, preserved as a reusable preset.
- `minimal-white` — simple white subtitles without a panel.
- `editorial-serif` — a warm dark panel with restrained serif typography.

Use a preset in a composition:

```tsx
<WordCaptions
  words={narrationWords}
  fps={30}
  presetId="documentary-ocean"
/>
```

The preset supplies the default words-per-group value. A composition may pass `groupSize` when its timing/layout needs a different grouping.

For a small, one-video adjustment, keep the preset and add `styleOverrides`. Only the supplied CSS properties change; the original JSON preset and other compositions remain untouched:

```tsx
<WordCaptions
  words={narrationWords}
  fps={30}
  presetId="fitness-lime"
  styleOverrides={{
    container: {fontSize: 42, bottom: 160},
    activeWord: {color: "#70ff98"},
  }}
/>
```

For a composition that should not use any preset, provide a complete `WordCaptionStyles` object through `customStyles` and an explicit `groupSize`. Do not pass `presetId`; this mode does not resolve the default preset or read a preset's group size:

```tsx
import type {WordCaptionStyles} from "../../shared/captions/WordCaptions";

const customCaptionStyles: WordCaptionStyles = {
  container: {
    position: "absolute",
    bottom: 120,
    left: 48,
    right: 48,
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "0.25em",
    fontSize: 38,
    fontWeight: 700,
  },
  activeWord: {color: "#00ff88", fontWeight: 800},
  inactiveWord: {color: "#ffffff", fontWeight: 500},
};

<WordCaptions
  words={narrationWords}
  fps={30}
  groupSize={4}
  customStyles={customCaptionStyles}
/>
```

The `customStyles` mode is intentionally separate from preset mode: it requires its own grouping value and cannot be combined with `presetId` or `styleOverrides`. The deprecated `styles` prop remains temporarily for older review branches; new work should use `styleOverrides` or `customStyles`.

### Edit, duplicate and create presets

A browser-based editor is provided at `tools/caption-preset-editor/index.html`. From the repository root, start a static server:

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173/tools/caption-preset-editor/](http://localhost:4173/tools/caption-preset-editor/). The editor provides:

- Live vertical and landscape previews.
- Create, rename, duplicate and delete operations.
- Controls for placement, panel, borders, typography, word colours and highlighting.
- A default-preset selector.
- JSON import and export.

Browser edits are saved in that browser's local storage during the editing session. Export `caption-presets.json` and copy it over `src/shared/captions/caption-presets.json` to make the changes part of the repository. The editor cannot write repository files directly because browsers do not grant ordinary web pages unrestricted filesystem write access. Run `npm run test:captions` and `npm run check` before committing a changed library.

### Natural-language requests and automatic preset creation

When a caption style is requested in chat, the AI workflow checks names, descriptions and tags in the existing library first. If a preset matches, it reuses that ID. Otherwise, it creates a complete new JSON preset with a unique ID, adds searchable tags and applies that ID to the requested composition. When changing only one video's style, duplicate an existing preset so other compositions are not affected. The AI workflow is described in `AGENTS.md` and uses the same validated JSON library as the browser editor.

A preset edit affects future renders only. Previously rendered MP4s do not change unless they are rendered again.

## Rendering a validated scene recipe

The `SceneRecipe` Remotion composition is a single entry point for the three supported environments: `forest-valley`, `medieval-city` and `orbital-hangar`. It validates the supplied recipe and routes it to the matching environment adapter.

Create a JSON props file whose top-level shape is `{"recipe": { ... }}`, using the version-1 recipe contract and one supported environment profile. Render it with:

```bash
npm run render -- SceneRecipe --props=./path/to/recipe-props.json
npm run still -- SceneRecipe 0,90,180 --props=./path/to/recipe-props.json
```

All three current adapters require 30 FPS, 450 frames and 1920×1080. Camera-path overrides are supported. Seed overrides are currently rejected; environment defaults remain fixed. The optional `prompt` property is metadata only: natural-language prompt interpretation is a separate planning step.

## Prompt-plan assembly and model integration

A structured plan can be converted into a complete, validated recipe:

```json
{
  "prompt": "A slow cinematic approach through a medieval market street toward a cathedral square.",
  "plan": {
    "schemaVersion": 1,
    "title": "Medieval Cathedral Approach",
    "environment": {"domain": "architectural", "profile": "medieval-city"}
  }
}
```

Assemble and render:

```bash
npm run recipe:assemble -- ./prompt-plan.json ./recipe-props.json
npm run render -- SceneRecipe --props=./recipe-props.json
```

The assembler supplies canonical timeline, output and camera defaults, preserves the original prompt, and rejects unknown fields. The provider-neutral planner in `src/shared/scene-recipe/planner.ts` accepts an injected model-provider function and validates its untrusted structured response. No vendor SDK, API key, external request or live model provider is included yet; connecting one is a separate integration.

## Audio and narration

Compositions can use the shared `AudioSystem` from `src/shared/audio/AudioSystem.tsx`.
It supports one narration track, one music track, independent volume levels, simple
fade-in/fade-out, and optional music ducking driven by Kokoro word timings.

The current sample narration is configured in `production/narration.json`; edit its
text, language, voice, or speed to change the DawnBalloon voice-over. The
`production/narration.example.json` file is a template. The review workflow only
generates this narration when rendering `DawnBalloon`, so unrelated compositions do
not spend time downloading or running Kokoro.

For local generation, install `requirements-tts.txt` and run:

```bash
python scripts/generate-narration.py --config production/narration.json --project-dir . --model-dir ~/.cache/ai-video-studio/kokoro-v1.0
```

Supported initial settings: Spanish (`es`: `ef_dora`, `em_alex`, `em_santa`)
and US English (`en-us`: `af_heart`, `af_sarah`). Speed must be between 0.5 and 1.5.
The generated WAV is ignored by Git; the final rendered MP4 contains the audio.
When a composition has audio, final review renders are mastered to -16 LUFS / -1.5 dBTP
and inspected. Silent compositions are allowed and skip audio mastering.

## Water system review

The `LakesideWaterV1` review composition is a four-frame, same-camera comparison of the shared water surface material settings:

1. Crystal-clear: pale cyan tint, low roughness, partial opacity.
2. Deep lake: dark blue tint, low roughness and a more reflective finish.
3. Swamp: muted olive tint, high roughness and an almost opaque surface.
4. Ocean: saturated blue-teal tint with a moderately smooth finish.

This is a material study using the current still-water renderer. It does not yet simulate waves, foam, currents, refraction, underwater absorption, or physically based shallow/deep colour transitions. The water body geometry, shoreline, camera and environment remain fixed so the four surface looks can be compared directly.

## Three.js development

The project-specific Three.js implementation rules and version notes are in [`docs/THREEJS_GUIDE.md`](docs/THREEJS_GUIDE.md). The guide adapts the MIT-licensed [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) reference set to the current pinned stack (Three.js r180, React Three Fiber 9.8, Remotion 4). The upstream skills target Three.js r186, so examples must be checked for compatibility before use. Current compositions render with WebGL through Remotion; do not copy WebGPU/TSL-only examples into this runtime.

The repository now has a shared procedural-environment foundation, demonstrated by two materially different natural environments: `ForestEnvironmentV1` and `DesertEnvironmentV1`, plus a specialised village implementation. Shared modules provide model-independent terrain/density/corridor fields, deterministic scatter placement, a common configuration envelope and validation, 2D spatial hashing, asset-instance data contracts, and an instanced GLTF batch renderer. Environment-specific asset selection, palettes, presentation, and specialised building-lot placement remain inside each composition.

See [`src/shared/world/README.md`](src/shared/world/README.md) for the module boundaries and extension rules. Forest and desert generation tests run with:

```bash
npm run test:forest
```

This is a reusable foundation, not a prompt-to-world generator. A new environment still needs its own config, deterministic placement rules, asset manifest, validation, and review render.
