# Review round 3 — ImageBasedEnvironment (asset preflight)

This is an asset/compositing preflight only. It is **not** a Remotion render and no final MP4 has been produced.

## Decision: reject the current layer extraction

The five-frame local preview initially looked coherent at contact-sheet scale, but inspection of the full-resolution alpha layers over the background revealed defects that the contact sheet concealed.

## Three worst visual problems

1. **Midground extraction contains large smeared regions.** The lower edge and parts of the canyon floor have stretched, blurred pixels where the source image was removed. These defects become obvious when the layer is composited over the background.
2. **Foreground extraction is worse.** Large sections of the canyon have been replaced with soft, dark, vertical smears. It cannot be used as a transparent foreground plane.
3. **The preview does not demonstrate convincing parallax.** The five sampled frames remain too similar. The motion values need a stronger depth differential, but increasing them before fixing the assets would expose the extraction defects.

## What was completed

- Added a local, frame-deterministic `CanyonParallax` component in `src/compositions/image-based-environment/scenes/CanyonParallax.tsx`.
- The component uses three aligned image planes, overscan, distinct drift speeds and a restrained global camera push.
- The component is deliberately not registered in `Root.tsx` yet because its required canyon layer assets are not committed and the current extracted layers are rejected.
- The previous local preview is retained as a preflight only; it must not be described as a Remotion render.

## Next decision

Do not integrate the current `midground.webp` or `foreground.webp`. Rebuild the depth assets from the clean panorama using a better extraction/inpainting workflow, or change the experiment to a technique that does not depend on these damaged masks. Only then run TypeScript, render actual Remotion stills, inspect the contact sheet and render the full 450-frame video.
