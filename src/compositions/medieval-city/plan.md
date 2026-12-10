# Medieval City — round 11 design plan

- **Style:** 3D medieval European town, stylized but architecturally varied.
- **Technique:** Deterministic procedural Three.js geometry in Remotion.
- **Goal:** Break the repeated-house template and give the plaza a deliberate civic layout without disturbing the camera path or cathedral composition.

## Architecture pass

The eight houses use four distinct façade archetypes distributed across both sides rather than one shared façade with only random colour and dimensions:
- **Merchant:** timber-framed façade with a projecting upper storey and balcony.
- **Stone townhouse:** broader, heavier masonry frontage with a three-window rhythm.
- **Narrow house:** taller, slimmer proportions and a single central window rhythm.
- **Shop:** lower two-storey frontage with a projecting shop canopy.

The archetypes are mixed on both sides. Seeded variation remains for dimensions, wall and roof colours, placement, and window details. The goal is varied silhouettes and façade rhythms, not a left-side/right-side colour split.

## Plaza layout

- The fountain is fixed at (-4.5, 0, -37), near the civic centre but offset from the cathedral's central portal sightline.
- The circular paving motif is moved to the same centre as the fountain so the feature belongs to the square rather than floating independently.
- The direct approach to the cathedral remains open; market stalls stay on the outer edges.
- The fountain is a secondary square landmark. The cathedral remains the primary visual destination.

## Review gates

1. Confirm the four house archetypes are visually distinguishable in the rendered frames.
2. Check both sides contain a mixture of forms; avoid mirrored or repeated sequences.
3. Confirm the fountain aligns with the paving motif and does not obstruct the cathedral portal.
4. Preserve the successful round 10 camera path and cathedral framing.
5. Run the TypeScript check, render frames 0, 90, 180, 270, 360 and 449, and inspect the actual PNGs/contact sheet before judging the round.
