# River Phase 3 visual review — final boundary check (round 23)

## Corrected original render references

The original round-21 render is [GitHub Actions run 50154257454](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50154257454), and its artifact is [review-RiverPhase3Review-round-21 (17162454026)](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50154257454/artifacts/17162454026). The earlier links in this log incorrectly pointed to run 50153791171.

## Final comparison renders

Render: [GitHub Actions run 50158492764](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50158492764)  
Artifact: [review-RiverPhase3Review-round-23 (17163937360)](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50158492764/artifacts/17163937360)  
Output: four inspected 1920×1080 PNG stills (frames 0–3).

## Investigation and diagnosis

- The water and terrain mesh generators passed their existing validation: the water mesh covers the exact Phase 1 footprint, uses the Phase 2 profile evaluator, has valid upward faces and normals, and maintains positive bed clearance. The terrain adapter defines the channel bed below the water surface by the authored bed depth; the water and bed are not coplanar at the channel edge.
- The review scene does not configure any light with `castShadow`. The dark marks therefore are not shadow-map acne.
- Removing the water material's polygon offset for diagnostic round 22 did not remove or materially change the marks. The original material setting was restored for round 23; no depth-bias workaround remains as a proposed fix.
- Replacing regular-grid averaged terrain normals with finite-difference normals sampled from the same authoritative `adapter.heightAt` function improved consistency of bank lighting, but the small marks remained at the same grazing-angle shoreline locations.
- The marks are confined to the projected water-sheet contour in the low downstream oblique view. There is no corresponding interior seam, missing face, invalid winding, or discontinuity in the validated water mesh. The evidence points to screen-space edge-coverage aliasing at the zero-thickness water-sheet silhouette against the lower channel bed, rather than z-fighting, terrain/water intersection, shadow-map acne, or triangulation defects. The current Phase 3 surface has no vertical side-wall geometry, so the contour is an open sheet edge.

## Final image inspection

- Frame 0: straight river elevated overview; variable width and both terminal caps remain visible.
- Frame 1: straight river low downstream oblique; longitudinal fall remains clear. The small dark edge marks are still visible at portions of the silhouette; they have not disappeared.
- Frame 2: curved river elevated view; the water remains within the channel footprint through the bend and the terminal caps remain closed in plan view.
- Frame 3: channel-edge close-up; surface remains correctly positioned relative to the channel boundary.

The final render completed successfully and all four actual PNGs were inspected. No new interior triangulation seams, water outside the footprint, open plan-view caps, inverted faces, or degenerate triangles were observed. The shoreline specks remain a minor screen-space silhouette artifact; this review does not claim they have been eliminated.

## Files changed in this focused correction

- `src/shared/three/environment/RiverTerrainMesh.tsx`: compute smooth terrain normals from finite differences of the authoritative Phase 2 height adapter instead of grid-triangle averaging. This changes rendering normals only; terrain heights and Phase 2 semantics are unchanged.
- `.github/review-render-trigger`: request round-23 review frames. No GitHub Actions workflow definition was changed.
- `review-log/RiverPhase3Review/1/problems.md`: correct the round-21 run/artifact hyperlinks and record this investigation and round-23 inspection.

The water renderer and water-surface geometry generator are unchanged in the final tree. No Phase 1 contracts, Phase 2 terrain/profile behavior, lake renderer, forest preset, or forest-water integration were modified.

Verdict: Phase 3 remains visually valid for straight and curved rivers. The four-view artifact is current and inspected. A true elimination of the remaining low-angle silhouette specks would require a separately designed shoreline/side-wall treatment or a renderer-level edge-coverage strategy; neither is introduced here because it would change the surface-boundary presentation beyond this focused correction.
