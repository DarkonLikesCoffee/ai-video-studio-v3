# MedievalCity — review round 19

## Round 19 changes

### Procedural surface materials
- Added deterministic 128×128 albedo and bump texture pairs, generated once through a memoized material set.
- Added staggered masonry courses, mortar lines, varied stone tones and restrained bump relief for the cathedral nave/front, towers, stone houses, selected quarter buildings, rear buildings and fountain.
- Added low-contrast plaster mottling and fine relief for plaster houses and selected quarter façades. Existing wall palette colours remain the material tint.
- Added staggered terracotta roof tiles with dark joints and subtle relief. Added explicit UVs to the shared gabled-roof geometry so the roof planes receive the tile pattern.
- Added subtle pitted relief to the instanced cobbles without multiplying their existing seeded albedo colours.
- Set colour maps to sRGB and bump maps to non-colour data space. All pattern generation is deterministic and does not run per frame.

## Verification

Pending: TypeScript validation, six WebGL still renders, contact sheet and inspection of masonry scale, plaster variation, roof tile UVs, fountain material and surface colour balance.
