# Shared camera-path extraction regression check

This is a technical regression replay, not a new aesthetic review round. The environment designs and camera paths are frozen; the refactor should preserve their existing output.

## Medieval City

- Reuse the frozen round-21 sample frames: 0, 90, 180, 270, 360 and 449.
- Preserve all five camera-position control points and all four look-target control points.
- Preserve the existing smoothstep easing and frame-to-progress mapping.
- Keep the composition-level camera controller as the only camera writer; disable the wrapper's redundant linear rig.

## Forest Valley

- Reuse the established round-8 sample frames: 0, 90, 180, 270, 360 and 449.
- Preserve all four camera-position control points and all four look-target control points.
- Preserve linear progress and the existing frame-to-progress mapping.

## Acceptance

- TypeScript check passes.
- Both environments render the six selected frames and their contact sheets.
- Inspect the opening, middle and final camera framing for unexpected changes.
- No aesthetic changes or additional review rounds are in scope.
