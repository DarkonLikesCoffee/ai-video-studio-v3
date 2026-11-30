# Coastal Cliffs — scene plan

## Direction
- User-approved experiment: a new procedural Three.js environment, materially different from the forest valley.
- Technique: procedural Three.js geometry and instancing in Remotion's WebGL renderer. No downloaded models or image backplates.
- Runtime target: 15 seconds, 450 frames, 30 fps, 1920×1080.

## Environment and composition
A bright Mediterranean coastline viewed from a low aerial camera just offshore. The sea fills the left and lower planes; an irregular coast of stratified limestone cliffs and green headlands runs through the right side. A lighthouse is the clear landmark, with offshore sea stacks, distant headlands, scattered pines, coastal shrubs and wild grass providing scale.

## Visual hierarchy
1. Foreground: textured water, moving glints and a shoreline foam band.
2. Midground: stratified cliff faces, a readable lighthouse, sea stacks and coastal plants.
3. Background: receding headlands, sky, sun and atmospheric haze.

## Palette
Deep marine blue, clear turquoise, warm limestone, muted Mediterranean green, pale sky blue and warm sunlight. Avoid the grey/cloudy mood from the earlier valley iteration.

## Motion and camera
A continuous frame-deterministic aerial drift follows the coastline. The camera gradually rises and advances, revealing the lighthouse and the coast beyond. Small bird silhouettes cross the sky; water glints drift slowly. No hard cuts or independent real-time animation loop.

## Lighting and materials
Warm directional sun, cool sky fill, gentle ambient contribution, distance fog, rough PBR limestone and vegetation, and a more reflective physical water material with depth-dependent color and surface variation.

## Audio and transitions
This environment test is silent and has no title cards. It is one continuous camera move, so no scene transition is needed.

## Review focus
- Coastline should read as a real vertical cliff edge, not a flat terrain plane.
- Water must read as open sea, with depth, surface variation and shoreline foam rather than a blue ribbon.
- Lighthouse must remain grounded and readable.
- All procedural placements and animation must be deterministic from fixed seeds and Remotion frames.
