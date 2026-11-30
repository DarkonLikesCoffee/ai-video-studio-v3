# ProceduralForestValley — review round 6

## Findings from round 5

- The mountains now appear in the opening view, but are too faint through the current atmospheric fog.
- The final view has connected mountain foothills and no longer shows isolated floating mountain meshes.
- The river still ends abruptly in the visible valley.
- The terrain mesh is translated in world space, but its height field was sampled using local z coordinates. River, trees, and mountain placement sample the height field using world z coordinates. This creates a coordinate-space mismatch.

## Changes made for round 6

- Sample terrain elevation using the corresponding world-space z coordinate.
- Extend the terrain farther into the distance to provide a continuous ground surface beneath the river and mountain range.
- Extend the river farther into the distant valley.
- Extend the forest distribution to cover the added terrain.
- Increase fog's far distance slightly so the mountain silhouettes read more clearly in the establishing shot.

## Problems to verify

1. River must sit on the terrain without disappearing beneath it or ending as a blunt strip in the visible scene.
2. Tree trunks must meet the terrain consistently on both valley slopes and distant ground.
3. Mountain bases must remain grounded.
4. Mountains should be legible in the opening without dominating the valley.
5. No abrupt terrain boundary should appear during the flight.

## Motion check

Inspect frames 0, 90, 180, 270 and 449, plus the full contact sheet.

## Technical status

Pending round-six render and visual inspection.
