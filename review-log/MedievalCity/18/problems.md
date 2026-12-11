# MedievalCity — review round 18

## Round 18 changes

### Cobblestone surface
- Reduced the diameter and profile of the individual setts and changed the shared geometry to a nine-sided bevelled form.
- Increased course density and added a wider range of seeded rotation and scale, keeping the stones in staggered rows.
- Retained one InstancedMesh batch and the existing paving bed, road and fountain clearance.

### Cathedral front gable
- Added a restrained stone moulding along both triangular slopes and the lower course.
- Added a small central inset stone detail to break up the formerly blank triangular infill.
- Preserved the repaired gable face and kept all trim ahead of the front plane.

### Lighting
- Increased hemisphere and frontal fill illumination.
- Slightly reduced the warm directional key to lift the plaza shadows while preserving the sunset direction and colour.
- Kept the softened shadow radius from round 17.

## Verification and visual review

- `npm ci`: passed.
- TypeScript project check: passed.
- Six requested WebGL still frames: rendered successfully.
- Contact sheet: rendered successfully.
- Round 18 artifact: uploaded successfully.
- Workflow run: [48785680251](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48785680251) — success.
- No final MP4 was requested in this review round.

### Improvements confirmed in rendered frames

1. **Paving scale:** the smaller nine-sided beveled setts are visibly less oversized than round 17. Their staggered layout reads as a tighter cobbled surface, especially in the opening approach and plaza reveal.
2. **Cathedral gable:** the triangular front now has a continuous sloped stone moulding and base course. The small inset gives the otherwise blank infill a focal detail, while the old exposed roof-end seam remains concealed.
3. **Light balance:** the additional hemisphere and frontal fill lift the plaza and building faces. The warm sunset key remains visible and the shadow boundary is less severe than in round 17.

### Remaining limitations

1. The cobbles still have a noticeable repeated staggered pattern. Their polygon edges and regular spacing are stylized; more irregular stone shapes and subtle joint variation could make the road feel less tiled.
2. The little square boss/inset in the gable is functional as a focal point but slightly isolated. It may benefit from a more integrated carved relief treatment.
3. The plaza still has a broad directional shadow across its foreground. It is lighter than before but remains a dominant shape.
4. The houses and cathedral towers are still quite plain, with large uninterrupted wall surfaces and limited material texture. A future pass should add subtle masonry/plaster variation and more architectural articulation without adding clutter.

### Motion and continuity check

The camera advances toward the cathedral along the approach, moving primarily along negative Z from the foreground street into the plaza, with a modest rightward shift near the final framing. The camera's viewing direction stays aligned with the cathedral. The review samples show the intended progression from the narrow street to the open plaza and final frontal reveal; no frozen subject or independently animated camera loop was introduced.

### Next pass priority

Improve wall and roof material variation, give the town blocks more individual character, and refine the paving pattern's irregularity. Keep the current ground continuity, corrected gable and final camera framing intact.
