# Round 20 — shorter bluff and matte sea review

## Render
Round-20 still-frame render and contact sheet succeeded. TypeScript check passed. Inspected `element-000.png` and `element-180.png`.

## Three worst aesthetic problems

1. **The cliff still reads as one long rectangular wall.** The shorter segment and larger buttress offsets introduce more facets, but the main face remains almost continuous and horizontal in the camera view. The shape needs a more obvious plan-view turn or discrete headland mass, not further surface noise.
2. **The upper cliff silhouette is still too straight.** The land top forms a flat shelf above the wall, with only a mild inland hill behind it. The main rock silhouette is not yet a distinctive coastal headland.
3. **The scene remains too empty and diagrammatic.** The clean palette and uncluttered composition are an improvement, but the cliff, hill and lighthouse currently read as simple stacked shapes rather than a convincing coastal landscape.

## Improvements that held
- The large vertical water highlight is gone after switching to a matte standard material.
- The cliff top and land boundary now use matching z samples, removing the previous visible seam.
- The lower cliff has more readable faceted planes.

## Motion check
The camera slowly moves along the seaward face. The wall remains dominant and changes little across the sampled frames; the movement does not yet reveal a strong headland turn.

## Technical
- Render workflow succeeded.
- `npm run check` passed.
- No final MP4 requested or rendered.

## Decision
Do not add vegetation, rocks, birds, or additional decoration. The next visual attempt should change the landform construction and camera composition substantially, or pause this experiment rather than keep iterating on the same wall.
