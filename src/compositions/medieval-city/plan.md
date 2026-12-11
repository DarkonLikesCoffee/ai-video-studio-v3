# Medieval City — round 13 urban composition redesign

- **Style:** 3D medieval European town, stylized architectural realism.
- **Technique:** Deterministic procedural Three.js geometry in Remotion through the shared ThreeScene wrapper.
- **Goal:** Fix the failed final composition from round 12 and make the cathedral feel embedded in a settlement, rather than adding isolated props around it.

## Urban layout

- Arrange two flanking rows of smaller townhouses along the cathedral quarter, beyond the nave buttresses. Fronts face inward toward the cathedral and plaza.
- Replace the distant cone-like ridge with an actual, low-contrast rear row of gabled town buildings.
- Keep a clear open apron in front of the cathedral; the surrounding blocks define the square instead of filling its centre.
- Move the final camera position back toward the centreline. The fountain stays at its established world position; camera framing, not prop movement, should keep it inside the final shot.

## Cathedral and housing

- Reduce the footprint and slab thickness of the cathedral foundation so it reads as a stone plinth rather than a giant platform.
- Narrow the portal stair flight to a proportion that belongs to the entrance.
- Replace the oversized cross-like rooftop ornament with a small, clearly recognizable church cross.
- Simplify merchant timber framing: retain corner posts and floor beams, remove oversized diagonal X braces.

## Camera

- Keep the established approach and plaza reveal.
- Reduce the final lateral offset from x=18 to x=10 and lower the final look target from y=14 to y=11. This should preserve an oblique reading of the nave while avoiding the fountain clipping and oversized right-side foreground building at frame 449.
- No changes to the composition duration or frame rate.

## Review gates

1. At frame 449, the fountain must be fully visible and not clipped by the frame.
2. No single foreground house should dominate or block the cathedral quarter.
3. Surrounding buildings must read as town blocks and gabled rooftops, not isolated cubes or angular hills.
4. The cathedral base and entrance stairs must feel proportional.
5. The church cross must read as a cross rather than an antenna.
6. Render and inspect frames 0, 90, 180, 270, 360 and 449; complete TypeScript validation before visual sign-off.
