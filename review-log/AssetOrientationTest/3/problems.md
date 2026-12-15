# AssetOrientationTest — round 3

## Review findings and fixes

1. **The positive-X test camera was on the wrong side.** Round 2 showed the backs of both animals because the camera was placed at -X while the models faced +X. The camera is now at +X so the subjects' fronts are visible.
2. **The orientation test must cover both species and both travel axes.** The scene shows horse and fox moving toward -Z in the upper panel and +X in the lower panel, with headings driven only through catalogue-aware `heading`.
3. **The production forest test must use the same contract.** `HorseForestAssetTest` now passes `heading={[0,0,-1]}` because its horse travels toward -Z.

## Motion checklist

Compare consecutive stills (30 and 60, then 60 and 90). In the -Z panel, horse and fox move toward -Z and face -Z. In the +X panel, both move toward +X and face +X. Verify the nose/front direction against the direction of position change.

## Technical checks

The round-2 run passed `npm run check` and `npm run test:assets`; all five selected still frames and the contact sheet rendered. Round 3 repeats those checks after moving the +X camera to the front side.
