# MedievalCity — review round 4

## Round 3 assessment

The six-frame render confirms the revised camera endpoint preserves the cathedral silhouette much better. The composition is now adequate to stop spending another round on camera distance.

The three largest remaining aesthetic problems are:
1. The cathedral reads as a shallow front elevation; it needs a longitudinal nave, crossing mass, articulated side walls, buttresses, and a more deeply modelled entrance.
2. The houses remain generic plaster boxes with simple roof slabs and attached rectangular windows; they need selective timber framing, pointed window openings, stone plinths, and small façade projections to establish medieval character.
3. The market stalls are bare tables with flat tops; they need a more legible canopy/merchandise silhouette and better integration into the square.

## Round 4 changes

- Added selective exposed timber framing, pointed-arch window surrounds, stone plinths, and projecting balcony details to the house façades.
- Rebuilt the cathedral massing with a long nave, crossing, twin tower details, nested pointed portal, rose-window tracery, and side buttresses.
- Added simple produce forms to the market stalls to improve their read at street level.

## Motion check

The camera continues travelling forward along the street toward the cathedral, with a slight lateral bend and rise. The landmark remains the forward-facing focal subject throughout the sampled sequence. This round changes static architecture, not the camera path.

## Technical checks

The first architecture commit was followed by a placement correction: pitched roofs are positioned at the building eaves, and tower lancet openings are raised into the tower shafts.

The first round 4 type-check exposed a strict TypeScript error: indexed produce-colour lookup was inferred as possibly undefined. The colour tuple is now declared `as const`, preserving a non-optional colour type.

The corrected type-check and six-frame render are pending. Visual quality must be assessed from the resulting PNGs before further changes are selected.


Round 4 retry: `composition=MedievalCity frames=0,90,180,270,360,449 round=4 final=false`.


## Round 4 visual review

The round 4 render type-checked and rendered all six requested frames. The final square frame shows the cathedral silhouette fully in view, but the composition still reads as a stylized blockout: broad unmodulated stone surfaces, a flat nave roofline, bare market tables, and even lighting with little atmospheric depth.

## Round 5 changes

- Added a pitched nave roof and restrained stone cornice details to strengthen the cathedral silhouette.
- Reworked the market stall profile with sloped fabric canopies, supports, and a rear counter so the stalls read as structures rather than tables.
- Added a warm directional key, cool fill, hemisphere illumination, and restrained distance fog to create more depth and separation without changing the camera path.
- Keep the camera and house layout fixed in this pass so the visual changes can be judged independently.
