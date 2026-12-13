# SpermWhaleExplainer — Review round 1

Reviewed all 42 rendered 1080×1920 PNGs at one-second intervals, including frame 0 and the final frame 1227. Artifact: `review-SpermWhaleExplainer-round-1` from Actions run [49134820367](https://github.com/DarkonLikesCoffee/ai-video-studio-v3/actions/runs/49134820367).

## Ranked findings

1. **Opening frame was blank.** The scene-level fade-in multiplied the artwork opacity by zero at frame 0. Keep the opening artwork visible from the first frame; later scene transitions can retain their short fades.
2. **Dive scene had a hard horizontal seam.** A partial-height dark overlay started midway down the canvas. Remove that rectangle and let the existing full-frame darkening gradient handle the descent.
3. **Dive movement was too subtle.** Increase the whale's downward travel during the dive so the descent reads clearly across the scene.
4. **Closing pod was undersized and too sparse.** Enlarge the three sperm whales and keep the returning orcas visibly framing the pod.
5. **Strengths to preserve:** top-positioned active-word captions are legible; the underwater gradient/light shafts stay coherent; the marguerite formation reads clearly; brain, click rings, fish, squid and data chips communicate the narration beats.

## Round-one verdict

The approved SVG art is retained. Apply findings 1–4, then repeat the same one-second review coverage in round 2.
