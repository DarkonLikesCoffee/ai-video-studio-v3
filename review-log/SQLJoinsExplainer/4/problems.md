# SQLJoinsExplainer — review round 4

## Three remaining visual / teaching issues (ranked)

1. LEFT JOIN source-table emphasis is misleading. The unmatched grades row (student_id 04) remains fully highlighted during the LEFT JOIN scene, even though it is not included in the output. Dim unmatched rows on the right-hand table for LEFT JOIN while keeping all rows on the left table visible.
2. The result rows appear together. The result card fades in as one block, so the data transformation is less animated than the source tables. Stagger each result row into view after the card appears.
3. Some intro/key frames have substantial negative space below the source tables. The breathing room suits a vertical explainer, but check whether a compact key callout or more deliberate movement would make the opening feel less static without overcrowding it.

## Technical / media validation

- Kokoro generated the English narration and word timings successfully.
- TypeScript check passed.
- All 19 requested still frames and the contact sheet rendered successfully.
- Final MP4 rendered and passed FFmpeg stream validation.
- Output: 1080×1920, 30 fps, 32.0 seconds, H.264 video, AAC stereo at 48 kHz.
- Measured render time: 109.75 seconds.
- Integrated loudness after mastering: -15.8 LUFS; LRA 2.6 LU.

## Motion review

- Table cards enter from opposite directions using spring motion.
- Shared-key connector paths and dots animate during the key explanation.
- The background grid, particles and curves move at different rates.
- The result panels enter, but their rows currently appear simultaneously; round 5 will stagger them.
- No travelling character or vehicle is present; this is a data-visualization composition. The camera uses a subtle frame-driven scale change.

## Round 5 changes

- Dim the unmatched right-side grades row in LEFT JOIN while preserving every students row.
- Stagger result rows with short spring entrances.
