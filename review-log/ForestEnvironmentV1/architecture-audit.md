# Procedural environment architecture audit

## Scope

Audited the shared world modules, forest and desert generation/asset mapping, the shared GLTF batch renderer, configuration validation, and the latest review workflow.

## Findings

### Shared boundaries

- `environment-world.ts` contains environment-neutral terrain height, density, and corridor fields. It has no tree, rock, species, or catalogue concepts.
- `spatial-hash-2d.ts` provides generic neighbour lookup and exact-distance checks.
- `environment-asset-types.ts` defines the common instance and batch contract.
- `EnvironmentAssetBatch.tsx` consumes that contract and renders catalogue GLTFs with instancing. Its optional foliage tint support is an asset capability, not a forest placement dependency.
- Forest and desert keep their own placement algorithms, asset selection, configuration, and composition presentation.

No environment-specific placement concepts were found leaking into the shared world-field API. A third implementation, the medieval village, now confirms the same boundary.

### Determinism and placement

- Forest canopy and understory use separate seeded random generators. Tests verify seed independence, reproducible world placements, reproducible asset assignment, bounds, corridor clearance, spacing, and asset-manifest membership.
- Desert placement and asset mapping are reproducible. Tests verify bounds, dry-wash clearance, minimum spacing, terrain-following height offsets, and manifest membership.
- Village lot placement and modular building assembly are reproducible. Tests verify bounds, spacing, curved-street-facing orientation, seed independence, and catalogue-manifest membership. Modular wall substitutions are checked against catalogue bounds and pivot transforms; the brick wall variant uses a derived vertical offset to align with the plaster wall top.
- Forest, desert, and village validators check their own runtime-critical configuration and manifest constraints. Each environment owns its sampling and asset mapping.

### Presentation duplication

- Forest, desert, and village each build their own ground colour geometry and corridor/street mesh.
- This duplication is confined to composition presentation; terrain height and corridor calculations remain shared.
- Do not extract a generic presentation component yet. The village uses a modular street surface and a different palette, while forest and desert use different terrain materials. The shared field API is proven; a stable shared rendering contract is not.

## Follow-up candidates

1. Add a small desert config validator if desert configuration becomes user-editable or multiple desert presets are introduced. At minimum, validate positive finite cell size, sufficient neighbour-cell coverage, valid placement counts/attempts, finite terrain feature parameters, and positive asset-weight totals.
2. Reconsider shared ground/corridor presentation helpers only if a fourth environment demonstrates a stable common geometry contract.
3. Keep visual tuning (forest canopy palette, density, and ground dressing) separate from this architecture work.

The desert validator follow-up is now implemented in `src/compositions/desert-environment-v1/desert-config-validation.ts`, invoked before desert scene generation, and covered by six tests in `desert-config-validation.test.mjs`.

## Verification

Latest review workflow: [run #538](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49655803609)

- TypeScript check: passed.
- `npm run test:forest`: 39 passed, 0 failed. Includes shared world fields and forest, desert, village placement, fence alignment, and interchangeable wall-module tests.
- `npm run test:assets`: 7 passed, 0 failed.
- Village assets: 9 models, 48.52 MiB unique verified cache data.
- Village still-frame render and contact sheet: passed; actual rendered frame inspected from artifact `review-VillageEnvironmentV1-round-11`.
- The 2.1 mm brick/plaster wall height difference is corrected using catalogue bounds and pivot offsets; the regression test verifies ground-edge and top-edge alignment.
- Forest and desert render checks remain green in their earlier review runs.

The third environment confirms that the shared field, spatial-hash, and asset-batch contracts are reusable without another abstraction. Interchangeable modules also remain composition-local and can be aligned from catalogue geometry metadata. Branch is `review/procedural-world-village-v1`; nothing was merged.
