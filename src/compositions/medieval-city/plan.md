# Medieval City — scene plan

- **Style:** 3D; chosen for this environment benchmark because the scene depends on architectural scale, street-level perspective, occlusion, and a moving camera.
- **Technique:** Deterministic procedural Three.js geometry in Remotion, using shared primitives and instancing where useful. No hand-drawn SVG scenery and no external image planes.
- **Purpose:** Test whether the Forest Valley workflow can produce a materially different environment with coherent architecture, readable street composition, convincing depth, and a continuous camera move.

## Scene 01 — Old town to cathedral square (450 frames / 15 seconds / 30 fps)

- **Story:** Begin beneath a narrow old-town street, move forward between close timber-and-stone buildings, pass a small market street, then emerge into a broad cathedral square with the cathedral as the dominant landmark.
- **Palette:** Warm limestone and weathered plaster; dark timber; muted terracotta roofs; aged slate; restrained burgundy and ochre fabric; cool blue-grey shadows; late-afternoon amber sunlight.
- **Environment:** A winding cobbled street with irregular stone paving, multi-storey façades, timber-framed upper floors, varied rooflines, chimneys, shutters, recessed doors, small balconies, hanging shop signs, awnings, market stalls, street lamps, a fountain, and a distant cathedral with nave, transept, tower, rose window and buttresses.
- **Composition:** Strong foreground framing from close façades; midground street furniture and market stalls; cathedral silhouette held in the background and revealed progressively. Avoid a symmetrical corridor of identical boxes.
- **Camera:** One continuous forward dolly with a gentle bend and slight rise, looking down the street. The camera emerges into the square and settles on the cathedral without stopping.
- **Motion:** Frame-deterministic camera path; subtle cloth/awning movement and hanging sign sway derived from frame number. No wall-clock animation or random values during render.
- **Sound:** Silent environment benchmark; audio intentionally out of scope.
- **Transition:** One uninterrupted shot; no title card or hard cut.

## Review criteria

1. Does the street read as a coherent old town rather than repeated primitive blocks?
2. Do rooflines, façades, paving and street furniture create convincing depth and scale?
3. Is the cathedral revealed clearly and does it anchor the square?
4. Does the camera move through the space rather than merely zoom?
5. Are all sampled frames composed well, without clipping, floating props, or obvious geometry repetition?
6. Does the scene type-check and render under the pinned WebGL stack?
