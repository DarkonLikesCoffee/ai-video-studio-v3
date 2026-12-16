# LakesideWaterV1 — round 16 review

## Three highest-impact aesthetic problems

1. **The swamp remains a deliberately simplified plan-view water network.** Its channel and pools are now smooth, dark, and clearly water; dot-like floating markers were removed. The next visual step would be more natural wetland edges, emergent vegetation islands, and subtle surface breakup.
2. **The overhead camera is a layout-validation view, not a finished beauty view.** It proves that the four water footprints differ, but cannot show reflections, depth cues, a horizon, or atmospheric perspective. Keep it as the geometry check and add oblique beauty views for final presentation.
3. **The surrounding trees are still simple procedural stand-ins.** They establish land coverage and shoreline clearance but do not yet provide biome-specific visual identity. A dedicated asset pass should inspect the existing catalogue and FreeModels repository before adding anything.

## Technical issues

- None observed. CI and the round 16 review render both passed.
- The shared water renderer is still a static surface adapter; waves, tides, currents, refraction, underwater absorption, and physical hydrology remain out of scope.

## Motion check

- This composition is a four-frame still comparison. There is no travelling subject or directional motion to validate.

## Round 16 changes

- Removed dot-like floating swamp markers that read as artifacts at overhead scale.
- Preserved the smooth winding swamp channel and separate dark-water pools.
- Re-rendered all four water environments and inspected the swamp frame plus the complete four-frame contact sheet.
