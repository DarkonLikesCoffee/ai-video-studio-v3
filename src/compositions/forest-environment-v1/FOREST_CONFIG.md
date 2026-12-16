# Forest configuration

Edit `forest-config.ts` to customise the forest. The generator, asset selector and renderer read from `DEFAULT_FOREST_CONFIG`; you should not need to edit their algorithms for normal changes.

## Settings groups

- `world.bounds`: the rectangular area where trees and ground assets may spawn.
- `world.terrain`: ridge lines, hills, depressions and broad/fine terrain waves.
- `world.density`: base vegetation density, density waves, woodland clusters and clearings.
- `world.path`: path start/end, curve waves, width waves, edge wobble, clearance margins and height offset.
- `placement.trees`: target count, attempts, seed, spacing, density acceptance and tree size distribution.
- `placement.understory`: target count, attempts, seed, tree clustering, open-area placement, spacing and path clearance.
- `placement.assets`: tree model IDs, pine ratio, foliage palette, ground model IDs, per-biome weights and model scale ranges.
- `presentation.ground`: terrain mesh resolution and ground/soil colours.
- `presentation.path`: path material colour.
- `presentation.atmosphere`: background and fog.
- `presentation.lighting`: hemisphere, ambient, key and fill lighting.
- `presentation.camera`: camera clipping, initial camera and review views.

## Practical notes

- Seeds make placement deterministic. Keep a seed to reproduce a layout; change it to get a new arrangement with the same rules.
- Tree and understory counts are targets. Increase their `attempts` if a denser configuration cannot reach its target.
- Ground-asset weights are relative probabilities. The selector normalizes them automatically; use non-negative values and ensure each set has at least one positive weight.
- Keep the path's `startZ` and `endZ` within the terrain and placement bounds.
- Increase ground `segments` for smoother terrain at additional render cost.
- The model IDs must exist in the shared asset catalogue and in this composition's `assets.json`.

The defaults reproduce the current autumn forest configuration. A separate preset can be created by copying `DEFAULT_FOREST_CONFIG` and passing the new config to both `generateForestWorld(config)` and `buildForestAssetPlacements(world, config)`.

## Included presets and comparison

`forest-presets.ts` currently defines three starting configurations:

- `AUTUMN_FOREST_CONFIG`: the original 700-tree autumn forest.
- `DENSE_PINE_FOREST_CONFIG`: denser tree spacing and a pine-dominant canopy.
- `SPARSE_WOODLAND_CONFIG`: fewer trees, larger clearings and a grassier floor.

`ForestConfigurationShowcase` renders one frame per preset from the same wide camera angle, making visual comparisons easier. It is registered in Remotion as `ForestConfigurationShowcase`.

## Validation

Every preset is validated before its world is generated. Validation checks numeric ranges, path width and ground-plane fit, target counts and placement attempts, spacing-grid coverage, model scales, vegetation weights, hexadecimal colours, and asset IDs against both the shared catalogue and this composition's `assets.json` manifest.

Run the validation tests with:

```bash
npm run test:forest
```

The test suite verifies that all presets are valid and that deliberately broken configurations are rejected with actionable errors. The review workflow runs this test command after the TypeScript check.


## Shared engine boundary

Terrain height, local density, curved corridor geometry, 2D spatial hashing, generic asset-instance types, and instanced GLTF rendering are shared under `src/shared/world/` and `src/shared/three/environment/`. Forest-specific canopy and understory rules remain in `forest-world.ts`, while species selection and foliage/ground-asset rules remain in `forest-asset-placement.ts`. The desert composition deliberately has a separate config, rock sampler and rock-model selector.
