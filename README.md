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

## Review branches and commit metadata

Create each task branch from `main` using the name `review/<slug>`. Push ordinary work commits to the review branch; the review workflow runs only when the commit message contains render metadata:

`composition=<id> frames=<comma-separated-frames> round=<n> final=<true|false>`

The metadata identifies the composition and frames to inspect, the review round, and whether to render a final MP4. Commits without `composition=` skip the review-render job. Once the work is approved, merge the review branch into `main` through a pull request.

## Rendering a validated scene recipe

The `SceneRecipe` Remotion composition is a single entry point for the three supported environments: `forest-valley`, `medieval-city` and `orbital-hangar`. It validates the supplied recipe and routes it to the matching environment adapter.

Create a JSON props file whose top-level shape is:

```json
{
  "recipe": {
    "schemaVersion": 1,
    "id": "forest-valley-establishing-flight",
    "title": "Forest Valley",
    "environment": {"domain": "natural", "profile": "forest-valley"},
    "timeline": {"fps": 30, "durationInFrames": 450},
    "output": {"width": 1920, "height": 1080},
    "cameraPath": {
      "positionPoints": [[18,14,28],[12,9,13],[5,6.8,-4],[-5,6.2,-23]],
      "lookAtPoints": [[0,2.5,-8],[0,2.2,-13],[0,2.8,-24],[0,4.5,-39]],
      "easing": "linear"
    }
  }
}
```

A planner/provider can return a constrained intermediate plan file containing the original prompt and the small plan object:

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

Assemble and render it:

```bash
npm run recipe:assemble -- ./prompt-plan.json ./recipe-props.json
npm run render -- SceneRecipe --props=./recipe-props.json
npm run still -- SceneRecipe 0,90,180 --props=./recipe-props.json
```

The assembler supplies canonical camera, timeline and output defaults for the selected profile, preserves the original prompt, validates the completed recipe and rejects unsupported or unknown plan fields. A camera-path override is optional. Seed overrides are not part of the plan format.

All three current adapters require 30 FPS, 450 frames and 1920×1080. Seed overrides are currently rejected by all adapters; environment defaults remain fixed.

## Connecting a model provider

The provider-neutral boundary lives in `src/shared/scene-recipe/planner.ts`. Create a planner with a provider function that accepts `systemPrompt`, `userPrompt` and the strict `responseSchema`, then returns an untrusted structured object:

```ts
import {createSceneRecipePlanner} from "./src/shared/scene-recipe/planner";

const planScene = createSceneRecipePlanner(async ({systemPrompt, userPrompt, responseSchema}) => {
  // Call your chosen model provider using structured output / JSON-schema mode.
  // Return the parsed object; do not execute or import anything from it.
  return providerResult;
});

const result = await planScene("A cinematic flight through a green mountain valley.");
if (result.success) {
  // result.recipe is validated and ready for the SceneRecipe composition.
}
```

The repository does not include a vendor SDK, API key or live provider adapter yet. The injected provider must enforce the supplied schema where supported; the application still validates every returned value locally and rejects unknown fields before rendering.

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
