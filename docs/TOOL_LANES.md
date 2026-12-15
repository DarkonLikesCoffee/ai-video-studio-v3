# External tool lanes

This document defines the contract for adding an external production tool and composing its output with the repository's existing media systems. A lane is a producer plus its generated artifact, provenance manifest, and small Remotion adapter. Lanes are independent: a composition can combine several in one timeline.

## Existing lanes today

These are descriptions of the current implementation, not claims that every lane already follows the new contract.

| Lane | Current input and producer | Current output / consumer | Current adapter and limits |
|---|---|---|---|
| **Narration — Kokoro** | JSON narration settings currently live in `production/narration.json` and `production/narration/<CompositionId>.json`. `scripts/generate-narration.py` runs Kokoro ONNX, using pinned model/voice files with SHA-256 checks. | A WAV under `public/audio/` plus a generated TypeScript word-alignment module under `src/generated/`. The alignment contains timed words and speech intervals. | `AudioSystem` plays the WAV; `WordCaptions` consumes the timings separately. The current generator accepts 1–6000 characters, English-US or Spanish, approved voices, and speed 0.5–1.5. It runs on CPU; model downloads are cached by CI. Generation/alignment adds CI time, and the repository does not currently record a checksum manifest for the generated WAV/alignment pair. Review audio playback and caption timing alongside rendered stills; stills alone cannot validate narration. Do not use this lane for dialogue that requires expressive acting, speaker turns, or precise emotional performance beyond the supported voice controls. |
| **Shared captions** | Timed words (currently generated alongside Kokoro narration, or supplied as timed data) plus a shared preset ID or explicit custom styles. Presets live in `src/shared/captions/caption-presets.json`. | Caption layout is rendered at frame time; no separate video file is generated. | `WordCaptions` is the shared Remotion wrapper. It highlights the active word and supports group sizing, preset styles, and local overrides. Runtime cost is low relative to media generation. Review consecutive stills around word changes, pauses, and narration boundaries; inspect actual timing, not just one still. Do not create a new preset for a one-off style tweak, or use this lane for text that is not intended to be synchronized to speech. |
| **Music** | The current generated example is `scripts/generate-biceps-bed.py`, invoked by the review workflow for its workout composition. It creates an original procedural bed using NumPy and a fixed random seed. | A WAV at `public/audio/biceps-routine-bed.wav`. | `AudioSystem` mixes one music track with one narration track and can duck music under speech. The current generator defaults to 32 seconds and 44.1 kHz stereo. It is CPU work, but still adds generation time and WAV storage. Review the full audio mix and listen for clipping, loops, and masking; stills cannot validate sound. Do not use a music bed when silence, natural sound, or licensed source audio is the intended design. |
| **Asset library — GLB/GLTF** | A composition-local `assets.json` lists catalogue IDs. `src/shared/assets/catalogue.json` and pack indexes carry source URLs, file hashes, sizes, model paths, and licence metadata. | Verified model files are materialized under `public/assets/<pack>/`; the ensure script downloads only selected assets and reuses valid cached files. | `AssetModel` loads a catalogue model and its animation in Three.js. Directional assets use `heading`, resolved against catalogue facing metadata. Downloads and 3D rendering cost CI time; pack/cache size is the main storage cost. The importer validates SHA-256 and approved CC0 metadata. Review representative stills, including consecutive motion frames and the subject's facing direction. Do not use a library asset if its licence is unknown/unapproved, its visual style conflicts with the brief, or a suitable asset cannot be verified. |
| **Quaternius modular characters** | A character configuration selects head/body/legs/feet, optional accessories, colors, and animation from the Quaternius catalog. The current ensure script detects provider imports in composition source rather than reading a lane manifest. | Pinned GLBs are downloaded into `public/characters/quaternius`. The current provider downloads 21 models (about 35 MiB) on first setup; later runs reuse them. | `QuaterniusCharacter` assembles the outfit and drives its animation from the Remotion frame. Assets are CC0 1.0 per the provider README. First-use download and multi-model loading add setup/render cost. Review character proportions, outfit seams, animation, facing, and consecutive frames. Do not use this lane for a unique hero design, a required non-supported outfit/animation, or a character that needs a different art style. |
| **Remotion-native SVG** | SVG markup, paths, shapes, filters, and typography are authored directly in composition React/TSX. | Vector elements are rendered as part of the Remotion frame; there is no separate generated media file or external tool manifest today. | The composition's React component is the wrapper. SVG is resolution-independent and usually inexpensive, but complex filters, huge path counts, and per-frame path calculations can increase render time. Review stills at final output size and across motion samples. Do not use SVG for complex organic 3D geometry, physically convincing depth, or imagery that would require an excessive amount of hand-authored vector detail. |
| **Remotion-native Three.js** | Three.js scene code and deterministic scene parameters are authored in composition files, following `docs/THREEJS_GUIDE.md`. | The scene is rendered frame-by-frame by Remotion's ThreeCanvas/WebGL stack; reusable scene helpers live in `src/shared/three-scene.tsx`. | `ThreeScene` / `ThreeCanvas` is the scene wrapper; `AssetModel` can add catalogue GLBs. This is the most render-intensive native lane. GitHub Actions uses Ubuntu and software WebGL via `--gl=swangle`; **CI has no GPU**. Keep geometry, textures, lights, and post-processing modest. Review start/middle/end and motion stills/contact sheets in CI. Do not use this lane when the required effect depends on GPU-only features, unsupported WebGPU APIs, or a render cost that cannot fit the CI budget. |

### Current-state caveats

- The narration configs and generated outputs are not currently located in each composition's own folder, and the generated WAV/alignment do not have a shared artifact manifest.
- The music bed is currently a composition-specific workflow step, not a general music lane with a composition-local manifest.
- The GLB library already has a composition-local `assets.json` and integrity/licence metadata, but that manifest is asset-specific rather than a general lane declaration.
- Quaternius asset selection is currently inferred by scanning composition source imports; it does not yet use a composition lane manifest.
- Captions, SVG, and native Three.js are rendered directly by Remotion and therefore do not currently produce separate generated media artifacts.

## Contract for every lane

A new lane must be composable with other lanes. It must not require a bespoke workflow branch keyed to a composition name.

### 1. Composition-local input

Every composition declares the lane and its inputs in its own folder. Use a machine-readable manifest such as:

```text
src/compositions/<slug>/
  lanes.json
  <lane>/                 # source config, scene source, or tool input
```

The exact schema can evolve, but each declaration must identify the lane ID, input path(s), producer/adapter version, and requested output(s). Inputs must be checked into the repository or otherwise explicitly versioned. A workflow must be able to discover requirements by reading this manifest, not by recognizing a composition ID or searching arbitrary source imports.

### 2. Known generated output and provenance manifest

Write outputs to a predictable, lane-specific generated directory, for example:

```text
public/generated/<composition-slug>/<lane-id>/
  output.<ext>
  manifest.json
```

The manifest is required for every output and records at least:

- `type`: media kind and format (for example `video/mp4`, `image/png`, `audio/wav`, or a model format).
- `durationSeconds`: media duration; use `null` for still images or non-timed assets.
- `fps`: frame rate when applicable; otherwise `null`.
- `width` and `height`: pixel dimensions when applicable; otherwise `null`.
- `sizeBytes`: exact file size.
- `sha256`: checksum of the exact output bytes.
- `source`: tool/provider, version, source URL or source asset ID, and the composition-local input reference.
- `licence`: licence name and URL, or an explicit statement that the output is original and the tool's terms/source are recorded. Never leave provenance ambiguous.

A consumer verifies the checksum before use. Do not rely on a filename or cache key as proof of artifact identity. Keep generated outputs isolated by composition and lane so two tools cannot overwrite each other's files.

### 3. Tiny Remotion wrapper

Each lane provides a small, predictable Remotion adapter that accepts the generated output and places it on the timeline. Examples:

- video/image: a wrapper around Remotion `Video`, `Img`, or `Sequence`;
- audio: a wrapper around `Audio` or the shared `AudioSystem`;
- 3D model: a wrapper around `AssetModel` or the Quaternius provider;
- rendered animation: a wrapper around the generated clip, not custom tool logic embedded in the final composition.

The composition should orchestrate timing, transitions, layout, and mixing. It should not contain a second implementation of the external tool.

### 4. Cost, limits, review, and non-use criteria

Every lane's documentation and manifest/schema must make its practical constraints explicit:

- **CI time:** setup/download time, generation time, render time, timeout risk, and whether caching helps.
- **Size:** expected and maximum output size, texture/model/audio footprint, and artifact-retention implications.
- **Determinism:** exact tool/version/settings and random seed where available.
- **Review:** which still frames to render, what motion or visual properties to inspect, and what cannot be validated from stills (especially audio).
- **Do not use when:** clear quality, licence, technical, cost, or brief-related conditions make the lane inappropriate.

The current review job has a 45-minute timeout. Treat that as a hard ceiling, not a target. Add a conservative per-lane budget so the combined workflow leaves time for install, type checks, validation, and still rendering.

### 5. Composition-driven CI; no composition names in review.yml

`.github/workflows/review.yml` must never mention individual composition names. It must not contain conditions, shell branches, special output paths, or special render steps for a named composition.

The workflow should:
1. Read the selected composition's lane manifest from its own folder.
2. Resolve the declared lane IDs to reusable setup/generation/validation actions or scripts.
3. Generate or restore only the declared lanes.
4. verify every output manifest and SHA-256.
5. Run the normal type-check, still render, contact-sheet, and optional final-render path.

Adding a composition that uses a lane must require a composition-local manifest/configuration and Remotion wrapper usage, not editing `review.yml`. Adding a new lane may require a generic lane adapter/runner, but must not add composition-specific branches to the workflow.

### Secrets, non-determinism, and CI hardware

- **API keys:** a tool that calls a paid or authenticated API must read its key from a named GitHub Actions Secret. Only the repository owner can add or rotate repository secrets in GitHub Settings; an agent must not claim to have created or accessed a secret. Document the required secret name and setup steps, and fail clearly when it is absent. Never put keys in source, manifests, prompts, logs, or generated artifacts.
- **Non-deterministic generation:** image generation, stochastic video generation, hosted model outputs, and other non-repeatable results must be materialized once, saved as generated output, and accompanied by a SHA-256 manifest. Re-renders must verify and reuse those exact bytes rather than silently asking the model/tool to generate again. If regeneration is requested, treat it as a new artifact with a new checksum and provenance record.
- **No GPU in CI:** GitHub Actions currently runs on `ubuntu-latest` with software WebGL (`--gl=swangle`). Assume CPU-only execution. A lane must either work within CPU/time limits or generate its output elsewhere and provide a pinned, checksummed artifact for CI to consume. Do not design a lane that silently depends on CUDA, a local GPU, or an interactive desktop.

## Current violations of rule 5 (inventory only; not fixed)

The current `.github/workflows/review.yml` contains these composition-specific references:

- **DawnBalloon**: lines 42, 47, 53, and 56 gate Kokoro setup/cache/dependency installation/narration generation on this composition name; line 60 has a shell branch selecting its special config and output paths.
- **BicepsRoutine**: line 77 gates music-bed generation on this composition name.
- **TinyTown**: lines 100–101 gate a special camera-angle render step on this composition name; line 106 hard-codes `TinyTownFrontView`, `TinyTownSideView`, and `TinyTownElevatedView`.

These are the only explicit composition-name references found in the current `review.yml` during this documentation pass. This section is an inventory only; no workflow changes were made.

## Worked example — proposed composition, not implemented

This is an illustration of how several lanes could coexist in one vertical 9:16 video. **None of this Manim lane or example composition is implemented by this document.**

A composition folder might contain:

```text
src/compositions/forest-facts/
  lanes.json
  narration/config.json
  manim/forest-growth.py
  assets.json
  scenes/ForestFacts.tsx
```

Its lane manifest declares:
- `manim`: render a short explanatory 2D growth/diagram clip from the checked-in Python scene source;
- `asset-library`: use a licensed, checksummed Quaternius/GLB character from the catalogue;
- `kokoro`: generate the narration WAV and word timing from the local narration config;
- `captions`: use the generated timed words with a shared `WordCaptions` preset.

A possible timeline at 30 fps:

1. **0–3 s:** Manim establishes the forest-growth diagram. Its wrapper displays the generated clip in the upper portion of the vertical frame.
2. **3–12 s:** The GLB character walks into the lower scene area using `AssetModel` and an explicit `heading`; the Manim diagram remains as a picture-in-picture explainer.
3. **0–15 s:** Kokoro narration plays through the audio wrapper. The output WAV and alignment file are pinned by the lane manifest and checksums.
4. **0–15 s:** `WordCaptions` displays the aligned words using a shared preset; music, if separately declared, is mixed and ducked under narration.
5. The composition handles the vertical layout, scene transitions, timing, and shared caption layer. CI verifies all manifests and hashes, then renders representative stills at the opening, overlap, transition, and ending. Reviewers inspect the Manim clip's legibility, the character's facing/motion, and caption alignment across consecutive frames.

Manim is appropriate here because the forest-growth diagram is a precise explanatory graphic. It would not be the right lane for a physically realistic forest or a character animation better handled by the existing 3D/asset lanes.

## New-lane checklist

- [ ] Define a stable lane ID, purpose, supported formats, and explicit non-use criteria.
- [ ] Put every composition's source/configuration and lane declaration in that composition's own folder.
- [ ] Declare the lane in the composition-local `lanes.json`; do not add composition-name logic to `review.yml`.
- [ ] Pin the tool/provider version, dependencies, settings, and random seeds where supported.
- [ ] Record licence/source provenance and any required GitHub Secret name; obtain API keys only through repository-owner-managed Secrets.
- [ ] Write outputs to a known generated folder and emit a manifest with type, duration/fps/dimensions, byte size, SHA-256, source, and licence.
- [ ] Verify checksums before consumption; save non-deterministic outputs so later renders reuse identical bytes.
- [ ] Implement a tiny Remotion wrapper with a narrow, documented prop interface.
- [ ] State CI time and output-size budgets; confirm the lane works without a GPU or clearly generate artifacts outside CI.
- [ ] Add validation for missing outputs, malformed manifests, checksum mismatch, unsupported formats, and missing secrets.
- [ ] Render opening, middle, ending, and transition/overlap stills; inspect consecutive frames and motion direction. Listen to audio outputs separately.
- [ ] Test the lane combined with at least one existing lane, not only in isolation.
- [ ] Document what the lane cannot validate from stills and what would make it the wrong tool for a brief.
