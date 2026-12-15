# VillageEnvironmentV1 · Round 8

## Review coverage
- Round 8 passed TypeScript, procedural environment configuration tests, generated asset catalogue validation, still rendering, contact-sheet generation, and artifact upload.
- The round 8 render contains 10 house lots and 110 model instances, up from 97 before the stair and fence additions.
- The added exterior stair modules are visible at alternating cottages and create some variation in the entrance silhouette.
- The fence panels were visibly detached from the cottages and looked like isolated narrow posts rather than coherent yard boundaries.
- No changes were made to the shared world field API or shared asset batch renderer.

## Technical issues
- The render and CI checks completed successfully.
- Fence placement was not compositionally correct: the two panels were placed well outside the cottage frontage, with no clear relation to the doorway.
- The fence asset is approximately 2.064 m wide according to catalogue metadata. Its transformed width and the door's off-centre position should determine the gate layout rather than arbitrary world offsets.

## Three worst aesthetic problems
1. The yard fence pieces read as detached posts because their positions do not form a front boundary or align with the entrance.
2. All houses still share the same wall and roof assembly; entrance stairs and yard pieces add only limited variation.
3. The high camera angle makes it difficult to assess the fine alignment of the stairs, door thresholds, and wall modules.

## Motion check
This is a one-frame static environment diagnostic. No moving subject is present.

## Next correction
- Move fence pieces to the street-facing front boundary.
- Derive their spacing from the catalogue fence width and a doorway-aligned 1.15 m gate opening.
- Add a deterministic placement test that checks both panels' local positions, facade-parallel orientation, ground height, and gate clearance.
