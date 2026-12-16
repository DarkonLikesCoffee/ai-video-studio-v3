# Shared procedural world modules

These modules contain reusable behavior proven by the forest and desert environments, plus the separate modular village prototype.

- `environment-world.ts`: deterministic terrain height, density fields and curved corridor geometry.
- `scatter.ts`: deterministic rejection sampling for named scatter layers, including fixed or density-scaled spacing and optional clustering around another layer.
- `environment-config.ts`: common environment envelope with world fields, named scatter layers, an asset map and presentation data.
- `environment-config-validation.ts`: validates the shared world, scatter-layer and config-envelope contracts.
- `spatial-hash-2d.ts`: reusable 2D neighbour lookup for exact placement-spacing checks.
- `environment-asset-types.ts`: common per-instance transforms and model-batch types.
- `../three/environment/EnvironmentAssetBatch.tsx`: shared instanced GLTF renderer.

## Defining an environment

A new natural environment should describe its world, named scatter layers, asset map and presentation. It should not implement a new rejection-sampling loop when its placements fit the shared contract.

`EnvironmentConfig` is generic over the named layer map, asset map and presentation shape:

```ts
type ExampleConfig = EnvironmentConfig<
  { rocks: ScatterLayerConfig; shrubs: ScatterLayerConfig },
  { rocks: string[]; shrubs: string[] },
  ExamplePresentation
>;
```

A layer defines:

- `seed`, `count` and `attempts`;
- optional bounds (otherwise the world bounds are used);
- spatial-hash `cellSize` and `neighbourCells`;
- fixed `minimumSpacing`, or density-scaled `{base, densityFactor}`;
- density acceptance: a fixed probability, a density multiplier, or the open/clustered acceptance rule;
- `corridorClearance`, `heightOffset` and, for fixed spacing, `placementRadius`;
- optional `clusterAround` with a named source layer, probability and radius/jitter distance rule.

Call `scatterLayer(fields, layerConfig)` for a standalone layer. For a dependent layer, pass the already generated source placements in the third argument:

```ts
const canopy = scatterLayer(fields, config.scatterLayers.canopy);
const understory = scatterLayer(
  fields,
  config.scatterLayers.understory,
  { canopy }
);
```

The `clusterAround.layer` name is checked by `validateEnvironmentConfig`; the third argument supplies the corresponding generated placements at runtime. Scatter output contains `x`, `y`, `z` and `radius`. The environment adapter adds its domain-specific layer name before returning the world's placements.

The sampler's random draws and rejection-check order are part of the determinism contract. Avoid changing their sequence without updating intentional layout baselines. Forest (all three presets) and desert tests compare the new sampler directly against frozen copies of the original generators.

## Boundaries

Forest canopy, understory and desert rocks use `scatterLayer`. Their model choices, species/asset selection and palette rules remain environment-specific. The village's lots are not generic scatter: positions are constructed relative to the curved street normal, alternate between its two sides, derive facade orientation from the street tangent and then flatten terrain around each building footprint. Its dedicated lot algorithm and validator therefore remain local.

Run `npm run test:forest` for the shared primitives and all three environment suites. The review workflow runs that suite together with `npm run check` and the asset validation suite.

- `water-world.ts`: declarative water body boundaries, surface/bed elevation, hydrology metadata, shoreline/depth queries and irregular still-water geometry.
- `../three/environment/WaterSurface.tsx`: shared still-water mesh renderer with caller-configurable material properties.

Water is an independent world field layered alongside terrain. Call `createWaterWorldFields(config)` and pass the terrain `heightAt` function to `sampleAt`/ `depthAt`. Query `isWaterAt`, `isShorelineAt`, `signedShoreDistanceAt` and `isSubmergedAt` to adapt terrain and vegetation. See [water-world.md](./water-world.md) and the `LakesideWaterV1` demonstration.


### Shared water fields

`water-world.ts` defines water-body geometry, hydrology metadata, polygon validation, union shoreline queries, bed/surface/terrain depth sampling and a generic terrain-height adapter. Water-aware scatter layers can use the optional `excludeAt(x,z)` predicate to keep placements out of water or other domain-specific regions. See [water-world.md](./water-world.md) for elevation semantics and limitations.
