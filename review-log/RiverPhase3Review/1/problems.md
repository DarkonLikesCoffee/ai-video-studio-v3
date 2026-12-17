# River Phase 3 visual review — round 21

Render: [GitHub Actions run 50153791171](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50153791171)  
Artifact: [review-RiverPhase3Review-round-21](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/50153791171/artifacts/17162146855)  
Output: four 1920×1080 PNG stills (frames 0–3).

## Iterations and defects

- The first custom ear-clipping implementation produced dark streaks. It was replaced with Three.js's Earcut-backed ShapeUtils triangulation and footprint-area conservation.
- Redundant collinear boundary samples caused degenerate Earcut faces and a faint internal seam. The final generator removes only collinear points lying between their neighbours before triangulation, rejects any remaining degenerate face, and verifies that triangle area covers the exact Phase 1 footprint.
- Inserting every generated centreline station into the interior triangulation introduced additional seams, so that strategy was removed. Boundary and refinement vertices still obtain their elevation exclusively from the Phase 2 authoritative profile sampler. The review mesh uses a 0.75-world-unit maximum horizontal triangle edge.
- Added profile-derived finite-difference vertex normals (0.25-world-unit sample step), plus validation for finite/unit/upward normals, profile-elevation agreement, bed clearance, unique faces, complete footprint area coverage and triangle edge bounds.
- Increased review terrain tessellation and changed the low oblique camera to look downstream along the river so the longitudinal fall is unmistakable.

## Final visual inspection

- Frame 0: elevated overview of the straight descending river, with variable channel width.
- Frame 1: low downstream oblique view; the upstream-to-outlet elevation fall is clearly visible.
- Frame 2: elevated curved/S-shaped channel; the water remains within the validated channel outline through the bend.
- Frame 3: close-up of the water surface, channel edges and variable-width section.

All four final images were inspected. The previous internal diagonal seam is no longer visible after collinear contour cleanup. No water floating outside the channel, open terminal caps, inverted faces, degenerate triangles, or obvious terrain/water intersections were visible. Automated mesh validation also confirms the generated surface matches the authoritative profile at every Float32 vertex and remains above the Phase 2 bed.

## Remaining visual limitation

The review water material is opaque, so the bed itself is occluded beneath the surface; bed clearance is verified numerically against the Phase 2 bed profile, while the adapted terrain and banks remain visible around the water. A cutaway view of the submerged bed is not included in this phase.

Verdict: Phase 3's sloped water surface is visually demonstrated for straight and curved rivers, with the final four 1920×1080 views free of the earlier triangulation seam.
