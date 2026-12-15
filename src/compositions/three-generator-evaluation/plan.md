# Three.js generator evaluation

This is an isolated technical test, not a production renderer change.

- Runtime under test: Three.js 0.186.1.
- Rendering path: Remotion 4.0.544 ThreeWebGPUCanvas.
- Official algorithms: TerrainGenerator and ForestGenerator.
- Comparison: two identical terrain plots use the same deterministic forest placement matrices. Plot A renders the generator's own primitive trees. Plot B replaces those primitives with three existing GLTF tree assets from the project catalogue.
- The GLTF models are instanced per source mesh; their height is normalized to the generator's four-unit tree height and their catalogue pivot offsets are preserved.
- Render frames 0, 45 and 89 through the existing Remotion review workflow.
- No production renderer migration, no PCG-TS dependency, and no merge as part of this evaluation.
