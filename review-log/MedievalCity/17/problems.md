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

## Verification

Pending: TypeScript validation, six WebGL still renders, contact sheet and inspection of the rendered paving, roof front and plaza shadows.
