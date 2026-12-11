# MedievalCity — review round 16

## Round 16 changes

### World grounding
- Replaced the short foreground ground slab with one continuous terrain substrate extending from the near street through the rear quarter.
- Added a continuous paved precinct beneath the plaza and rear neighbourhood, plus an approach-road surface bedded into the substrate.
- Reworked the scattered cobbles so their bases meet the paving surface rather than hovering above it; extended the field through the full visible quarter.
- Added slightly oversized stone footings beneath the foreground houses, side-quarter buildings and rear buildings.
- Lowered the cathedral's bottom plinth to meet the terrain.

### Sky and sun
- Removed the three rectangular cloud cards.
- Moved procedural cloud generation into the sky-dome fragment shader using direction-projected noise and frame-driven drift. The cloud field has no card edges or finite plane boundaries.
- Simplified the sun to one disc behind the radial glow, removing the double-circle outline.

### Camera
- Pulled the closing camera position back and widened the field of view to give the fountain and cathedral spires more breathing room in the final frame.

## Verification

Pending: CI TypeScript check, WebGL shader compilation, six still renders and visual inspection of the resulting frames. Record actual outcomes and remaining issues below after inspection.
