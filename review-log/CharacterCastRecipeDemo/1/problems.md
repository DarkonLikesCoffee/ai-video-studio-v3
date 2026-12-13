# CharacterCastRecipeDemo — round 1

Frames inspected: 0, 30, 120, 225, 360, 449.

## Three worst aesthetic / integration problems

1. **The requested characters were absent from the render.** The Orbital Hangar adapter preserved both selections, but the world component had imported the cast renderer without mounting it in the ThreeScene. Round 2 mounts it after the environment geometry.
2. **The original environment camera was composed for a shuttle inspection, not a human-scale story.** Its final camera position advanced past the initial foreground character anchors while looking high toward the rear of the hangar. Round 2 moves both actors into the visible working area and gives this character-led example a lower, closer camera path.
3. **There was no human scale reference in the hangar.** With no visible crew, the shuttle and surrounding structure felt oversized and the scene had no readable activity. Round 2 uses two differentiated technicians (worker and flight-suit silhouettes) with Interact and Wave clips to establish scale and intent.

## Motion check

No character motion could be reviewed because the cast was not mounted in the first render. The camera moves from the hangar entrance toward the shuttle along the hangar's negative-Z axis. Round 2 keeps the characters within the camera's view across the shot.

## Technical issues

- Recipe validation and adaptation preserved the two character selections.
- The GLB assets and renderer loaded without a rendering exception.
- The issue was in scene composition: the character cast renderer was not mounted in HangarWorld and the default camera path did not frame floor-level characters.
