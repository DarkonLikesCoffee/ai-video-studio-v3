# Orbital Hangar — scene-recipe adapter regression

This is a technical replay of the frozen round-3 composition, not a new aesthetic review round.

## Validation

- CI run 164 passed dependency installation, TypeScript checking, all scene-recipe and OrbitalHangar adapter tests, the 1080p ThreeSmoke still render and artifact upload.
- Review-render run 373 completed installation, TypeScript checking, all seven stills and the contact sheet.
- Compared the adapter render to the accepted round-3 baseline at frames 0, 45, 90, 180, 270, 360 and 449.
- Each PNG was 1920×1080; every pixel was identical across all seven frames (zero changed pixels, maximum channel difference zero).

## Adapter behavior proven

- The default OrbitalHangar recipe is accepted and supplies the same camera path as the original composition.
- The adapter routes that camera path through the shared evaluator.
- Unsupported profile, timeline, output dimensions and seed controls are rejected by automated tests.
- A supported camera-path override is passed through by the adapter test.

The default recipe path therefore preserves the frozen OrbitalHangar output exactly. The recipe is still a validated configuration object, not a natural-language parser or general scene-generation system.
