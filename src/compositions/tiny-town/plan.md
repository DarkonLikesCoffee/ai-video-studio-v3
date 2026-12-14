# Tiny Town production plan

- **Style:** 3D, explicitly selected by the user through the request for a ready-made 3D asset-library proof.
- **Technique:** downloaded Quaternius glTF models rendered through Three.js in Remotion; no procedural substitute for the catalogue assets.
- **Story:** a short establishing glide over a compact medieval market village, showing modular houses, a wagon, trees and ground plants, while a fox walks across the square.
- **Palette:** warm plaster and timber, terracotta roof, muted stone road, cool blue-grey distance, natural greens, small amber HUD accents.
- **Motion:** slow camera dolly-in; fox travels left-to-right through the square; atmospheric depth and HUD scan line animate at different rates.
- **Sound:** silent proof render; no audio asset is needed to validate model loading and animation.
- **Timing:** 12 seconds at 30 fps (360 frames); title/HUD stays secondary and never becomes a static title card.
- **Transitions:** one continuous camera move; no hard-cut scene changes.
- **Asset coverage:** 12 unique models from Medieval Village MegaKit, Stylized Nature MegaKit and Ultimate Animated Animals. Repeated placements build the town without increasing the unique asset manifest.
- **Known source risk:** all three Quaternius packs currently depend on `agentkaerf/FreeModels` at pinned commit `db3df04d1e4714298a09510b26fb6de6645138a2`; this dependency remains until the owner mirrors the exact files into this repository's GitHub Release.
