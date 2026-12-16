# Shared water world

`WaterSystemConfig` contains declarative `WaterBodyDefinition` values: stable IDs, broad water kind, world-space X/Z polygon boundary, water-surface elevation, optional bed elevation/depth offset and hydrology metadata.

The shared query layer exposes body membership, surface height, terrain-derived depth, signed shoreline distance, shoreline-band membership and submerged state. Terrain, vegetation, future scatter rules and other environment systems can consume the same fields. Water stays separate from the terrain generator; composition adapters decide whether and how to adapt ground mesh or scatter placements.

`createWaterSurfaceGeometry` builds deterministic triangles from the authored irregular polygon using ear clipping, including simple concave outlines. `WaterSurface` is the reusable Three.js still-water renderer; color, roughness, metalness and opacity are presentation inputs.

The `LakesideWaterV1` composition demonstrates an irregular still lake over the existing shared terrain height field. Ground colouring uses shoreline-distance data; shore treatment, lighting, palette and camera remain composition-local.

## Extension points

Flowing bodies already carry optional flow direction, source/outlet elevations, regime and connection IDs. Later phases can add centerline/cross-section geometry, longitudinal water levels and deterministic flow animation. Wetlands can use the shallow depth and shoreline bands to drive species-specific scatter acceptance. Connected systems can traverse connection IDs. Oceans/seas can use large polygon bodies until open/curved coastline boundaries prove a separate reusable representation is needed.

## Limitations in this phase

Boundaries are explicitly authored simple polygons; self-intersections and holes are unsupported. Bodies are flat surfaces with no waves, foam, reflection/refraction, underwater rendering, shoreline blending material, flow/rapids or hydrology solver. A single optional bed elevation is planar; terrain sampling is available for point depth queries, but a full bathymetric bed mesh is future work. The sample has no external assets, avoiding catalogue imports.
