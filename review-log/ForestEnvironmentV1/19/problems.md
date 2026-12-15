# ForestEnvironmentV1 — round 19

## Three largest aesthetic problems

1. **The autumn leaf tint is too dark.** Multiplying the original green leaf map by a red/orange instance colour produced muddy, nearly black foliage. The next round needs to remap the leaf texture's luminance to an autumn hue instead of multiplying the green RGB channels.
2. **The ground layer is too sparse.** The target of 1,500 generic understory placements still leaves large bare areas, especially in the ground-only inspection view.
3. **The close-up view is not clearly labelled.** The camera switches to the fifth view, but the overlay clamps its label to the fourth view.

## Technical review

- Asset download and SHA-256 verification passed.
- `npm run check` passed.
- `npm run test:assets` passed.
- All five review frames rendered and uploaded successfully.
- Deciduous tree GLTFs expose separate `Bark_NormalTree` and `Leaves_NormalTree` primitives, so foliage-only treatment is feasible.

## Motion check

This is a static five-view environment review. There is no moving subject, so facing/travel-direction checks are not applicable.
