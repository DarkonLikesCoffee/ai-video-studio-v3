# Horse Forest — scene plan

- **Style:** 3D, explicitly requested by the user.
- **Technique:** Three.js / Remotion with the library's animated Quaternius horse GLTF and curated Stylized Nature GLTF models. The forest will use instanced asset placements, not hand-built tree placeholders.
- **Story:** A chestnut horse walks calmly along a narrow woodland path as the camera tracks beside it. Golden sunrise light spills through the canopy; the shot opens wide, moves into a low side-tracking view, then eases toward a closer rear three-quarter view.
- **Palette:** Warm amber sunlight, deep moss greens, bark browns, fern greens, and cool blue-green distance haze.
- **Environment:** Layered forest edges with pine and deciduous model variation, bushes, ferns, mushrooms and rocks; a gently uneven dirt path with leaf-litter detail; soft fog and visible sun rays simulated with restrained volumetric-style beams.
- **Motion:** Horse's catalogued `Walk` animation plays deterministically from the Remotion frame. Root motion advances along the path; subtle tail/neck body animation comes from the source clip. Camera tracks the horse continuously; foreground and background asset parallax reveal depth.
- **Sound:** No narration. Quiet original forest ambience is intentionally omitted so this test isolates the asset and animation path.
- **Timing:** 360 frames at 30 fps (12 seconds), one uninterrupted cinematic take.
- **Transitions:** Gentle opening and closing exposure fades, no hard cuts.

## Review criteria
1. The horse must be the actual `animated-animals/horse` catalogue model playing its `Walk` clip.
2. Horse gait and root translation must visibly agree and stay grounded.
3. The path must remain legible under the horse and recede into layered trees.
4. Sunrise lighting must establish warm directionality and atmospheric depth without washing out the subject.
5. Inspect opening, middle, and closing frames plus one-second motion samples; complete two review/fix rounds.
