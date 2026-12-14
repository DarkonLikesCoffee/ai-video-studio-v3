# Fox — woodland wildlife documentary

**Style:** 3D stylized wildlife documentary, explicitly requested by the user. Technique: the fox is the animated `animated-animals/fox` GLTF from the shared, pinned FreeModels asset catalogue, loaded through `AssetModel`; the woodland environment uses Three.js r180 with custom terrain, instanced foliage, and water details. No hand-built substitute fox. Output: 1080×1920, 30 fps, 1080 frames (36 s).

## Story beats

1. **First light / 0–8 s (frames 0–239).** High, wide establishing drift through layered conifers. Camera descends to reveal a fox entering a mossy clearing. Warm shafts of morning light; restrained title: “A QUIET MORNING”.
2. **The path / 8–17 s (frames 240–509).** Low tracking profile as the fox pads through fern fronds and fallen branches. Strong foreground parallax, paw rhythm, tail counter-sway, ear/head micro-movements. Narration introduces the red fox's alert exploration.
3. **A discovery / 17–27 s (frames 510–809).** Camera arcs to a three-quarter close shot as the fox pauses beside a woodland stream, lowers its head, watches ripples and sniffs a fern. Water surface, stones, bank vegetation, drifting pollen/motes and shafts of light provide a multi-layered set-piece.
4. **Into the green / 27–36 s (frames 810–1079).** Close portrait and then rising pullback; fox turns toward camera briefly before continuing into sunlit trees. Conclude with a quiet documentary end-card.

## Visual system
- Vertical composition designed around portrait framing, not a cropped landscape camera.
- Fox: `animated-animals/fox` GLTF, using its `Walk` and `Eating` clips while preserving authored proportions, materials, rig and tail. The model and selected nature-pack assets are downloaded by the standard SHA-256 verified asset pipeline.
- Forest layers: mossy uneven floor, ferns, roots, fallen log, varied conifers, distant trunks, creek rocks/water, volumetric-feeling light beams, drifting motes and atmospheric fog.
- Camera cuts/transitions motivated by movement: establishing drift, low side track, controlled orbit/close-up, rising pullback.
- Palette: deep spruce, moss and fern greens, warm bark/stone, copper fox fur, pale gold morning light, cool teal stream.
- Continuous subtle motion: fox gait, tail sway, breathing/head turns, leaf/fern movement, flowing/rippling water, floating particles and camera movement.

## Sound and narration
- English wildlife-documentary narration: calm, concise, observational; 36 seconds.
- Original soft orchestral/ambient bed, filtered forest ambience, birdsong, leaf rustle, paw-on-leaf texture and stream water. Audio is mixed through the existing AudioSystem with narration ducking.
- Shared `documentary-ocean` word-caption preset with frame-aligned word timings.

## Review criteria
1. Fox reads immediately as a fox, maintains consistent proportions, and locomotion does not slide or float.
2. Woodland composition has clear foreground/midground/background depth, not repeated primitive rows.
3. Camera framing uses the full portrait canvas and reveals the story with varied angles.
4. Light, water and vegetation motion support the subject without clutter.
5. Captions, narration, music and ambience remain legible and balanced.
