# Shared water world

`WaterSystemConfig` contains declarative `WaterBodyDefinition` values: stable IDs, broad kind, world-space X/Z polygon boundary, absolute water-surface elevation, optional absolute bed elevation, non-negative depth offset and hydrology metadata.

## Elevation and depth contract

These values are deliberately distinct:

- `surfaceElevation`: absolute world-space height of the water surface.
- `bedElevation`: optional absolute world-space elevation of the configured water bed. It is not a depth and is not a terrain offset.
- `terrainElevation`: height returned by the terrain system at the queried X/Z location.
- `effectiveBedElevation`: `max(configured bed elevation, terrain elevation)`; terrain above the configured bed remains solid and cannot be flooded through.
- `waterDepth`: `max(0, surface elevation - effective bed elevation + depth offset)`.

When no bed elevation is configured, terrain elevation supplies the bed. The sample exposes both configured and effective bed elevations so callers can distinguish authoring data from the resulting physical depth. The old `depth` sample field remains as a deprecated alias of `waterDepth`.

## Spatial queries and boundaries

`createWaterWorldFields` provides body membership, surface elevation, actual depth, submerged state, aggregate bounds and signed shoreline distance. Shoreline distance is measured to the **boundary of the union** of all configured bodies: internal edges hidden by overlaps or shared by edge-connected bodies are excluded. Positive values are inside the union; negative values are outside. Disjoint bodies still form a multi-component union, so the nearest exposed perimeter is used.

Boundaries are simple, non-self-intersecting polygons. Validation rejects non-finite/repeated vertices, zero-length edges, 180-degree reversals, zero-area polygons and non-adjacent segment intersections before triangulation. Holes are not supported.

## Terrain integration

`createWaterTerrainHeightAt(water, terrainHeightAt, shorelineTransitionWidth)` returns a terrain-height adapter. Within a water body it slopes from the water-surface elevation at the shore toward the configured bed elevation. Outside the union it blends back to the original terrain over the same transition width. The adapter is generic: it knows only water surface/bed elevations and the shared shoreline field, not lakes, species or composition-specific terrain.

The `LakesideWaterV1` example uses this adapter for its ground mesh. The same water fields are also passed to the shared `scatterLayer` exclusion predicate so trees avoid the water and its immediate bank, while reeds are sampled only in a narrow exterior shoreline band. This demonstrates a real placement constraint rather than a cosmetic colour response.

## Geometry and rendering

`createWaterSurfaceGeometry` ear-clips validated simple polygons, including concave outlines. `WaterSurface` is the reusable Three.js still-water renderer; colour, roughness, metalness and opacity are presentation inputs. The composition may author a denser irregular outline, but shared modules do not assume lake shape or shoreline style.

## Extension points and current limits

Hydrology metadata already reserves flow regime, flow direction, source/outlet elevations and body connections. Actual flow solvers, river centreline geometry, tides, rapids, wetlands-specific materials, waves, foam, reflections/refraction, underwater rendering and spatially varying bathymetry remain future phases. Overlapping and connected polygons are supported for union queries; overlapping bodies with different surface elevations still use deterministic highest-surface body selection at query points. Polygon holes are unsupported.
