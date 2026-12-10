# MedievalCity — review round 2 findings and round 3 plan

## Actual render inspection

Round 2 type-check and six WebGL stills succeeded. The plaza is visible around frame 270, and the camera does enter a more open area. However, the cathedral still dominates too aggressively near the end: frame 360 is already a very tight frontal view, and frame 449 crops the upper towers and fills the image with the blank façade.

The composition problem is therefore not solved. The approach remains too close to the cathedral.

## Round 3 corrective change

- Move the cathedral farther back.
- Move the camera endpoint substantially toward the entrance side of the plaza.
- Keep the camera aimed at the cathedral, but preserve enough distance for the complete landmark silhouette to remain visible at frame 449.

## Remaining quality issues

The contact sheet also confirms that the architecture is still a primitive blockout: repetitive box façades, oversized roof slabs, simple rectangular windows, and a cathedral with a largely blank front wall. Once the final framing is fixed, the next pass must improve architectural character rather than adding more generic geometry.

composition=MedievalCity frames=0,90,180,270,360,449 round=3 final=false
