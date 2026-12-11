# MedievalCity — review round 17

## Round 17 changes

### Cobblestone surface
- Replaced hundreds of independent, isolated paving blocks with one deterministic InstancedMesh batch.
- Built a staggered, tightly laid field of low-profile seven-sided stone pavers with seeded size, rotation and material-colour variation.
- Used a shared paved bed beneath the stones and preserved clean circular clearance around the fountain and its two paving inlays.
- Kept the pavers deterministic and render-efficient rather than creating one React mesh/material per stone.

### Cathedral front gable
- Added a correctly positioned full-width stone gable face in front of the nave roof's exposed end geometry.
- Reworked the small front cornice and cross offsets so the facade reads as one continuous masonry surface above the rose window.

### Lighting
- Increased the directional light's shadow filter radius to soften the hard plaza shadow edges while preserving the warm key light.

## Verification and visual review

- `npm ci`: passed.
- TypeScript project check: passed.
- Six requested WebGL still frames: rendered successfully.
- Contact sheet: rendered successfully.
- The round 17 render artifact was uploaded successfully.
- Workflow run: [48784572592](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48784572592).
- No final MP4 was requested in this review round.

### Improvements confirmed in rendered frames

1. **Paving:** the scattered raised blocks are now a continuous, staggered paving field. The surface reads as laid stone rather than loose debris. A single InstancedMesh keeps the repeated geometry batched.
2. **Cathedral front:** the exposed black roof end is covered by a stone gable face that visually connects the roofline to the facade. The large black triangular seam is gone.
3. **Shadows:** the directional shadow edges are softer than in round 16, while the warm late-afternoon key light and clear shadow direction remain.

### Remaining limitations

1. The cobbles are still stylized and somewhat oversized, with a regular faceted profile. They need a smaller, rounder silhouette and more organic variation to look like natural medieval setts.
2. The new gable face is structurally cleaner but plain. It needs restrained architectural treatment, such as a moulded stone border or a small inset detail, without reintroducing the roof intersection.
3. The plaza still has a broad, dark directional shadow. The edge is softer, but the sun angle and shadow contrast remain dramatic.
4. The surrounding houses and cathedral walls still rely on simple colour blocks and need surface/material variation.

### Next pass priority

Refine the paving stones toward smaller, rounder setts; add restrained stone detailing to the cathedral gable; then balance shadow contrast and introduce material variation to the facades.
