# 3D Environment System — Architecture Specification

**Status:** Proposed architecture, documentation only  
**Scope:** AI Video Studio v3, Three.js / React Three Fiber / Remotion environment generation  
**Baseline:** Three.js 0.180, React Three Fiber 9.8, Remotion 4, WebGL  
**Evidence reviewed:** `ProceduralForestValley` on `main`; `MedievalCity` on `review/medieval-city-environment` (PR #24)

---

## 1. Purpose

Move AI Video Studio from hand-authoring each procedural 3D composition as a largely self-contained implementation toward a reliable system of reusable environment capabilities.

The immediate objective is **not** to create a universal procedural engine or to refactor the finished benchmark compositions. It is to define stable boundaries between:

1. the rendering/runtime foundation;
2. reusable procedural and cinematic capabilities;
3. environment-specific composition logic; and
4. the future prompt-to-scene layer.

The system must preserve the code-first Remotion workflow and its deterministic rendering requirements.

### Success criteria

The architecture is successful when:

- a composition can combine capabilities without reimplementing their underlying mechanics;
- procedural output is repeatable for a given seed and configuration;
- camera, object and shader animation is reproducible for any requested frame;
- environment-specific rules remain explicit rather than being hidden in a generic abstraction;
- shared capabilities are validated in materially different scenes before being treated as reusable;
- rendering cost and visual quality can be measured and reviewed;
- a future prompt interpreter can produce a validated scene description using supported capabilities, without generating arbitrary executable code.

## 2. Evidence and current-state audit

### 2.1 ProceduralForestValley

Primary implementation: `src/compositions/procedural-forest-valley/scenes/ForestValleyWorld.tsx`.

The scene contains a procedural height field, a custom riverbed and multi-lane water surface, terrain-conforming irregular mountain meshes, seeded placement, instanced trees, instanced grass and flowers, rocks, clouds, lighting, fog, a sun and a spline camera flight.

Notable implementation details:

- `terrainHeight(x, z)` is the shared world-space height calculation used by the ground and placed natural features.
- The scene has a seeded pseudo-random generator and separate seeds for trees, ground details, mountains, rocks and clouds.
- Repeated tree, grass and flower geometry is populated through `InstancedMesh`.
- Terrain and river surfaces are authored with geometry and vertex colours.
- Camera and look-target paths use `CatmullRomCurve3`, with progress derived from the Remotion frame.

The review history is useful evidence of practical failure modes: the mountain silhouette and camera clearance required several iterations; terrain normals created dark bands; and the river initially read as a flat ribbon. Round 8 addressed the terrain shading and water treatment.

**Assessment:** strongest evidence for natural terrain, vegetation, water, seeded placement and instancing. These systems are still authored specifically for this valley; they are not yet configurable general-purpose generators.

### 2.2 MedievalCity

Primary implementation: `src/compositions/medieval-city/MedievalCity.tsx` on `review/medieval-city-environment` (PR #24).

The scene contains seeded house placement and four house archetypes, procedural roofs and pointed arches, custom cathedral geometry, procedural DataTexture material pairs, instanced cobblestones, a fountain, a procedural sky shader, a sun-glow effect, a custom lighting setup, frame-driven banners and awnings, and a spline camera move.

Notable implementation details:

- `makeHouses()` creates deterministic building records with dimensions, palette choices, seeds and archetypes.
- `House`, `Cathedral`, `Fountain` and related components build architecture from reusable pieces inside this composition.
- `createSurfacePair()` generates albedo and bump DataTextures for masonry, plaster, roofing and cobbles.
- `Street` batches cobblestones into an `InstancedMesh`.
- The sky shader derives its time uniform from `useCurrentFrame()`.
- The camera path and look path are explicit Catmull-Rom curves, with smoothstep easing applied to path progress.

The 21-round review history documents useful lessons about architecture readability, material scale, paving density, lighting balance, atmosphere and camera framing.

**Assessment:** strongest evidence for architectural composition, building archetypes, procedural surface materials, dense urban placement and cinematic urban reveals. The building generator and city layout remain composition-specific.

### 2.3 OrbitalHangar

Primary implementation: `src/compositions/orbital-hangar/scenes/HangarWorld.tsx` on `review/orbital-hangar` (PR #28).

The scene is an enclosed orbital maintenance bay built with Three.js r180/WebGL. It contains a large cargo shuttle, repeated structural ribs and wall panels, emissive floor and wall strips, a segmented blast door, two articulated service arms, an overhead gantry, atmospheric fog and an animated diagnostic HUD.

Notable implementation details:

- Repeated structural elements are batched into `InstancedMesh` objects using a composition-local batch builder.
- The shuttle and industrial machinery are authored as environment-specific geometry, not as generic asset or building generators.
- Shuttle hover, service-arm movement, crane travel, warning beacons, HUD telemetry and camera motion are derived from the Remotion frame.
- The camera consumes the shared `createCameraPath` / `evaluateCameraPath` API from PR #27.
- Three visual review rounds were completed; the seven selected 1920×1080 checkpoints and contact sheet passed on round 3. The final 15-second MP4 render succeeded in workflow run 367; the encoded H.264 file is 1920×1080 at 30 fps, 450 frames, and took 313.77 seconds to render.

**Assessment:** adds evidence for enclosed hard-surface environments, modular structural repetition, emissive interior lighting, machinery animation and vehicle-focused camera movement. It does not validate natural surface sampling or urban building-layout generation. Hangar structure and vehicle design remain local to this composition.

### 2.4 Shared patterns and current separation

The three benchmark environments use seeded randomness, generated geometry, materials, lighting and frame-driven motion in different ways. Forest Valley and Medieval City provide the evidence for the initial random and camera-path extractions; OrbitalHangar now tests the camera contract in a third, enclosed environment. This repetition still does not justify one universal generator.

The implementations solve distinct domain problems:

- Forest Valley generates outdoor terrain, water and surface-following vegetation.
- Medieval City generates an exterior street, building archetypes, façades and urban placement.
- OrbitalHangar assembles an enclosed industrial structure, cargo vehicle and moving maintenance machinery.
- Forest Valley's vertex-colour approach and Medieval City's DataTexture material approach serve different surface needs; OrbitalHangar primarily uses metallic and emissive hard-surface materials.
- Natural vegetation distribution, urban building placement and modular hangar structure require different constraints and spatial rules.

The current shared Three.js scene wrapper introduced with PR #24 is a useful starting point, but scene setup and camera ownership need a clearer contract. A scene should have one authoritative camera controller. Generic canvas, background, fog and optional lighting setup should not silently compete with a composition-specific camera path.

## 3. Architectural principles

1. **Composition-first, abstraction-second.** Keep authored compositions readable. Extract only a capability with a demonstrated second use or a clearly testable independent contract.
2. **Domain-specific generators remain domain-specific.** Terrain, vegetation, buildings and water should have separate models and constraints.
3. **Determinism is a runtime contract.** All procedural randomness is seeded. Animation derives from the requested Remotion frame, never elapsed wall-clock time.
4. **Separate data generation from rendering.** Prefer pure functions that produce typed geometry inputs, placement records or configuration; React Three Fiber components render those results.
5. **Explicit coordinate and sampling contracts.** Features that sit on a surface must use the same coordinate transforms and surface sampler as that surface.
6. **Performance is designed in.** Use instancing, merged geometry, shared materials and bounded detail. Measure real render cost before changing visual quality.
7. **One owner per responsibility.** In particular, camera motion, resource disposal and scene-level lighting must have clear ownership.
8. **Stay within the pinned runtime.** Current target is Three.js r180 with WebGL through Remotion. WebGPU/TSL-only APIs are out of scope unless the renderer/runtime is deliberately upgraded and separately reviewed.
9. **Do not refactor working benchmarks just to make them look generic.** Existing compositions remain visual regression examples and should continue to render.

## 4. Target architecture

The system is divided into four layers. The first three are the immediate architecture concern; the fourth is a later product capability.

### Layer 1 — Rendering and timeline foundation

Responsibilities:

- create and configure the Remotion-compatible Three.js canvas;
- establish renderer, camera defaults, background and fog;
- expose explicit lighting configuration or named lighting presets;
- provide frame and video configuration to deterministic animation;
- establish resource ownership and disposal conventions;
- enforce compatibility with the pinned WebGL stack.

Proposed boundary:

- A scene shell owns the canvas and global renderer-facing configuration.
- Camera motion is opt-in and supplied by exactly one camera controller per scene.
- The shell must not also move a camera that a child composition controller is moving.
- Lighting should be configurable; a default rig may exist, but compositions must be able to replace or disable it predictably.

This layer should remain small. It is not a place for terrain, buildings, vegetation or scene-specific layout.

### Layer 2 — Reusable core utilities

Candidate utilities:

| Utility | Responsibility | Reuse evidence |
|---|---|---|
| Seeded random | Deterministic random values and seed derivation | Forest Valley and Medieval City share the original pattern; PR #26 extracts the utility and Forest Valley consumes it |
| Placement helpers | Deterministic sampling, transforms and placement records | All three use placements, but their constraints and data models differ |
| Geometry helpers | Common buffer-geometry setup, bounds and mesh batching | All three use Three.js geometry; algorithms remain domain-specific |
| Instancing helpers | Populate and update repeated instances efficiently | All three use instancing, but creation and ownership patterns differ |
| Material helpers | Texture creation, colour-space conventions and resource ownership | Three distinct material treatments: vertex colours, DataTextures, and metallic/emissive PBR |
| Camera path utilities | Frame-to-path progress, easing and look-target evaluation | All three consume the shared evaluator from PR #27 |
| Frame animation helpers | Map frame/time to deterministic motion values | All three use frame-derived motion; no separate shared helper yet |

These helpers should stay low-level. They should not know what a medieval house, pine tree, river or mountain is.

### Layer 3 — Environment capabilities

Capabilities are domain modules with their own typed inputs and outputs. A composition chooses and configures them.

**Natural environment capabilities**

- terrain surface generation and height/normal sampling;
- vegetation distribution and vegetation renderers;
- rocks, boulders and other ground-detail placement;
- watercourse, shoreline and water-surface generation;
- natural atmospheric elements such as clouds and distance fog.

**Architectural environment capabilities**

- building footprint and placement rules;
- building archetypes and configurable architectural parts;
- roof, window, door and façade generators;
- road, plaza and paving layout;
- procedural masonry, plaster, roofing and paving materials;
- urban props and landmarks.

**Cross-environment cinematic capabilities**

- camera path and look-target definitions;
- lighting presets and light-rig configuration;
- atmospheric and sky effects;
- frame-driven environmental animation.

A capability becomes shared only when its API is stable and its use in a second materially different composition has been demonstrated. A shared module can expose a common mechanism while retaining domain-specific configuration.

### Layer 4 — Prompt-to-scene orchestration (future)

The first typed configuration boundary is prototyped in PR #29 (`src/shared/scene-recipe/`), and the first environment adapter is in PR #30. OrbitalHangar consumes a validated recipe camera path; this is not yet a prompt interpreter or generalized scene composer.

Long-term flow:

1. interpret a natural-language request;
2. create a typed, validated scene description;
3. select only supported environment capabilities;
4. configure environment, assets, camera, lighting and motion;
5. compose the selected capabilities into a Remotion composition;
6. attach narration, music and sound effects when requested;
7. render and run the existing visual/technical quality gates.

The prompt layer should produce declarative configuration, not arbitrary TypeScript or unrestricted executable code. Unknown or unsupported requirements should be surfaced rather than silently approximated.

## 5. Proposed capability contracts

The following contracts record both implemented APIs and future boundaries. Each subsection states its current status; do not implement conceptual contracts wholesale before a real consumer requires them.

### 5.1 Deterministic generation context

Every procedural capability should receive an explicit context rather than reaching into global randomness.

```ts
type GenerationContext = {
  seed: number;
};
```

A capability may derive stable sub-seeds from the context and a named purpose (for example, `"trees"`, `"rocks"` or `"buildings"`). Adding a new feature should not unpredictably reshuffle unrelated placement.

### 5.2 Surface sampling

Any generated feature that must rest on a surface should consume the same surface sampler used to create that surface.

```ts
type SurfaceSample = {
  height: number;
  normal: [number, number, number];
};

type SurfaceSampler = {
  sample(x: number, z: number): SurfaceSample;
};
```

A terrain capability can expose a sampler alongside its renderable geometry. Vegetation, rocks, river banks and other dependent features can use it without duplicating terrain equations.

### 5.3 Placement data

Placement generation should be separable from mesh rendering.

```ts
type Placement = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  variant?: string;
};
```

Domain-specific generators should produce placement records after applying their own masks and constraints. A forest distribution, a city-block layout and an industrial structural kit should not be forced into the same generator merely because all place objects in 3D space.

### 5.4 Camera definition

A camera path should be described as data/configuration and evaluated using the current Remotion frame.

```ts
type CameraPathDefinition = {
  positionPoints: Array<[number, number, number]>;
  lookAtPoints: Array<[number, number, number]>;
  easing: "linear" | "smoothstep";
};
```

The implementation should validate point counts and duration, clamp progress, and update the camera deterministically. Each scene must select one camera controller.

The first shared implementation is in `src/shared/three/core/camera-path.ts`. It exposes `createCameraPath` and `evaluateCameraPath` as a pure frame-to-pose API: it returns a position and look target but never writes to the active camera. A thin scene controller applies that pose. This keeps camera ownership with the composition and avoids hidden writes from the scene wrapper.

The evaluator supports `linear` and `smoothstep`, matching Forest Valley and Medieval City; OrbitalHangar also consumes the same evaluator. Custom easing remains deliberately deferred until a real composition requires it. Medieval City opts out of the wrapper's default linear camera rig because its composition-level controller owns the spline.

### 5.5 Environment composition

An environment composition is responsible for combining capabilities and making deliberate artistic decisions. It should not be reduced to a giant generic configuration object that attempts to describe every possible world.

The first useful implementation should be small: compose one terrain capability with vegetation placement, or one building generator with urban placement, while leaving the existing finished benchmarks intact.

### 5.6 Declarative scene recipe

The first recipe contract is implemented in `src/shared/scene-recipe/types.ts` and `validate.ts` (PR #29). Version 1 records:

- one of the known environment domain/profile pairs (Forest Valley, Medieval City or Orbital Hangar);
- a stable ID, display title and optional original prompt;
- FPS, duration in frames and output dimensions;
- an optional unsigned 32-bit seed and optional shared camera-path definition.

The validator accepts untrusted input, checks nested values and camera control points, enforces profile/domain compatibility, and rejects unknown properties. Example recipes include the real camera control points and timeline values from the three benchmark compositions.

**Scope limit:** the schema validates configuration shape; it does not parse natural language, load assets or generate source code. All three profiles have environment adapters: PR #30 for OrbitalHangar, PR #32 for Medieval City and PR #33 for Forest Valley. PR #34 adds the unified Remotion `SceneRecipe` composition and `routeSceneRecipe()` boundary, which validates input and selects the matching adapter. PR #35 adds a constrained `SceneRecipePlan` intermediate and `createSceneRecipeFromPlan(prompt, plan)`: it accepts only a title, supported environment profile and optional camera path, derives a stable slug ID, preserves the original prompt, and fills canonical camera/timeline/output defaults. The `recipe:assemble` CLI writes a validated `{recipe}` Remotion props file. PR #36 adds `createSceneRecipePlanner(provider)` with a strict JSON Schema and an injected provider contract; it validates untrusted provider output before returning a recipe. These are provider-neutral interfaces only: no vendor SDK, credentials, network call or automatic prompt interpretation is included. Each adapter enforces 30 FPS / 450 frames / 1920×1080, allows camera-path overrides and currently rejects seed overrides rather than silently ignoring them. Unsupported controls must be surfaced as validation issues.

## 6. Proposed repository structure

This is a target direction, not a request to create all these directories immediately.

```text
src/
  shared/
    three/
      SceneCanvas.tsx
      camera/
        CameraPath.tsx
      core/
        seededRandom.ts
        placement.ts
        geometry.ts
        instancing.ts
        materials.ts
      lighting/
        presets.ts
      atmosphere/
        ...
  environments/
    natural/
      terrain/
      vegetation/
      water/
      rocks/
    architectural/
      buildings/
      streets/
      materials/
  compositions/
    procedural-forest-valley/
    medieval-city/
    ...
```

The exact folder names can change during implementation. The important rule is dependency direction:

- core utilities do not depend on compositions;
- environment capabilities may depend on core utilities;
- compositions may depend on capabilities and core utilities;
- the future prompt layer may configure approved capabilities;
- shared modules must not import from individual composition folders.

Existing source files should not be moved simply to match this proposed layout. Migrations should happen incrementally when an extraction is justified.

## 7. Extraction decisions

| Candidate | Decision now | Reason |
|---|---|---|
| Seeded randomness | Extracted in PR #26; adopted by Medieval City in PR #31 | Same deterministic 32-bit LCG in both environments; six-frame before/after comparisons are pixel-identical |
| Camera path evaluation | Extracted in PR #27 | Pixel-identical before/after samples in Forest Valley and Medieval City; also consumed by OrbitalHangar |
| Generic instancing setup | Defer a common wrapper | Current consumers share low-level uploads, but not a common creation lifecycle or placement-data contract. See the instancing audit below. |
| Geometry construction helpers | Extract selectively | Repeated buffer-geometry setup is common, but geometry algorithms differ |
| Material/texture helpers | Extract only the common lifecycle/configuration | Forest vertex colours and City DataTextures are not the same material generator |
| Terrain generation | Keep in natural domain | Only Forest Valley currently validates it |
| Vegetation distribution | Keep in natural domain | Only Forest Valley currently validates it |
| Building generation | Keep in architectural domain | Only Medieval City currently validates it |
| Industrial structure and machinery | Keep in industrial domain | Only OrbitalHangar currently validates it |
| Lighting presets | Define a small contract when adapters need it | All three lighting designs differ; no shared preset API is proven yet |
| Atmosphere/sky | Keep effects modular and specialised | Fog, clouds, sky shaders and sun glow have different visual models |


### Instancing audit — 11 December 2026

A comparison of all three benchmark implementations found repeated Three.js operations, but not yet a useful shared instancing API:

- **Forest Valley** uses React Three Fiber-managed `InstancedMesh` refs populated in `useLayoutEffect`. It builds several batches (tree parts, grass, flower stems and flower heads), each with its own placement transforms and tinting.
- **Medieval City** constructs one cobblestone `InstancedMesh` imperatively inside `useMemo`, writes a transform and colour for each stone, then updates its instance buffers and bounding sphere.
- **OrbitalHangar** uses a composition-local `makeBatch` function inside `useMemo` to create several structural, light-strip and blast-door batches, then returns the meshes to the scene.

All three use `setMatrixAt` and instance-buffer updates, but ownership and population timing differ: React refs plus `useLayoutEffect`, one imperatively created cobblestone mesh, and a local multi-batch builder. Their placement-record shapes and responsibilities also differ.

**Decision:** keep the implementations local. The third benchmark did not demonstrate a shared creation/update lifecycle; it strengthened the case against a generic wrapper. Revisit only when a real consumer needs a reusable, testable ownership contract.

## 8. Quality, determinism and performance gates

Every extracted capability must have explicit acceptance criteria.

### Determinism

- Same input configuration and seed produce the same placement and geometry data.
- Rendering a frame directly produces the same result as reaching that frame through a full render.
- No unseeded `Math.random()`, wall-clock timers, independent animation loops or accumulated real-time deltas.
- Shader time and motion are derived from the Remotion frame.

### Geometry and resource ownership

- Recompute geometry normals and bounds after modifying vertex data.
- Surface-dependent objects use the surface's sampler and coordinate transforms.
- Repeated objects use instancing or merged geometry where appropriate.
- Textures, geometries, materials and render targets have documented ownership and disposal.
- Albedo textures use sRGB colour space; data maps remain non-colour data.

### Visual review

- Run `npm run check`.
- Render opening, middle, ending and intermediate motion samples.
- Inspect individual rendered PNGs and the contact sheet before making visual claims.
- Preserve the existing review-log convention and motion checks.
- Run a complete MP4 render when the change affects a deliverable composition.

### Performance

Measure rather than guess. Record, where available:

- draw calls;
- mesh/instance counts;
- triangle and vertex counts;
- texture memory;
- shadow-map cost;
- render time and output size.

Do not set arbitrary universal budgets before collecting a baseline. Establish per-capability or per-scene budgets from measured results.

## 9. Implementation roadmap

### Step 1 — Architecture agreed

Use this document to agree the boundaries and the first extraction candidates. No environment implementation changes are required at this step.

### Step 2 — Core utilities prototype

The first two cross-environment mechanisms are now implemented and validated:

1. **Seeded randomness:** PR #26 extracts the original 32-bit LCG for Forest Valley; PR #31 adopts the same byte-identical utility in Medieval City. Both consumers pass six-frame before/after pixel comparisons.
2. **Camera paths:** PR #27 centralises deterministic Catmull–Rom frame-to-pose evaluation and single-owner camera movement. Forest Valley and Medieval City pass six-frame pixel-identical comparisons; OrbitalHangar consumes the same evaluator.

Do not extract geometry or instancing wrappers until a common creation lifecycle and data contract are demonstrated across real consumers. Keep the environment-specific placement and geometry algorithms local.

### Step 3 — Validate across the three benchmarks

Use Forest Valley, Medieval City and OrbitalHangar as regression consumers where the capability applies. Compare representative frames before and after each extraction. A refactor is not successful merely because TypeScript passes; it must preserve the intended visual result.

### Step 4 — Extract domain capabilities

Develop natural, architectural and industrial capabilities separately. Extract the terrain/vegetation/water family from the forest only when its input/output boundaries are clear; extract building/archetype/material capabilities from the city independently; keep hangar structure and machinery in the industrial domain.

### Step 5 — Third benchmark: prototype completed

OrbitalHangar is the third benchmark, chosen to test an enclosed industrial interior rather than another outdoor or urban environment. Three visual review rounds are recorded on `review/orbital-hangar`; round 3 passed the selected still-frame review and `npm run check`. The final 15-second MP4 render also succeeded (run 367; measured render time 313.77 seconds).

The benchmark adds evidence for hard-surface structural modules, emissive interior lighting, machinery motion and camera reuse. It does not yet justify a general instancing wrapper: the composition-local batch builder is deliberately not extracted into the shared core.

Use the result to identify the next untested capability. Prefer a fourth benchmark only where it probes a clear gap, rather than adding environments merely to increase the count.

### Step 6 — Prompt-to-scene prototype

The versioned, validated `SceneRecipe` contract is implemented in PR #29. All three benchmark environments now consume it through profile-specific adapters:

- PR #30: OrbitalHangar accepts its industrial recipe and camera-path override, rejects unsupported controls, and passed a seven-frame pixel-identical replay against the frozen round-3 baseline.
- PR #32: Medieval City accepts its architectural recipe and camera-path override, rejects unsupported timeline/output/seed controls, and passed a six-frame pixel-identical replay against the frozen round-21 baseline.
- PR #33: Forest Valley accepts its natural recipe and camera-path override, rejects unsupported timeline/output/seed controls, and passed a six-frame pixel-identical replay against the frozen round-8 baseline.

PR #34 adds the unified `SceneRecipe` composition: it validates the input, resolves one of the three supported environment profiles, and routes the recipe to the corresponding adapter. The default Forest Valley recipe passed a six-frame pixel-identical replay through this unified path. The render and still scripts now forward Remotion CLI props, so a JSON recipe props file can be supplied directly.

PR #35 establishes the provider-independent plan-to-recipe assembly boundary. A structured plan contains only schema version, title, environment domain/profile and optional camera path; the original prompt is passed separately. The assembler supplies canonical defaults, validates the completed recipe and the `recipe:assemble` CLI writes a props file for the unified composition. Its CI passed all 27 schema/adapter/router/plan tests plus TypeScript and the 1080p `ThreeSmoke` render.

PR #36 adds the provider-neutral planner interface. A vendor adapter receives the original user prompt, a system instruction and a strict JSON Schema for `SceneRecipePlan`, then returns an untrusted structured object. The planner validates the prompt, rejects unknown response fields through the assembly boundary, and returns a validated recipe or a controlled issue. CI passed all 31 schema/adapter/router/plan/planner tests, TypeScript and the 1080p `ThreeSmoke` render. No vendor SDK or live model call is included.

The next increment is a concrete AI provider adapter. It should use structured output where available, pass the returned object through `createSceneRecipePlanner()`, and then send the validated recipe to the unified composition. The planner must not emit or execute TypeScript/JavaScript. Unsupported visual controls should become explicit validation issues rather than fabricated support. Seed overrides remain disabled until named sub-seed semantics are specified and tested.

## 10. Explicit non-goals

This specification does not propose:

- rewriting either completed composition;
- turning every mesh or React component into a generic framework;
- making one terrain algorithm support buildings or vice versa;
- introducing WebGPU, TSL or a renderer upgrade;
- introducing a large asset-management pipeline before a composition needs it;
- generating arbitrary source code from prompts;
- building a universal editor or real-time game engine;
- extracting an abstraction solely to reduce line count.

## 11. Decisions to resolve before implementation

1. Should environment capabilities return React Three Fiber elements, Three.js objects, typed placement data, or a deliberate combination? Prefer data/geometry separation where it improves determinism and testing.
2. What baseline metrics can the current render pipeline expose reliably for draw calls, geometry and render time?

These are implementation decisions. They do not block the architectural direction above.

---

## Final recommendation

Treat Forest Valley, Medieval City and OrbitalHangar as three benchmark compositions, not as the first version of a universal engine.

Continue strengthening the genuinely cross-cutting mechanisms—seeded generation, camera evaluation, geometry support and resource conventions. Keep terrain, vegetation, building and industrial-structure generation in their respective domains until each has a clear contract and evidence of reuse.

The guiding rule remains: **prove a capability in real compositions, then extract it; do not build abstractions ahead of evidence.**
