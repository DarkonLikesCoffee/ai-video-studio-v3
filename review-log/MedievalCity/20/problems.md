# MedievalCity — review round 20

## Round 20 changes

### Architectural variety
- Added a restrained stone base course and segmented corner quoins to the street-facing townhouse façades.
- Added shallow sill/lintel courses aligned to the existing window bands.
- Reworked entrance presentation with stone jambs, a headstone and a threshold, so doorways read as openings set into the façade rather than flat dark panels.
- Kept timber framing limited to merchant/shop archetypes and integrated secondary horizontal details around upper openings.
- Increased roof pitch only on narrow houses to create a more varied roofline without changing the town layout.
- Replaced small floating chimney blocks with compact masonry stacks seated on the roof mass, including a cap.

## Scope preserved
- Cathedral, fountain, ground/paving, plaza layout, sky and lighting remain unchanged.
- Camera path and frame-driven animation remain unchanged.
- New placement is deterministic and uses simple surface materials.

## Verification and visual review

- `npm ci`: passed.
- `npm run check`: passed.
- Six requested WebGL still frames: rendered successfully.
- Contact sheet: generated successfully.
- Workflow run [48809393906](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48809393906): success.
- No final MP4 was requested in this review round.

## Visual review — inspected frames 0, 90, 180, 270, 360 and 449

### Improvements confirmed
1. Doorway surrounds and horizontal sill courses make the street-facing façades more legible.
2. The street-to-cathedral-square reveal remains continuous; the cathedral is unobstructed in the plaza and the final two samples hold a clear central landmark.
3. Narrower-house roof variation and roofline stacks add silhouette differences without changing the town layout.

### Remaining problems, ranked by impact
1. **Corner quoins are too prominent.** In frames 0 and 270 the pale blocks protrude from the nearest façades like large applied tabs. Their size and spacing dominate the perspective edges and feel less integrated than masonry corner stones should.
2. **The opening side elevations are too blank.** The large near walls at frame 0 have almost no openings, so they read as broad empty boxes and occupy much of the composition. Add a small number of appropriately scaled side-facing windows.
3. **The sun disc is too hard and graphic.** At frames 270 and 360 the pale circular disc is clearly separated from the soft surrounding glow. Reduce its size and contrast so it sits more naturally inside the sunset.
4. **The scene remains intentionally stylized.** Market stalls and distant houses still read as simple low-poly masses. Do not attempt a broad rebuild in the final pass; preserve the strongest cathedral-square composition and refine only the most visible defects.

### Motion/composition review
- The camera progression from the narrow street into the square works. Frame 270 is an effective transition and frames 360/449 provide a readable final reveal.
- Camera movement is currently linear in path parameter. A restrained ease-in/ease-out should make the 15-second shot feel more deliberate and settle naturally at the final composition.



1. Façades read as distinct architectural compositions rather than repeated boxes.
2. Quoins, sill courses and door surrounds align with openings and do not look oversized.
3. Timber framing remains restrained and structurally plausible.
4. Narrow-house roof pitch and chimneys create silhouette variety without floating or awkward intersections.
5. The established camera reveal, cathedral framing, fountain and atmosphere remain intact.
