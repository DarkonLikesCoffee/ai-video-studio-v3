# Desert environment v1

The desert owns its configuration, rock-placement algorithm, and asset mapping. It does not import forest configuration or placement code.

Shared code lives in `src/shared/world/`:
- `environment-world.ts` evaluates terrain height, density, and curved corridor fields.
- `spatial-hash-2d.ts` provides reusable 2D neighbour lookup for placement-spacing checks.
- `environment-asset-types.ts` defines the generic per-instance transform and model-batch contract.

The desert uses the shared fields for dune terrain and the dry wash, then applies its own rock placement and weighted rock-model selection. Its current assets are the catalogue's rock and pebble models; no cactus or desert vegetation models are available in this pack.

Run `npm run test:forest` to test the shared engine, forest generation, and desert generation together.
