# Orbital Hangar — round 2 review

Rendered at 1920×1080 with WebGL/swangle. Inspected frames 0, 90, 180, 270, 360 and 449.

## Three worst aesthetic problems

1. **The vehicle still reads as a blocky platform rather than a distinctive cargo shuttle.** Its side profile and scale are now visible, but the silhouette needs more recognisable cargo-deck, engine and tail detail.
2. **Foreground machinery competes with the focal subject.** The service-arm columns and overhead crane carriage become large dark shapes near the camera, especially in the middle and late frames. They create useful depth but currently interrupt the vehicle's outline.
3. **The side walls remain visually under-articulated.** The revised fill light reveals the ribs and panel rhythm, but the broad wall plates are mostly dark, leaving the floor and ceiling to carry too much of the composition.

## Motion check

- The camera continues to dolly from positive Z toward negative Z, maintaining an oblique view of the shuttle.
- The shuttle's nose points down the bay along negative Z, consistent with the direction of travel.
- Shuttle hover, service-arm arcs and lateral crane travel are frame-driven and visible across the sampled frames.
- The camera no longer turns away at the end; the vessel remains the focal subject in frame 449.

## Technical issues

- Dependency installation and `npm run check` passed.
- All seven selected still frames and the contact sheet rendered successfully.
- No unresolved compile or render failure remains for this review pass.

## Round 3 changes required

- Add a clear cargo-deck module, visible engine bells and a stronger ship silhouette without making the vehicle larger.
- Move the overhead carriage farther down the bay and reduce the foreground service-arm scale/visual weight.
- Add narrow wall-mounted light strips or detail accents to balance the floor and ceiling lighting.
