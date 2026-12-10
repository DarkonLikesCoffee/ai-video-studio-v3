# Round 5 — depth-warp preflight

## Hypothesis
A continuous per-pixel depth warp might create more natural parallax than independently translating flat image cutouts, avoiding hard layer boundaries and duplicated structures.

## Method
- Used a newly generated 1672×941 canyon panorama with a strong near-field tree/rock foreground.
- Resized to 1920×1080.
- Constructed a smooth, hand-authored pseudo-depth field from vertical position plus broad near-field weighting around the tree and lower ledge.
- Applied depth-dependent remapping, a restrained global push-in, and rendered 450 frames locally at 30 fps.
- Exported a local MP4 and a five-frame strip for inspection.

## Result: rejected as a production technique
The movement remains too subtle to read as convincing camera travel. Increasing displacement risks visibly bending the landscape because the depth field is only a heuristic, not true scene depth. The method still reads primarily as a moving photograph.

## Important limitations
- This is a local OpenCV preflight, **not** a Remotion render and not a CI render.
- The depth field is manually approximated; it is not produced by a learned monocular depth estimator.
- No independently generated foreground/midground/background assets were obtained in this round.
- The local MP4 is not committed to this PR.

## Recommendation
Do not merge the image-based environment benchmark in its current state. The original two-plane approach and this depth-warp variant have not demonstrated a convincing result. Unless a materially better source of depth/layer assets becomes available, stop this branch and retain the generated panorama and review history as experiment artifacts.
