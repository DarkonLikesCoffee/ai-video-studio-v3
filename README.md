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

## Three.js development

The project-specific Three.js implementation rules and version notes are in [`docs/THREEJS_GUIDE.md`](docs/THREEJS_GUIDE.md). The guide adapts the MIT-licensed [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) reference set to the current pinned stack (Three.js r180, React Three Fiber 9.8, Remotion 4). The upstream skills target Three.js r186, so examples must be checked for compatibility before use. Current compositions render with WebGL through Remotion; do not copy WebGPU/TSL-only examples into this runtime.

The approved procedural environment currently in `main` is `ProceduralForestValley`. It is a composition, not a general-purpose environment-generation framework; reusable abstractions should be extracted only after they prove useful across materially different scenes.
