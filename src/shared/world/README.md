# Shared procedural world modules

These modules contain behavior demonstrated by three distinct environment prototypes: forest vegetation, desert rocks, and a modular medieval village.

- `environment-world.ts`: deterministic terrain height, density fields and curved corridor geometry.
- `spatial-hash-2d.ts`: reusable 2D neighbour lookup for placement-spacing checks.
- `environment-asset-types.ts`: common per-instance transforms and model-batch types.
- `../three/environment/EnvironmentAssetBatch.tsx`: shared instanced GLTF renderer.

Each environment owns its own config, placement algorithm, asset selection and presentation. Forest, desert, and village configuration validators check runtime-critical settings and composition asset manifests before scene generation. The shared field API does not decide what an object is, how many objects should exist, or which catalogue model represents them.

Tests for the shared primitives and all three environments run through `npm run test:forest` and are included in the review workflow. The village uses its own lot-placement and modular-building assembly rules; it does not import forest or desert placement code.
