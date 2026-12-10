# Medieval City — round 12 environment redesign

- **Style:** 3D medieval European town, stylized architectural realism.
- **Technique:** Deterministic procedural Three.js geometry in Remotion through the shared ThreeScene wrapper.
- **Goal:** Address the structural shortcomings exposed by round 11: a visually left-heavy fountain, an ungrounded cathedral, an empty horizon, a flat sky and awkward projecting house volumes.

## Architecture and plaza

- Shift the fountain and its concentric paving motif to x=+4.5 so they balance in the final oblique camera composition. Keep the central approach to the cathedral portal clear.
- Remove the broad mid-height jetty box that caused merchant houses to look malformed. Preserve archetype differences through scale, façade rhythm, roof silhouette, materials, shop canopies and balconies.
- Give the cathedral a broad stone foundation, raised plinth and five-step portal approach.
- Add four small town buildings around the cathedral quarter, plus a low distant roofline, to make the cathedral part of a settlement rather than an isolated prop.

## Sky and lighting

- Replace the flat background with a large vertex-coloured sky dome, warm near the horizon and cooler toward the zenith.
- Retain the warm late-afternoon key and cool fill; strengthen their separation modestly.
- No fog is used, because the previous fog implementation obscured the distant landmark.

## Review gates

1. Fountain and paving motif read as balanced from frame 449 and do not block the portal.
2. Cathedral visibly meets the ground through its plinth and steps.
3. Surrounding buildings frame, rather than compete with, the cathedral.
4. Sky has a readable gradient and atmospheric depth.
5. No malformed overlapping house volumes.
6. Run type-check; render and inspect frames 0, 90, 180, 270, 360 and 449.
