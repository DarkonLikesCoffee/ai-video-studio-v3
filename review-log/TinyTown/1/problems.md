# TinyTown — review round 1

## Visual findings (ranked)

1. **Atmospheric fog obscures the town.** The shared scene fog begins at 8 metres and reaches its full colour by 26 metres, so the far house and parts of the modular walls dissolve into the background. The houses lose their readable silhouettes and appear disconnected from the street.
2. **The house assemblies are incomplete and the roof placement is off.** The first assembly does not form a convincing closed footprint, while the roof and dormer read as separate floating pieces. The next pass should build a complete wall shell and align the roof to its measured bounds.
3. **Lighting and graphic hierarchy are too weak.** The default lights plus a strong local point light wash out the scene, while the HUD text has insufficient contrast. The fox is also too small to read clearly at the wide camera distance.

## Motion check

The fox faces and travels toward screen-right (world +X; the source model is rotated by π/2 and its X coordinate moves from −3.6 to +3.2). The travel direction matches its facing. The camera continuously dollies toward the village from the entrance angle to the closer end angle. The sampled frames show progression rather than three consecutive near-identical one-second holds.

## Technical checks

- The first render attempt exposed incorrect roof asset IDs; the composition and manifest were corrected to match the generated catalogue IDs.
- The final round-1 retry passed `npm run check` and `npm run test:assets`.
- Import generated 40 catalogue entries across 3 packs from 213 source files (336.19 MiB, including GLTF dependencies).
- The review workflow rendered 13 still frames and generated a contact sheet. No model binaries were committed to Git.
- Importer bounds account for node transforms and skinned geometry; the Fox model exposes 12 named animation clips, including `Walk`.

## Round 2 changes

The next render removes the near-distance fog, uses a controlled key/fill/hemisphere lighting setup, closes the modular house footprints, centres the roof modules, strengthens HUD contrast, and brings the camera slightly closer. The fox is scaled using the importer-generated dimensions.
