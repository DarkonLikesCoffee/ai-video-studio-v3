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

No environment-specific placement concepts were found leaking into the shared world-field API.

### Determinism and placement

- Forest canopy and understory use separate seeded random generators. Tests verify seed independence, reproducible world placements, reproducible asset assignment, bounds, corridor clearance, spacing, and asset-manifest membership.
- Desert placement and asset mapping are reproducible. Tests verify bounds, dry-wash clearance, minimum spacing, terrain-following height offsets, and manifest membership.
- The spatial hash is correct when callers request enough neighbouring cells. Forest configuration validation checks this relationship for its placement layers. Desert currently relies on its fixed config values (`cellSize: 1.5`, `neighbourCells: 2`, `minimumSpacing: 2.2`); there is no equivalent general-purpose desert config validator yet.

### Presentation duplication

- Forest and desert each build their own terrain colour geometry and corridor mesh.
- This duplication is confined to composition presentation; the underlying terrain and corridor calculations are already shared.
- Do not extract a generic presentation component yet. The two environments have different surface materials and presentation settings, and a premature abstraction would add configuration surface without proving a stable common requirement.

## Follow-up candidates

1. Add a small desert config validator if desert configuration becomes user-editable or multiple desert presets are introduced. At minimum, validate positive finite cell size, sufficient neighbour-cell coverage, valid placement counts/attempts, finite terrain feature parameters, and positive asset-weight totals.
2. Reconsider shared ground/corridor presentation helpers only after a third environment demonstrates the same geometry contract.
3. Keep visual tuning (forest canopy palette, density, and ground dressing) separate from this architecture work.

The desert validator follow-up is now implemented in `src/compositions/desert-environment-v1/desert-config-validation.ts`, invoked before desert scene generation, and covered by six tests in `desert-config-validation.test.mjs`.

## Verification

Latest review workflow: [run #526](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49636888393)

- TypeScript check: passed.
- `npm run test:forest`: 22 passed, 0 failed. Includes shared world fields, forest config validation/generation, and desert generation.
- `npm run test:assets`: 7 passed, 0 failed.
- Forest still-frame render and contact sheet: passed.
- Desert configuration validation, still-frame render, and contact sheet: passed in [review render #528](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49642026336).

No implementation changes were required by this audit. Branch remains `review/forest-environment-v1`; nothing was merged.
