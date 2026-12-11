# Orbital Hangar — round 1 review

Rendered at 1920×1080 with WebGL/swangle. Inspected frames 0, 90, 180 and 449.

## Three worst aesthetic problems

1. **The shuttle is not the focal subject yet.** The opening and middle views show it almost directly nose-on, so its body collapses into a narrow silhouette and reads as a small distant object. The first camera path also does not reveal the craft's side profile.
2. **The ending composition breaks.** By frame 449 the camera and look target converge at nearly the same depth. The camera looks across the floor/wall instead of continuing to frame the vessel, producing an extreme, mostly empty close-up.
3. **The interior lighting lacks hierarchy.** Side-wall structures disappear into near-black, while the large ceiling light panels are too dominant and overexposed. The bay feels like a dark tunnel rather than a layered industrial space.

## Motion check

- The shuttle's nose points down the hangar along negative Z.
- The camera travels from positive Z toward negative Z, in the same forward direction as the shuttle's nose.
- The shuttle has a small deterministic hover; both service arms sweep through small frame-driven arcs; the overhead crane carriage moves laterally.
- The camera movement is visible, but the focal subject remains too small and the final look target is incorrect.

## Technical issues

- The first CI attempt failed TypeScript resolution because the scene file used two-level relative imports for shared modules. The paths were corrected to three levels before the successful round-1 render.
- The corrected source passes `npm run check`; the selected stills and contact sheet rendered successfully.
- No unresolved compile or render failure remains for this review pass.

## Round 2 changes required

- Reframe the shuttle from an oblique angle and bring it substantially closer/larger in the composition.
- Keep the look target ahead of the camera and on the shuttle for the full camera path; do not let the path end at the same Z depth as the camera.
- Reduce and soften ceiling fixtures; add controlled side-wall and ship fill lighting so the hangar reads as a deep, illuminated industrial interior.
