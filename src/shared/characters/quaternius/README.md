# Quaternius character provider

This provider assembles the Quaternius Ultimate Modular Characters and Ultimate Modular Women GLB assets into rigged Three.js characters.

## Character configuration

A character is described by a serializable configuration containing four outfit IDs (head, body, legs and feet), optional supported accessories, material-name colour overrides, and one animation clip. Keep the four body parts within the same pack (Male or Female) so their proportions and bind poses remain coherent.

The supported outfit catalog and animation names are exported from `catalog.ts`. Use `QuaterniusCharacter` inside a Remotion `ThreeScene`; the component loads the referenced local GLBs and sets its animation mixer to the current Remotion frame time.

## Assets and licensing

The GLB assets are fetched on demand by `scripts/ensure-quaternius-assets.mjs` and placed in `public/characters/quaternius`. The source revision is pinned so render jobs use the same files over time. The character models and animation data are Quaternius assets released under CC0 1.0; the downloaded directory receives an `ASSET-LICENSE.txt` notice.

The pinned source is a public mirror in `LuanDucate/Ducz.CharacterCreator`; only its Quaternius GLB model files are downloaded. No Ducz Character Creator source code is copied into this repository.

The render scripts inspect the selected composition's source folder. When it imports the Quaternius provider, they automatically fetch the pinned model assets before rendering. Other compositions do not download them. The asset setup can also be run manually with:

```bash
node scripts/ensure-quaternius-assets.mjs
```

The first setup downloads all 21 GLBs (approximately 35 MiB); later runs reuse valid local files.
