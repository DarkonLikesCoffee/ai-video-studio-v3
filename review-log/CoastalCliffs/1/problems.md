# CoastalCliffs — round 1 review

This is the initial render pass. The following are review targets, not yet confirmed defects.

## Aesthetic checks
1. Does the coastline read as a tall, stratified cliff with a coherent waterline?
2. Does the sea read as open water with visible depth and surface variation rather than a flat plane?
3. Is the lighthouse grounded and legible, with a clear foreground/midground/background hierarchy?

## Motion checks
- Camera: travels forward along the coast while rising slightly; review opening, middle and final camera framing.
- Birds: travel across the sky and slightly down-coast; verify they remain small atmospheric details.
- Ocean: the base wave geometry is procedural and static; verify the surface material and highlights still provide enough visual motion.

## Technical checks
- Verify ThreeCanvas / WebGL rendering and TypeScript check.
- Check for seams between land, cliff wall, foam and ocean.
- Confirm the scene is deterministic at sampled frames.
