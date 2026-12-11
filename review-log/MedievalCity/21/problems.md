# MedievalCity — review round 21

## Round 21 changes

### Opening street and architecture
- Added a pair of pointed-arch windows to each camera-facing end elevation of the street houses, breaking up the broad blank wall planes in the opening view.
- Reduced the corner quoins in width, depth and frequency so the stones sit closer to the wall and do not dominate the perspective edges.

### Cinematography and atmosphere
- Applied a smooth cubic ease-in/ease-out to the existing camera path parameter. Start and end positions, look targets, field of view and path geometry are unchanged.
- Reduced the sun disc size and opacity and warmed its tint, retaining the existing shader halo and sky.

## Scope preserved
- Cathedral, fountain, plaza, town layout, paving, materials, sky/cloud shader and lighting rig remain unchanged.
- Existing banner and awning motion remains frame-driven and deterministic.

## Verification and visual review

- `npm ci`: passed.
- `npm run check`: passed in workflow run [48812144672](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/48812144672).
- Six requested WebGL still frames: rendered successfully.
- Contact sheet: generated successfully from the six review stills; the script now reuses existing stills instead of rendering fifteen additional frames.
- Complete 15-second MP4: render step started, but is not yet reported complete. Final video inspection remains pending.

### Technical correction
- The first Round 21 type-check caught TS2322 because a position object was passed where React Three Fiber expects a tuple/Vector3. The position is now explicitly passed as `[x, y, z]`; the subsequent type-check passed.
- Side-elevation windows were simplified to two arch layers per opening to reduce draw-call overhead during WebGL review rendering.

