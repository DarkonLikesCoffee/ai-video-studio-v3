# Round 12 — render identifier correction

## Round 11 failure
The Review render workflow failed at the still-frame render step. The log reported:

`Could not find composition with ID coastal-cliffs`

The registered Remotion composition ID in `src/Root.tsx` is case-sensitive and is `CoastalCliffs`. TypeScript passed; failure was caused by the lowercase identifier in the round-11 commit message.

## Fix
This round uses the exact registered ID: `composition=CoastalCliffs`.

## Review intent
Re-run the same five still frames and contact sheet against the new stratified cliff geometry. This is a render-trigger correction, not a visual change.
