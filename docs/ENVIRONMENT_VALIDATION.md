# Pre-render environment validation

Run this before committing or pushing a new procedural environment:

```sh
npm run validate:environment
```

The command discovers every `*-config.ts` module under `src/compositions/`. It identifies the existing validator from the imported config contract (`ForestConfig`, `DesertConfig`, or `VillageConfig`), so forest-derived environments can use custom names such as `snowy-pine-config.ts` without adding another validator or changing their algorithms. It requires the composition component ID to be the PascalCase form of its directory name (for example, `snowy-pine-forest` becomes `SnowyPineForest`) and checks that ID in `src/Root.tsx`.

It does not impose the natural-scatter contract on Village. Each existing validator remains the source of truth for its environment-specific settings and shared world/scatter constraints.

For one environment, pass its directory name or composition ID:

```sh
npm run validate:environment -- forest-environment-v1
npm run validate:environment -- desert
npm run validate:environment -- village
npm run validate:environment -- SnowyPineForest
```

The command checks each manifest against `src/shared/assets/catalogue.json`, supplies both ID sets to the existing config validator, checks that the environment component has a matching `<Composition id="...">` in `src/Root.tsx`, then runs `tsc --noEmit` to catch missing modules, incorrect imports, and TypeScript errors. It reports every detected issue with its source file and exits non-zero if any check fails.

Validation is intentionally offline and does not download assets, construct scatter placement lists, launch Remotion, or render frames. It validates source declarations and config contracts, not actual asset-cache availability or visual quality.

In CI, the review workflow runs this command after Node dependencies are installed and before selected-composition asset setup and rendering. Run it locally before changing `.github/review-render-trigger`.
