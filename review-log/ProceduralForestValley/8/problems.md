# ProceduralForestValley — review round 8

## Findings from round 7 visual inspection

- The dark ground patches are broad dark bands following the terrain's rolling height field. They are not separate objects; they are strong lighting/shading changes across the terrain normals, exaggerated by high-frequency height variation.
- The river reads as a narrow, flat, uniform blue ribbon with no visible depth, banks, shallow edges, reflections, or surface detail.
- The meadow and flowers are a clear improvement and should be preserved.

## Changes made for round 8

- Reduce the frequency and amplitude of the terrain's small height undulations to prevent harsh dark shading bands.
- Reduce high-frequency terrain color variation and increase soft ambient fill while slightly lowering the key directional light.
- Build a wider river system with a darker riverbed, a multi-lane water surface with shallow-to-deep color variation and subtle geometric ripples.
- Add a natural irregular width profile and a field of small shoreline stones and gravel.
- Keep a clear vegetation buffer around the river and preserve the camera flight.

## Problems to verify

1. Dark bands should be reduced and read as gentle terrain form rather than black patches.
2. The river should read as a real small mountain stream, not a flat blue strip.
3. Water must remain aligned to the riverbed and not intersect the terrain.
4. Shore stones must remain outside the main water channel.
5. The river should remain continuous and readable through the whole camera move.
6. No regressions in grass, flowers, mountains, or cloud rendering.

## Motion check

Inspect frames 0, 90, 180, 270 and 449, plus the full contact sheet.


Round-eight render trigger.

## Build correction

- The first round-8 workflow exposed a stale duplicate River component left behind after the replacement river system was added. Removed the obsolete component; the new riverbed, water surface and shoreline implementation remains intact. Re-run type-check and visual review.
