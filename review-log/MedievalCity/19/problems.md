# MedievalCity — review round 19

## Round 19 changes

### Procedural surface materials
- Added deterministic 128×128 albedo and bump texture pairs, generated once through a memoized material set.
- Added staggered masonry courses, mortar lines, varied stone tones and restrained bump relief for the cathedral nave/front, towers, stone houses, selected quarter buildings, rear buildings and fountain.
- Added low-contrast plaster mottling and fine relief for plaster houses and selected quarter façades. Existing wall palette colours remain the material tint.
- Added staggered terracotta roof tiles with dark joints and subtle relief. Added explicit UVs to the shared gabled-roof geometry so the roof planes receive the tile pattern.
- Added subtle pitted relief to the instanced cobbles without multiplying their existing seeded albedo colours.
- Set colour maps to sRGB and bump maps to non-colour data space. All pattern generation is deterministic and does not run per frame.

## Verification and visual review

- Initial TypeScript check found strict optional-property and tuple-indexing issues in the new texture material code. These were corrected before sign-off.
- Final `npm run check`: passed.
- Final six requested WebGL still frames: rendered successfully.
- Final contact sheet: rendered successfully.
- Final review artifact: uploaded successfully.
- Final workflow: [48789232953](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48789232953) — success.
- No final MP4 was requested in this review round.

### Improvements confirmed in the final rendered frames

1. **Masonry:** the cathedral nave/front, towers, stone houses, rear buildings and fountain now have visible staggered stone courses, mortar joints and subtle relief. The wall colour palettes remain readable beneath the texture.
2. **Plaster:** selected houses and quarter façades have restrained mottling rather than perfectly uniform flat fills.
3. **Roofing:** the pitched roof geometry now has explicit UVs and a staggered tile/joint pattern. The effect remains stylized, and on some darker roofs it is subtle at the current camera distance.
4. **Paving:** the first texture render exposed flat, coin-like setts. Those were replaced with tighter, rounder low-poly sphere setts and the six final frames were rendered again. In the final images the stones have domed volume and read more like laid medieval cobbles than isolated discs or pointed crystals.
5. **Fountain:** the stone bowl, rim and central column now share the masonry surface treatment, which ties it more closely to the surrounding architecture.

### Remaining limitations

1. Texture repetition is still visible on large surfaces, particularly the cathedral towers and some town façades. The UV scale and orientation should be varied by surface rather than applying one repeat to every face.
2. The roof tiles are not equally legible on all roofs; the darker slate roofs still read mostly as solid silhouettes from the current camera distance.
3. The cobbles are more convincing, but the staggered courses are still regular. They are deliberately stylized rather than a physically irregular hand-laid surface.
4. The overall architecture remains simple and repetitive. The next important quality gain should come from distinctive building silhouettes and more articulated façades, not from making the procedural textures noisier.
5. The plaza still has a broad directional shadow. Its contrast is improved from earlier rounds but remains part of the image's visual hierarchy.

### Motion and continuity check

The camera advances toward the cathedral primarily along negative Z, with a modest rightward shift near the plaza reveal. The same six temporal samples preserve the intended progression from narrow street to open square and final cathedral view. No new independent animation loop or non-deterministic material generation was introduced.

### Next pass priority

Round 20 should focus on architectural variety and deliberate façade detailing across the surrounding town, while retaining the current ground, materials, gable repair, sky and camera framing. Avoid another broad texture pass unless a concrete defect is visible.
