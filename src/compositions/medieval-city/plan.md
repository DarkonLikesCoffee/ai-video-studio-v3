# Medieval City — round 7 redesign plan

- **Style:** 3D; selected for this environment benchmark because architectural massing, occlusion, and a continuous street-level camera move are central to the scene.
- **Technique:** Deterministic procedural Three.js geometry in Remotion. Keep the environment in 3D; no SVG scenery or image-plane shortcut.
- **Goal for this round:** Correct the structural composition revealed by round 6. The prior cathedral read as a shallow rectangular wall, while the approach still felt like a narrow street. Rebuild the landmark around a clear west front and make the square visibly open before adding fine decoration.

## Scene 01 — Old town to cathedral square (450 frames / 15 seconds / 30 fps)

- **Story:** The camera leaves a close old-town street, passes the last façades and market stalls, then enters a broad stone square. A small fountain provides foreground scale while the cathedral's west front and long nave establish the destination.
- **Architecture:** Orient the cathedral correctly toward the arriving camera. The nave extends behind the west front; side aisles, transept, roof ridges, buttresses, side lancets, central gable, twin towers, spires, portal and rose window must read as one coherent building. Avoid a single blank façade plane.
- **Square:** Pull the final row of houses back from the plaza, widen the paved ground, use a restrained paving ring, and place market stalls at the square edges rather than in the camera's central path.
- **Palette:** Warm limestone and weathered plaster; dark timber; muted terracotta roofs; aged slate; restrained burgundy and ochre fabric; cool blue-grey distance; late-afternoon amber key light.
- **Camera:** Continuous forward dolly with a stronger rightward bend through the square. Hold the centre line until the final row of buildings is behind the camera, then move diagonally into the right side of the square. End slightly farther back and farther to the side, retaining the oblique view of the west front and long nave while widening the field of view enough to keep the near tower fully inside frame. No static hold.
- **Motion:** Deterministic frame-driven camera movement; subtle movement in tower banners and market awnings. All procedural placement is seeded.
- **Sound:** Silent environment benchmark; audio remains out of scope.
- **Transition:** One uninterrupted shot.

## Round 7 review gates

1. The cathedral must read as a three-dimensional church with a clear west front, nave, crossing and side articulation—not a flat box.
2. The square must open spatially around the camera; no close house wall should continue to frame the final approach like a corridor.
3. The fountain and market stalls should give the square scale without obscuring the cathedral entrance.
4. The camera must travel forward into the square and keep the cathedral in view.
5. Check frames 0, 90, 180, 270, 360 and 449 individually and in the contact sheet.
6. Run the TypeScript check before visual review; judge the result only from the actual rendered PNGs.
