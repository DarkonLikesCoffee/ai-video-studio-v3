# Round 16 — mainland shoreline review

## Render
Round-16 render and contact sheet succeeded. TypeScript check passed. Inspected `element-000.png` and `element-180.png`.

## Three worst aesthetic problems

1. **The coast is still a long straight wall.** The current shoreline curve bulges inland at its centre, making the visible face appear almost horizontal across the frame. The central headland needs to project out toward the sea, not recede from it.
2. **The terrain behind the cliff remains a flat strip.** The inland ridge is too subtle to create a natural skyline; the land still reads as a green shelf.
3. **The cliff has insufficient geological depth.** Its surface is too uniformly lit and smooth. Broad rock ribs, stronger side lighting and a few large fractures are needed; small decorative detail is not.

## Motion check
The camera pans slightly along the coast, but the long wall dominates every sampled frame. The next pass should aim directly at a projecting headland point, making the curved shoreline read across the frame.

## Technical
- Render workflow succeeded.
- `npm run check` passed.
- No final MP4 requested or rendered.
