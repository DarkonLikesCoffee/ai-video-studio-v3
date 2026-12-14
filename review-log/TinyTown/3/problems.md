# TinyTown — review round 3

## Visual findings (ranked)

1. **The proof scene is still sparse.** The two houses, street, foliage and wagon demonstrate reuse of ready-made models, but the open ground and limited unique props make it read more like an asset showcase than a fully populated town. This is a scene-composition limitation, not an asset-loading failure.
2. **The fox is visible along the road for the full travel path, but small at the wide camera distance.** Its position now avoids the foreground rock and wagon, and the Walk animation plays. A close-up or larger character would make animation quality easier to judge, but would change the establishing-shot composition.
3. **Modular buildings retain visible kit-piece seams.** The wall and roof pieces line up well enough for a proof, but there is no assembly/placement system yet to automatically enforce snapping, scale, and alignment.

## Motion and camera check

The fox now follows the centre of the road from left to right without crossing behind the rock or wagon in the sampled start, middle and end frames. The second pine is visible on the right, and foliage is more evenly distributed. The camera dolly remains continuous across the 13 sampled frames.

## Technical checks and measured output

- Round 3 GitHub Actions run completed successfully: asset preparation, metadata generation, selected-asset caching, TypeScript check, catalogue tests, 13 still frames, final MP4 render, media inspection and artifact upload.
- `npm run check` passed.
- `npm run test:assets` passed.
- Video: 1920×1080, 30 fps, 360 frames, 12.000 seconds, H.264.
- Final MP4: 8,241,253 bytes (about 7.86 MiB / 8.24 MB).
- Measured final video render time: 297.67 seconds (4 minutes 57.67 seconds).
- Selected asset cache: 135,469,783 bytes (about 129.2 MiB).
- The import step generated metadata for 40 curated models across 3 packs from 213 source files. Its temporary import set was 336.19 MiB; model binaries remain outside Git.
- The fox model has 12 named animation clips, including `Walk`.
- Three review rounds were recorded. No model binaries were committed.

## v1 conclusion

The small design has proved the core loop: a composition declares asset IDs, CI prepares and verifies the required models, the shared component loads static and animated GLTF models, and Remotion renders them reproducibly. The next limitation exposed by the proof is scene assembly and visual density, not a need for provider adapters, discovery, ranking, or extra system layers. Keep those out of scope until a real composition demonstrates that they are needed.
