# Creating procedural environments

Read this guide before asking an agent to add a forest, desert, biome, village, or other procedural 3D environment. The intended workflow is configuration and asset mapping first: reuse the world-field engine and the shared scatter sampler where their contract fits, rather than inventing another placement loop.

## 1. Start by inspecting the shared system

The environment-independent world-field implementation is `src/shared/world/environment-world.ts`.

- `createEnvironmentWorldFields(worldConfig)` creates deterministic functions for `heightAt(x,z)`, `densityAt(x,z)`, corridor centre/half-width/edge offset, and `isInsideCorridor(x,z,clearance?)`.
- Its input type, `EnvironmentWorldFieldConfig`, requires `bounds`, `terrain`, `density`, and `corridor`.
- `src/shared/world/spatial-hash-2d.ts` provides spatial-hash neighbour lookup. Natural scatter should normally use the higher-level `scatterLayer` primitive instead of implementing its own hash/rejection loop.
- `src/shared/world/environment-asset-types.ts` defines the common `EnvironmentAssetInstance` and `EnvironmentAssetBatchData` shapes.

Before editing, read the current source for the shared modules and the closest existing environment. In particular, do not infer a field or option from an old plan or another composition: the TypeScript types and implementation are the contract.

## 2. Choose a configuration starting point

The shared declarative shape is defined in `src/shared/world/environment-config.ts`:

```ts
type EnvironmentConfig<
  TScatterLayers extends Record<string, ScatterLayerConfig>,
  TAssetMap extends object,
  TPresentation extends object
> = {
  world: EnvironmentWorldFieldConfig;
  scatterLayers: TScatterLayers;
  assets: TAssetMap;
  presentation: TPresentation;
};
```

The three generic arguments are intentional:

- `scatterLayers` is a **named object** of scatter-layer configs, such as `canopy`, `understory`, or `surface`.
- `assets` is an environment-specific asset map. The shared type does not impose one universal asset-choice schema.
- `presentation` is also environment-specific. The shared type does not impose one universal ground, lighting, or camera schema.

`validateEnvironmentConfig(value)` in `environment-config-validation.ts` returns a `string[]` of shared world, corridor, bounds, and scatter-layer validation errors. It checks that the common `assets` and `presentation` objects exist, but it does not know the keys or rules inside a composition's custom asset map or presentation type. Forest and desert call this shared validator from their own validators, then add their own asset-membership, asset-choice, and presentation checks. A new environment should follow that pattern rather than treating the common validator as complete validation of its custom config.

Forest and desert use this common envelope, but supply different concrete types:

- `src/compositions/forest-environment-v1/forest-config.ts` defines `ForestConfig` with `canopy` and `understory` layers, a forest asset map, and forest presentation fields. Canopy has extra young/mature tree scale settings; understory has an `open-clustered` acceptance rule and clusters around the canopy layer.
- `src/compositions/desert-environment-v1/desert-config.ts` defines `DesertConfig` with one `surface` layer, weighted rock choices, and desert presentation fields.

Use the closest config as a **value-level reference**, not as a reason to import another environment's private types or renderer:

| Starting point | Useful when | What to keep in mind |
|---|---|---|
| Forest | Several natural layers, density-dependent spacing, or one layer clustered around another | Forest adds environment-specific tree/ground asset selection and extra canopy scale fields. Do not copy those fields unless the new environment needs them. |
| Desert | A simpler natural environment with one fixed-spacing surface layer and a fixed acceptance probability | Its weighted `assets.choices` shape is desert-specific, not a shared asset API. |
| Village | Street-fronted buildings or lots tied to a road | Village is a specialised example, not a `scatterLayer` config template. Its current config is not an `EnvironmentConfig`. |

For a new natural environment, define a new composition-local config type using `EnvironmentConfig` with only the named layers and asset/presentation types actually needed. Copy the relevant world-field values as a starting point, then remove irrelevant terrain features, layers, and presentation controls. Avoid making a copy of the full forest config and leaving unused settings behind.

The shared parts should be limited to the proven contracts: world fields, `scatterLayer`, spatial-hash support for specialised placement, and asset-instance/batch data. Keep model selection, species or prop rules, layer-specific scale rules, environment palette logic, presentation field names, rendering, and environment-specific validation in the new composition directory.

### Creating the world and scatter placements

A natural environment usually starts by evaluating the shared fields and then generating each named layer. The forest implementation in `forest-world.ts` is the canonical dependent-layer example:

```ts
const fields = createEnvironmentWorldFields(config.world);

const canopy = scatterLayer(fields, config.scatterLayers.canopy);
const understory = scatterLayer(
  fields,
  config.scatterLayers.understory,
  { canopy }
);
```

The third argument maps a configured `clusterAround.layer` name to the already generated source placements. Generate the source layer first. A dependent layer cannot cluster around placements that have not been generated.

`scatterLayer` returns placements with `x`, `y`, `z`, and `radius`. The environment adapter can add a domain-specific discriminator such as `layer: "canopy"` before returning its world result. Keep asset selection out of this stage.

## 3. Configure the world fields

All current `EnvironmentWorldFieldConfig` values live under `world`. Tune these values to change the shape and character of the environment without changing the generation algorithm.

### World bounds and terrain

| Field | What it controls | When to change it |
|---|---|---|
| `world.bounds.minX/maxX/minZ/maxZ` | Rectangular X/Z sampling domain and world extent | Change for a wider, narrower, longer, or smaller environment. All scatter layers use these bounds unless a layer overrides them. |
| `terrain.ridges[]` | Long ridge contributions. Each ridge has `amplitude`, `centerX`, `zSlope`, and `widthSquared`; its centreline shifts with Z. | Add or tune ridges for dune bands, ridgelines, or broad geological structure. |
| `terrain.hills[]` | Positive Gaussian terrain features: `strength`, `centerX`, `centerZ`, `spreadX`, `spreadZ`. | Add hills or mounds with a broad, localised footprint. |
| `terrain.depressions[]` | Gaussian features subtracted from height, using the same centre/spread fields. | Add valleys, basins, depressions, or low ground. |
| `terrain.rollingWaves[]` | Broad sinusoidal height variation. A wave has `amplitude`, `xFrequency`, `zFrequency`, and `shape` (`sin` or `cos`). | Use for gentle rolling or repeating terrain structure. |
| `terrain.detailWaves[]` | Smaller-scale height variation with the same wave shape. | Use sparingly for surface variation; large amplitudes can make the ground look noisy. |

Gaussian `spreadX` and `spreadZ` control feature width. Larger values spread a hill, depression, or density feature over a larger area. Keep the terrain formula in `environment-world.ts`; configure its inputs rather than adding another height generator for ordinary terrain.

The `world.bounds` rectangle is not the same thing as `presentation.ground.size`. Bounds control world-space sampling; ground size controls the rendered ground mesh. The shared validator checks that the bounds fit inside the presentation ground dimensions.

### Density fields and clusters

`world.density` produces a clamped scalar field used by scatter acceptance and environment-specific asset logic.

| Field | What it controls | When to change it |
|---|---|---|
| `density.base` | Baseline density before local features | Raise for generally denser vegetation/rockiness; lower for more open terrain. |
| `density.waves[]` | Spatial density variation using the same 2D wave fields as terrain | Use for broad, repeating density bands. |
| `density.clusters[]` | Positive Gaussian additions with `strength`, centre, and spreads | Add local concentrations such as woodland pockets or rocky outcrops. |
| `density.clearings[]` | Gaussian amounts subtracted from density | Create clearings, open meadows, or sparse regions. |
| `density.min/max` | Clamp applied by `densityAt` after the base, waves, clusters, and clearings | Keep the result in the useful range for the environment's acceptance and asset rules. |

A cluster feature changes the density field; it is not the same as `scatterLayer.clusterAround`, which places points near actual placements in another named layer.

### Corridors, paths, and clearances

`world.corridor` is a required part of the shared world config. It supplies both the curved corridor functions and the geometry used by environments that render a path, road, wash, or street.

| Field | What it controls |
|---|---|
| `startZ`, `endZ` | Z extent of the corridor. |
| `segments` | Samples used when a composition builds corridor geometry. |
| `centerOffset` | Base lateral centre position. |
| `centerWaves[]` | Sinusoidal centreline movement; each entry has `amplitude`, `frequency`, and `phase`. |
| `halfWidthBase` | Base half-width of the corridor. |
| `widthWaves[]` | Sinusoidal variation of its half-width, with the same three fields. |
| `edgeWaves[]` | Additional lateral edge offset; each entry also specifies `shape: "sin" | "cos"`. |
| `surfaceOffset` | Vertical offset above the sampled terrain used by the environment's corridor mesh. |

The world engine exposes `corridorCenterAt`, `corridorHalfWidthAt`, `corridorEdgeOffsetAt`, and `isInsideCorridor`. A scatter layer's `corridorClearance` expands the excluded corridor by that amount. The optional `excludeAt(x,z)` callback can additionally reject domain-specific regions (for example water bodies and shore buffers) after a candidate coordinate is chosen and before density/spacing acceptance. A value of zero still excludes the corridor itself. Keep this value aligned with the actual path/road width and the desired object setback.

The shared schema currently requires a corridor even for environments whose renderer calls it something else (the desert renders a dry wash). Do not remove or bypass that field locally; if an environment genuinely has no meaningful corridor, treat that as a shared-world-schema design question rather than inventing a parallel world engine.

## 4. Configure natural scatter layers

The shared sampler lives in `src/shared/world/scatter.ts`. Use it for natural scatter layers whose requirements fit its current contract.

Each named `scatterLayers.<name>` entry supports:

| Field | What it controls | Practical guidance |
|---|---|---|
| `seed` | Random stream for this layer | Use a stable integer seed. Give independent layers independent seeds so changing one does not reshuffle another. |
| `count` | Target number of accepted placements | This is a target, not a guarantee if the attempt budget is exhausted. |
| `attempts` | Maximum rejection-sampling attempts | Raise when the target is not reached because bounds, density, spacing, or corridor rules reject too many candidates. The shared validator requires it to be at least `count`. |
| `bounds` | Optional per-layer bounds override | Omit to use `world.bounds`; an override must be fully contained within the world bounds. |
| `cellSize` | Spatial-hash cell width | Choose relative to the largest spacing to avoid excessive neighbour lookups. |
| `neighbourCells` | Number of adjacent hash cells checked in each direction | Must be large enough for the configured maximum spacing; the shared validator checks this relationship. |
| `minimumSpacing` | Fixed minimum distance, or density-dependent spacing | Use a number for fixed spacing, or `{ base, densityFactor }` for spacing that changes with local density. |
| `densityAcceptance` | One of the three supported acceptance modes described below | Choose the mode that matches the real placement rule. Do not add a new mode for a one-off environment without first establishing a reusable need. |
| `corridorClearance` | Additional exclusion around `world.corridor` | Match the asset footprint and the visual gap wanted beside the path/road. |
| `heightOffset` | Added to `heightAt(x,z)` for the placement Y value | Use a small positive offset when an instance needs to sit above the ground surface. |
| `placementRadius` | Required with fixed numeric spacing; stored in the returned placement's `radius` | This is the placement radius exposed to dependent layers. The fixed pairwise spacing check itself uses `minimumSpacing`. |

For density-scaled spacing, the sampler calculates a placement radius as:

`base + (1 - localDensity) * densityFactor`

It checks a pair of accepted placements using the average of their two calculated radii. For fixed numeric spacing, it checks the exact configured `minimumSpacing` between points. The `cellSize` and `neighbourCells` settings only narrow the candidates; the sampler still performs the exact distance check.

The sampler stops when it reaches `count` or has made `attempts` attempts. It can return fewer than `count` when the acceptance rules are restrictive. Inspect actual generated counts and test the layout; do not assume the target is always reached.

### Density acceptance modes

Set `densityAcceptance.mode` to one of the modes implemented in `scatter.ts`:

- `{ mode: "fixed", probability }`: each candidate that reaches the acceptance check is accepted with the same probability, independent of local density. Useful for a uniform sparse layer such as desert surface rocks.
- `{ mode: "density-scaled", multiplier }`: acceptance probability is `localDensity * multiplier`. Useful when placements should follow the density field, as with forest canopy.
- `{ mode: "open-clustered", openMaxDensity, openProbability, minimumDensity, clusteredAcceptance }`: for unclustered/open candidates, reject locations above `openMaxDensity` or above the `openProbability` random threshold. For both open and clustered candidates, reject locations below `minimumDensity`; for clustered candidates, also apply `clusteredAcceptance`. This is the forest understory rule.

All probability and multiplier fields are validated in the 0–1 range. Keep the mode explicit; do not add special cases to the sampler to imitate an environment's asset selection.

### Clustering around another layer

The optional `clusterAround` block has:

- `layer`: the name of the source layer in `config.scatterLayers`;
- `probability`: chance an attempt uses the clustered branch;
- `distance.radiusFactor` and `distance.jitter`: the clustered point's radial distance is based on the source placement's `radius * radiusFactor + random * jitter`.

Generate the source first and pass its placements as the third argument to `scatterLayer`, keyed by the same layer name. Forest does this for `understory` around `canopy`. The common validator checks that the named source layer exists and is not configured with a zero count, but runtime generation still depends on that source layer producing placements.

If a new placement rule needs road-normal geometry, polygon containment, building-footprint reservations, or other constraints this sampler does not express, do not force it into this API. Explain the mismatch and keep a dedicated placement algorithm for that environment.

## 5. Choose assets from the real catalogue

The catalogue is `src/shared/assets/catalogue.json`. Its top-level keys are catalogue IDs, for example:

- `stylized-nature/common-tree-1`
- `stylized-nature/pine-1`
- `stylized-nature/rock-medium-1`
- `medieval-village/wall-plaster-straight`

Each value is a catalogue record. Fields currently include `name`, `category`, `style`, `tags`, `pack`, `licenseRef`, `format`, `modelFile`, `sha256`, `fileSizeBytes`, `triangleCount`, `boundsMeters`, `sizeMeters`, `animationNames`, `files`, `pivotOffsetMeters`, `facing`, and `facingSource`. Inspect the actual record rather than guessing an ID or assuming every model has the same properties.

Practical selection process:

1. Search the top-level catalogue IDs and record `name`, `category`, `style`, and `tags` to find candidates.
2. Inspect `sizeMeters` and `boundsMeters` before using a model. Similar-looking assets may have very different footprints, heights, or pivots.
3. Check `pack`, `modelFile`, `format`, and `licenseRef`. The current shared environment batch renderer is for catalogue GLTF assets.
4. For directional assets, inspect `facing` and `facingSource`; do not infer front/back from the bounding box. Follow the repository's directional-asset guidance in `AGENTS.md` where `AssetModel` is the appropriate renderer.
5. Prefer a small set of complementary models with compatible scale and visual style. Avoid adding catalogue entries or importing new models just because a current catalogue candidate has not yet been inspected.

### Declare the composition manifest

The environment asset-download flow used by forest, desert, and village has a local `src/compositions/<slug>/assets.json` manifest. Its actual shape is an `assets` array of catalogue IDs:

```json
{
  "assets": [
    "stylized-nature/rock-medium-1",
    "stylized-nature/pebble-round-1"
  ]
}
```

Add every ID the environment may select or render. The forest and desert manifests show this for their configured asset lists; the village manifest lists the modular building parts its asset-placement module uses.

At validation time, environment code builds two sets:

```ts
const catalogueIds = new Set(Object.keys(catalogueJson));
const compositionAssetIds = new Set(assetManifest.assets);
```

Pass both to the environment-specific assertion/validator. Forest and desert validators check that IDs in their asset maps exist in the catalogue and in the composition manifest. Village validation checks its current hard-coded module IDs against both sets. Do not rely on the manifest alone: an ID must exist in the catalogue too.

The review asset setup reads the composition's `assets.json` and downloads only those catalogue assets into the public asset cache. The composition ID is normally converted to a kebab-case folder name; if a Remotion composition ID does not correspond to its asset-manifest folder, the review asset helper needs an explicit alias. Do not silently leave a manifest empty or bypass the asset setup.

## 6. Keep world placement separate from asset mapping

The intended separation is visible in the current environments:

- `generateForestWorld(config)` creates `canopy` and `understory` positions. `buildForestAssetPlacements(world, config)` then chooses tree species, foliage colours, young/mature scales, and weighted ground assets.
- `generateDesertWorld(config)` creates surface-rock positions. `buildDesertAssetPlacements(world, config)` then selects rock/pebble models by weight and scale range.
- Both mapping functions use a separate `assets.seed`. Changing asset choices should not move world placements.

Keep this separation in a new environment: the world generator returns placements independent of the model IDs; the asset mapper translates those placements into `EnvironmentAssetBatchData[]`.

`EnvironmentAssetBatch` in `src/shared/three/environment/EnvironmentAssetBatch.tsx` receives a catalogue ID as `id` and an array of instances. Each instance has `position: [x,y,z]`, `rotation` (yaw in radians), and uniform `scale`; the shared instance type also permits optional `foliageColor`. The renderer looks up the ID in `catalogue.json`, loads the GLTF using its `pack` and `modelFile`, applies the catalogue pivot offset, and builds an `InstancedMesh` for each GLTF sub-mesh. Group repeated instances by catalogue ID into batches rather than loading and rendering a separate GLTF object for every placement.

There is no shared universal weighted asset-selection helper. Forest and desert implement their own mapping rules because their choices differ. Keep that small mapping logic local and seeded; reuse the shared instance/batch types and renderer.

## 7. Existing examples and the village boundary

### Forest

Inspect:

- `forest-config.ts` for the `EnvironmentConfig` type and the world, canopy, understory, assets, and presentation values;
- `forest-world.ts` for the two `scatterLayer` calls and the source-layer dependency;
- `forest-asset-placement.ts` for the separate tree/ground model selection;
- `forest-config-validation.ts` for shared validation plus forest-only asset and presentation checks.

Forest canopy uses density-scaled spacing and density-scaled acceptance. Understory uses the open/clustered acceptance rule and clusters around generated canopy placements.

### Desert

Inspect:

- `desert-config.ts` for a single fixed-spacing surface layer and a weighted rock asset map;
- `desert-world.ts` for the single shared `scatterLayer` call;
- `desert-asset-placement.ts` for the weighted model and scale selection;
- `desert-config-validation.ts` for the common config validation plus desert-only asset and presentation checks.

Desert is the smallest current example of a natural environment using the shared configuration and scatter contracts.

### Village

Village is intentionally different and has **not** been migrated to `EnvironmentConfig` or `scatterLayer`:

- `village-config.ts` defines a `VillageConfig` with `world`, `placement.lots`, `placement.assets`, and `presentation`. It does not have a `scatterLayers` or top-level `assets` field.
- `village-world.ts` uses `createEnvironmentWorldFields` and `SpatialHash2D`, but places lots with a dedicated street-relative algorithm. It samples Z along the road, chooses one of the two street sides, offsets X by corridor half-width plus road clearance and setback, checks bounds and lot spacing, and calculates house facing from the street tangent/normal.
- The village generator then flattens terrain around each building footprint and blends it back into the shared terrain. That footprint operation is part of the building-placement contract.

These constraints are not generic natural scatter. A lot must sit at a road-relative setback, face the street correctly, reserve a building footprint, and receive level terrain. A random point accepted by `scatterLayer` does not provide those guarantees. Keep the village lot algorithm dedicated unless its geometry and placement contract are deliberately redesigned.

Village still reuses `createEnvironmentWorldFields` for terrain/density/corridor functions, `SpatialHash2D` for exact lot-spacing checks, `EnvironmentAssetInstance`/`EnvironmentAssetBatchData` for modular building instances, `EnvironmentAssetBatch` for GLTF instancing, and catalogue/manifest validation.

There is a separate architectural question if the project later wants **every** environment to share one top-level config envelope. The present `EnvironmentConfig` requires `scatterLayers`, so forcing village into it would either mislabel lots as natural scatter or require an artificial empty layer. A future generalisation could separate a base world/assets/presentation envelope from the domain-specific placement section, then let natural environments add named scatter layers while village keeps `placement.lots`. That is not how the current code works and should be treated as a separate design change, not part of adding a new natural environment.

## 8. New-environment implementation checklist

1. Read this guide and inspect `environment-world.ts`, `environment-config.ts`, `scatter.ts`, `EnvironmentAssetBatch.tsx`, plus both forest and desert implementations.
2. Choose forest or desert as the closest value-level config reference. Define a new composition-local config type with only the scatter layers, asset map, and presentation fields the environment needs.
3. Configure `world.bounds`, terrain, density, and the required corridor field. Do not implement another terrain or density formula.
4. Define named scatter layers. Use `scatterLayer` for each natural layer that fits its supported spacing, density, corridor, and optional source-layer clustering rules. Generate dependent source layers first.
5. Add catalogue IDs to the composition's `assets.json`. Keep asset selection in a separate seeded mapping function that returns `EnvironmentAssetBatchData[]`.
6. Use `EnvironmentAssetBatch` for repeated catalogue GLTF instances and render environment-specific ground, corridor, atmosphere, lights, and camera in the composition.
7. Add an environment-specific validator that calls `validateEnvironmentConfig` for shared fields, then validates this environment's asset map and presentation fields. Check all selected IDs against both catalogue and manifest sets.
8. Add deterministic tests for config validation, target/attempt behaviour, bounds, corridor clearance, spacing, source-layer clustering, asset mapping, and manifest membership. Compare against a baseline if refactoring existing seeded output.
9. Add the tests to the repository's procedural-world and asset test commands so the review workflow executes them. Run `npm run check`, `npm run test:forest`, and `npm run test:assets`.
10. Only introduce a new placement algorithm when the requirements do not fit the existing sampler (village lots are the current example). Document the mismatch and keep the algorithm local.

Do not change existing forest/desert presets as part of creating a different environment. Do not create a second rejection-sampling loop when `scatterLayer` already expresses the required behavior.


## Optional forest water integration

The forest config may include an optional shared `water` (`WaterSystemConfig`). When omitted, forest terrain heights and scatter placements remain identical to the legacy generator. When present, `generateForestWorld` adapts the shared terrain `heightAt` through `createWaterTerrainHeightAt`; ground, path, scatter placements, asset instances and camera targets consume that same adjusted height field. The composition renders each configured body with the shared `WaterSurface`.

Forest water uses a 4.5 m shoreline terrain transition and a 6.5 m dry placement margin. Canopy and understory continue to use `scatterLayer`, with its `excludeAt` predicate rejecting the water and immediate bank. Validation samples the rendered path corridor and rejects any body whose shoreline transition reaches the path, including a lake that is outside the path polygon but whose bank would reach it. The forest-with-lake example is a separate composition and does not change the existing forest preset.
