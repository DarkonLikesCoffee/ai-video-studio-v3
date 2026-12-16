# Stylized swamp environment · review plan

## Intent
A dense low-poly wetland with shallow olive water, muddy hummocks, tree islands, cattails, cypress knees, twisted trunks and fallen timber. This is a static environment study delivered as three stills.

## Technique and asset policy
Three.js through the project's Remotion ThreeCanvas runtime. Use the existing environment field engine and seeded scatter sampler. Reuse models from the current Stylized Nature MegaKit catalogue for broadleaf canopy, shrubs, grasses, fern-like ground cover, mushrooms and rocks. Construct only marsh-specific reeds, knees and logs with local Three.js geometry. No external sources, imported packs or new catalogue entries.

## Composition and depth
A gently uneven 132m basin, connected shallow pools and muddy tree islands. A meandering open channel is retained as a sightline rather than a path. Dense vegetation forms layered silhouettes at different distances.

## Palette and atmosphere
Dark peat brown and deep olive earth, muted sage/teal water, moss green and subdued yellow-green foliage. Cool gray-green fog and soft warm directional light with cool fill. Keep contrast restrained and distant trees softly veiled.

## Three camera stills
1. Ground-level across the swamp with a reflective pool and layered silhouettes.
2. Inside the vegetation, framed by reeds and understory.
3. Elevated wide diagonal overview showing the water and tree-island layout.

All three renders share one prepared deterministic world, asset batches and lighting. Only camera position, target and field of view change.
