# Shared procedural world modules

These modules contain only behavior demonstrated by both the forest and desert prototypes.

- `environment-world.ts`: deterministic terrain height, density fields and curved corridor geometry.
- `spatial-hash-2d.ts`: reusable 2D neighbour lookup for placement-spacing checks.
- `environment-asset-types.ts`: common per-instance transforms and model-batch types.
- `../three/environment/EnvironmentAssetBatch.tsx`: shared instanced GLTF renderer.

Each environment owns its own config, placement algorithm, asset selection and presentation. Forest and desert configuration validators check runtime-critical settings and composition asset manifests before scene generation. The shared field API does not decide what an object is, how many objects should exist, or which catalogue model represents them.

Tests for the shared primitives and both environments run through `npm run test:forest` and are included in the review workflow.
