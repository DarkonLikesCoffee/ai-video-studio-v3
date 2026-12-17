# Shared water world

`WaterSystemConfig` contains declarative `WaterBodyDefinition` values: stable IDs, broad kind, world-space X/Z polygon boundary, absolute water-surface elevation, optional absolute bed elevation, non-negative depth offset and hydrology metadata.

## Elevation and depth contract

These values are deliberately distinct:

- `surfaceElevation`: absolute world-space height of a still-water surface.
- `bedElevation`: optional absolute world-space elevation of the configured water bed. It is not a depth and is not a terrain offset.
- `terrainElevation`: height returned by the terrain system at the queried X/Z location.
- `effectiveBedElevation`: `max(configured bed elevation, terrain elevation)`; terrain above the configured bed remains solid and cannot be flooded through.
- `waterDepth`: `max(0, surface elevation - effective bed elevation + depth offset)`.

When no bed elevation is configured, terrain elevation supplies the bed. The sample exposes both configured and effective bed elevations so callers can distinguish authoring data from the resulting physical depth. The old `depth` sample field remains as a deprecated alias of `waterDepth`.

## River authoring contracts (Phase 0)

Rivers are added as optional declarations on `WaterSystemConfig`. Existing lake-only configurations remain valid without modification; omitted `rivers`, `riverLakeConnections` and `riverGeometry` have no effect on existing lake queries or rendering.

### Centreline and profile

A `RiverDefinition` has a stable unique ID, kind (`river` or `stream`), ordered `centerline` control points, `bankWidth`, `bankTransitionWidth` and `maxBankSlope`.

Each `RiverControlPoint` defines:

- `x`, `z`: world-space horizontal coordinates; Y is never embedded in the X/Z path.
- `waterSurfaceElevation`: absolute world-space Y elevation of the water surface at that point.
- `width`: full wetted water-surface width at that point, measured perpendicular to the local centreline tangent. It excludes both banks.
- `bedDepth`: positive vertical distance from the local water surface down to the bed. The derived bed elevation is `waterSurfaceElevation - bedDepth`.

Control-point attributes are interpolated by centreline arc length, not by control-point index. Width and bed depth must remain positive; the water surface must remain above the bed. The centreline is ordered from `start` to `end`; these endpoints are meaningful to connection declarations. A first version accepts one simple, unbranched centreline per river. Multiple tributaries, deltas and branching networks are out of scope.

### Banks and terrain

`bankWidth` is the horizontal shoulder from the wetted channel edge to the outer bank. `bankTransitionWidth` is the additional horizontal transition from that outer bank to untouched terrain. `maxBankSlope` is the maximum permitted absolute vertical/horizontal slope across the transition.

Elevation meanings are intentionally separate:

- Water surface: the longitudinal profile supplied by the river control points.
- Riverbed: water surface minus positive `bedDepth`, varying along the river and across the channel as defined by later geometry work.
- Bank: a continuous terrain transition between the channel edge and surrounding terrain.
- Original terrain: the pre-water terrain source, unchanged outside the configured transition region.
- Adapted terrain: the authoritative terrain elevation after channel carving and bank blending.

**Rendered terrain is part of the contract.** In the implementation phase, carving must be baked into the actual terrain mesh/geometry, not merely exposed through a replacement `heightAt()` query. The terrain mesh vertex heights, terrain spatial queries, riverbed and water surface must all be derived from the same authoritative adapted-terrain model. At matching X/Z positions, rendered terrain and spatial queries must agree within a documented numeric tolerance. The channel interior must be carved below the water surface and must not expose the original terrain or bury the water. Banks must transition continuously without artificial vertical walls. If configured transition width/slope cannot connect the channel to the original terrain, validation must reject the configuration rather than silently produce a cliff or inconsistent surface.

### Bend-radius and generated-geometry validation

An optional `minimumBendRadius` may also express an authored lower bound. The initial conservative bend-radius estimate is:

`R_min >= localWidth / 2 + bankWidth + bendRadiusSafetyMargin`

This is a candidate design constraint, not a universal geometric guarantee. It may be used to flag risky authored bends or guide adaptive sampling, but it does not prove that offsets or the final mesh are valid. The actual generated centreline samples, left/right boundaries, junctions and triangulated geometry remain authoritative and must be validated after generation.

Validation must cover finite values, duplicate/zero-length path segments, curvature and tangent stability, local width changes, collapsed or reversed cross-sections, left/right boundary self-intersections, boundary-to-boundary intersections, invalid winding, zero-area regions, degenerate triangles, non-finite vertices and invalid junction topology. Adaptive sampling must have explicit error and maximum-sample bounds. Offset construction must use bounded joins; excessive miters require a bevel/round fallback or rejection. A candidate that still produces invalid geometry must fail.

### Failure policy

Invalid authoring configuration or generated geometry fails explicitly with a descriptive error identifying the river, stage and offending condition. Do not silently clamp widths/depths, discard problematic sections, create zero-area triangles, or fall back to malformed geometry. A recoverable geometry strategy (for example a bevel join) may be used only when it produces a valid result that passes the same final validation. Identical valid input and configuration must produce deterministic output.

## Shared spatial-query contracts

The existing `WaterWorldFields` remains the lake/still-water query contract. Future `RiverWorldFields` is a separate additive contract. Its `zone` classification is exactly one of `channel`, `bank` or `transition`, and its three signed distances are measured from three nested boundaries:

1. **Water edge — `signedWaterDistance`:** positive inside the wetted channel, zero at the water edge and negative outside it.
2. **Outer bank — `signedOuterBankDistance`:** positive on the channel-facing side of the outer bank (therefore positive throughout channel and bank), zero at the outer bank and negative beyond it.
3. **End of terrain transition — `signedTransitionEndDistance`:** positive inside the complete channel + bank + transition envelope, zero where the transition ends and original terrain is fully restored, and negative beyond it.

The zone is derived from these nested distances:
- `channel`: `signedWaterDistance >= 0`.
- `bank`: `signedWaterDistance < 0` and `signedOuterBankDistance >= 0`.
- `transition`: `signedOuterBankDistance < 0` and `signedTransitionEndDistance >= 0`.
- Outside the transition envelope, no `RiverPointSample` is returned.

This makes the authored widths unambiguous: `bankWidth` is the horizontal distance from the water edge to the outer bank; `bankTransitionWidth` is the additional distance from the outer bank to the end of the terrain transition. The complete affected envelope therefore extends `bankWidth + bankTransitionWidth` beyond each water edge, subject to the actual generated geometry.

`sampleAt` returns a sample anywhere in the complete affected envelope and identifies its zone. `riverAt` and water-only surface/bed elevation queries are defined only inside the wetted channel. The predicates `isWaterAt`, `isRiverBankAt` and `isRiverTransitionAt` identify their respective regions. All signed distances are horizontal world-space distances; their signs and zero boundaries are authoritative, including at the boundary itself.
- Inside the channel, the adapted terrain mesh surface must coincide with the riverbed elevation within the agreed mesh/query tolerance; `waterDepth` is water-surface elevation minus local bed elevation.
- Elevations in samples are absolute world-space Y values. `terrainElevation` means adapted terrain after carving/blending, not the untouched source terrain.
- All consumers (terrain mesh generation, spatial queries, scatter/placement and renderers) must use the same spatial model. No consumer may independently approximate a second river footprint or elevation profile.

These are Phase 0 TypeScript contracts only. The existing runtime validator and query implementation continue to validate/handle lake bodies only; river runtime validation will be introduced with Phase 1 before any river geometry is generated. No river query implementation or geometry is introduced in this phase.

## River-lake connection contracts

A `RiverLakeConnection` explicitly names a river ID, lake body ID, river endpoint (`start` or `end`), a point on the lake boundary and a positive `positionTolerance` in world units. A polygon overlap or nearby endpoint does not implicitly establish a connection. The referenced lake must exist and be a lake body; the selected river endpoint must meet its boundary within that connection's configured `positionTolerance`.

The river and lake retain ownership of their respective body surfaces. The shared water-system junction generator owns the transition patch and shared terminal boundary. It must use exactly matching boundary vertices/subdivision on both sides, avoid duplicate coplanar faces, gaps, T-junctions and z-fighting, and preserve continuous terrain/bed and water-surface elevations. The river outlet profile must meet the lake surface smoothly; unsupported elevation drops or mismatched profiles fail validation. Initial scope is one river inlet per explicit connection; branching, multiple mouths, outlets from lakes and waterfalls are later work.

## Existing lake spatial queries and boundaries

`createWaterWorldFields` provides body membership, surface elevation, actual depth, submerged state, aggregate bounds and signed shoreline distance. Shoreline distance is measured to the **boundary of the union** of all configured bodies: internal edges hidden by overlaps or shared by edge-connected bodies are excluded. Positive values are inside the union; negative values are outside. Disjoint bodies still form a multi-component union, so the nearest exposed perimeter is used.

Boundaries are simple, non-self-intersecting polygons. Validation rejects non-finite/repeated vertices, zero-length edges, 180-degree reversals, zero-area polygons and non-adjacent segment intersections before triangulation. Holes are not supported.

## Existing lake terrain integration

`createWaterTerrainHeightAt(water, terrainHeightAt, shorelineTransitionWidth)` returns the existing lake terrain-height adapter. Within a water body it slopes from the water-surface elevation at the shore toward the configured bed elevation. Outside the union it blends back to the original terrain over the same transition width. This current adapter is a height-query function; it does not, by itself, guarantee that an arbitrary terrain mesh has been carved. River implementation must not repeat that limitation: its terrain contract requires mesh geometry and spatial queries to share the same adapted terrain values.

The `LakesideWaterV1` example uses this adapter for its ground mesh. The same water fields are also passed to the shared `scatterLayer` exclusion predicate so trees avoid the water and its immediate bank, while reeds are sampled only in a narrow exterior shoreline band.

## Existing geometry and rendering

`createWaterSurfaceGeometry` ear-clips validated simple polygons, including concave outlines. `WaterSurface` is the reusable Three.js still-water renderer; colour, roughness, metalness and opacity are presentation inputs. The composition may author a denser irregular outline, but shared modules do not assume lake shape or shoreline style.

## Backward compatibility requirements

- Existing `WaterSystemConfig` values containing only `bodies` and optional `shorelineBand` remain source-compatible.
- Existing `WaterBodyDefinition`, `WaterWorldFields`, `WaterPointSample`, `createWaterWorldFields`, `createWaterTerrainHeightAt` and `createWaterSurfaceGeometry` behaviour remains unchanged for lake-only callers.
- Existing lake geometry, depth calculations, shoreline distances, materials, presets and composition output must not change.
- Environments without water retain identical terrain heights, seeded random sequences, scatter placements, paths and rendered output.
- River declarations are opt-in. No existing environment is assigned a river by default.
- River work must not change the existing water-body kind union or reinterpret existing `surfaceElevation`, `bedElevation` or `depthOffset` semantics.

## Phase boundaries

Phase 0 defines declarations, semantics, contracts, validation policy and compatibility tests only. It does not implement centreline sampling, offset/bank geometry, riverbed geometry, terrain carving, mesh updates, river rendering, lake junction meshes or forest integration. Those belong to later approved phases.


## River centreline and channel geometry (Phase 1)

The first runtime geometry pipeline is exposed by `generateRiverGeometry(river, config)` in `water-river-geometry.ts`. It is deliberately separate from the still-water polygon implementation. `validateWaterSystemConfig` now validates optional river declarations and numerical river geometry settings before the water configuration is accepted. River IDs must be unique across lake bodies and river declarations; existing lake hydrology connection references continue to resolve only against water-body IDs.

The pipeline:

1. Validates finite control-point coordinates/profile values, positive wetted width and bed depth, non-zero consecutive path segments, positive bank width, non-negative transition width/slope, and all geometry limits.
2. Evaluates each control-point interval with centripetal Catmull–Rom (`alpha = 0.5`) and recursively subdivides until chord error, sample spacing, tangent change, width change and surface-elevation change satisfy the configured tolerances. The hard sample cap and recursion-depth guard fail explicitly if convergence is not achieved.
3. Computes each control-point profile by the accumulated sampled arc length within its interval, then accumulates global centreline distance.
4. Constructs left/right channel boundaries from the authored control-point polyline, using incoming/outgoing segment tangents and side-specific normals at each waypoint. Adaptive spline samples describe the centreline but are not treated as independent offset corners. On the inside of a turn, the converging offset segments are trimmed at their intersection; on the outside, a miter is used only within `maxMiterRatio`, otherwise a bevel connects the incoming and outgoing offset points. This avoids repeated bevels along a smooth sampled curve, prevents inner-corner folds, and bounds outer spikes.
5. Validates the actual generated centreline, boundaries and footprint. The optional bend-radius estimate is only an early warning; it never overrides final geometry validation.

The generated result is deterministic for identical input values and settings. It includes sampled centreline/profile values, both channel boundaries, per-side join decisions, a consistently counter-clockwise footprint, approximation error and warnings. Invalid geometry throws an error naming the river and failed validation conditions.

Final validation covers non-finite samples/vertices, zero-length generated segments, unstable or reversing tangents, excessive curvature warnings, collapsed/reversed cross-sections, boundary and footprint self-intersections, left/right boundary intersections, footprint area/winding, approximation error and sample count.

Phase 1 intentionally stops at the channel plan-view geometry. It does not carve terrain, update terrain meshes, generate a riverbed, create a water surface, render, join lakes, expose runtime river spatial queries, integrate forests or simulate flow. Existing lake functions and rendering paths are unchanged.
