# MedievalCity — review round 7

## Round 6 assessment

The fog correction restored visibility, but the actual frames still exposed a structural design problem:
1. The cathedral still read as a broad flat wall with narrow towers; its longitudinal nave, front elevation and roof did not combine into a convincing church silhouette.
2. The square remained visually compressed by the street corridor and the last row of buildings; the camera never made the open plaza feel like the destination.
3. Market stalls and paving lacked convincing scale cues; the stalls read as tables with coloured slabs, and the lighting remained even.

## Round 7 changes

- Reoriented the cathedral around a camera-facing west front. The nave now recedes behind that front rather than placing its façade mass behind the towers.
- Rebuilt the landmark as connected architectural masses: nave, side aisles, transept, pitched roofs, stepped gable, twin tower shafts and spires, deep nested portal, rose window, lancets and flying buttresses.
- Reduced and pulled back the final row of houses to open the plaza. Widened the square paving, added a restrained circular paving motif, moved market stalls to opposite square edges, and added a low fountain off the central sightline.
- Widened the camera field of view and moved its endpoint into the square. Kept the uninterrupted forward dolly, with frame-driven banner and awning movement.
- Removed no further fog because the scene does not use it.

## Motion check

The camera faces forward toward the cathedral and travels forward from the old street into the square across the sampled frames. Tower banners and market awnings have small deterministic frame-driven movement. Verify that the final sampled frames show the cathedral entrance and towers without cropping.

## Technical checks

Pending: TypeScript validation and the six-frame review render. Inspect actual rendered frames before deciding whether the new massing and plaza composition worked.


## Round 7 visual review

The CI type-check and six still renders passed. The actual PNGs show a real improvement in the square opening by frame 270, but the result is not ready:
1. The end frame is still nearly head-on. The west front hides most of the long nave and crossing, so the cathedral again reads as a tall façade with a roof behind it.
2. The tower spires are clipped by the top of the frame at the final shot; the landmark is too large vertically for the current camera framing.
3. The approach remains strongly corridor-shaped through frames 90 and 180. The square becomes visible later, but the final image needs more lateral context.

Round 8 will change the camera path rather than add more façade decoration: enter the square diagonally, view the cathedral from an oblique angle, aim higher, and widen the field of view.
