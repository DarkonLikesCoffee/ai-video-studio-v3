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

Control-point attributes and distanceAlongCenterline use exact Euclidean lengths of the authored straight segments. Profile values are linearly interpolated by the exact fraction along each segment. Width and bed depth must remain positive; the water surface must remain above the bed. The centreline is ordered from `start` to `end`; these endpoints are meaningful to connection declarations. A first version accepts one simple, unbranched centreline per river. Multiple tributaries, deltas and branching networks are out of scope.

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

This is a candidate design constraint, not a universal geometric guarantee. It is used only to flag risky authored bends; it does not guide tessellation or prove that offsets or the final mesh are valid. The actual generated centreline samples, left/right boundaries, junctions and triangulated geometry remain authoritative and must be validated after generation.

Validation must cover finite values, duplicate/zero-length path segments, curvature and tangent stability, local width changes, collapsed or reversed cross-sections, left/right boundary self-intersections, boundary-to-boundary intersections, invalid winding, zero-area regions, degenerate triangles, non-finite vertices and invalid junction topology. Polyline tessellation must have an explicit maximum station count and spacing bound. The authored polyline is the authoritative centreline. Phase 1 samples each straight segment at maxSampleSpacing; no Catmull–Rom or other smoothed centreline is generated. Each station has exactly one paired left/right cross-section point. At corners, the inner offset is trimmed to the intersection of its two offset lines, subject to maxMiterRatio and adjacent-segment clearance; the outer offset uses a bevel join. The joined boundary paths and complete closed footprint must pass strict intersection, edge, area and winding validation.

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

The river authoring and spatial-query contracts were introduced in Phase 0. Runtime river geometry, terrain and water-surface behavior are implemented in Phases 1–3. The current `WaterWorldFields` remains the lake/still-water query API; this does not imply that river query fields are already integrated into it. Phase 4.1 adds runtime validation for explicit river-to-lake connections without changing lake or river query/rendering behavior.

## River-lake connection contracts

### Implemented runtime validation (Phase 4.1)

`validateWaterSystemConfig` now validates the existing `RiverLakeConnection` contract; no competing connection type is introduced. `createRiverLakeJunctionDescriptors(config)` returns a deterministic array sorted by connection ID. Each descriptor contains the selected endpoint, terminal centre and cross-section, the two shoreline intersection points (ordered along the terminal cross-section), the anchor, the ordered source cross-section, river-interior direction, and the indices of polygon edges that overlap the terminal cross-section with positive length, plus surface/bed elevations and measured errors/grades. Phase 4.2 can consume this output without repeating reference, topology or terminal-intersection calculations.

A connection is valid only when:

- Its ID is non-empty and unique. Its river ID resolves to a valid river declaration and its lake body ID resolves to an existing body whose kind is exactly `lake` (not pond, sea or another still-water kind).
- The endpoint is exactly `start` or `end`. A river endpoint may be used once, and a lake may have only one inlet in this phase. Duplicate endpoint use and a second connection to the same lake are errors.
- `positionTolerance` is positive and finite. `lakeBoundaryPoint` must be within that distance of the actual lake polygon boundary, and both the selected river terminal centre and anchor must identify the same shoreline location within that tolerance. No endpoint or anchor is snapped, moved or rewritten.
- The terminal cross-section generated by the existing Phase 1 geometry must meet the lake boundary at exactly two unique points. Collinear overlap between the terminal cross-section and one or more consecutive shoreline edges is treated as the expected shared shoreline span; contiguous overlap intervals are merged into their two outer endpoints, while all positive-length overlapping edge indices are retained. This permits a straight seam to span multiple collinear polygon edges. Tangencies, multiple disconnected crossings, degenerate overlap and ambiguous orientation are rejected. The river-side probe must be outside the lake and the opposite-side probe inside it.
- The authoritative Phase 2 longitudinal profile sampled at the terminal centre must match the lake's horizontal `surfaceElevation` within `1e-4` world units. This is a numerical equality tolerance, not a visual allowance.
- The absolute grade of the final authored river segment approaching the selected endpoint must be no greater than `0.01` (1%). This deliberately limits the river to a near-horizontal approach so it does not meet the lake plane with a visible/physical slope discontinuity. The profile is not flattened or adjusted to pass.
- The lake must declare a finite absolute `bedElevation`. The absolute difference between the authoritative riverbed elevation at the mouth and lake bed must be no greater than `0.25 × (river wetted width / 2)`, equivalent to a maximum 25% grade across half the wetted width. An unspecified lake bed cannot be proven continuous and is rejected for a connection.

The numerical limits are exported as `RIVER_LAKE_SURFACE_ELEVATION_TOLERANCE`, `RIVER_LAKE_MAX_APPROACH_GRADE` and `RIVER_LAKE_MAX_BED_TRANSITION_GRADE` so downstream stages and tests can use the same documented contract. All geometric checks use authored world-space X/Z coordinates and do not infer connections from polygon overlap.

Unconnected lakes and rivers remain valid. Omitting `riverLakeConnections` retains legacy lake-only behavior; declaring rivers without connections retains the existing river-only Phase 1–3 behavior. The validator does not change `createWaterWorldFields`, river geometry, terrain adapters, water surfaces, forest presets or forest-water integration.

### Implemented shared junction geometry (Phase 4.2)

`src/shared/world/water-river-lake-junction.ts` exports `createRiverLakeJunctionGeometry(input)` and `validateRiverLakeJunctionGeometry(input, result)`. The input contains the existing Phase 4.1 `RiverLakeJunctionDescriptor`, the authoritative Phase 1 `RiverGeneratedGeometry`, and the existing lake `WaterBodyDefinition`. It does not create a second connection contract or repeat river/lake ID lookup, endpoint selection, topology, or shoreline intersection discovery.

The descriptor is checked against the supplied source geometry exactly: river/lake IDs, selected endpoint, Phase 1 terminal left/right points, river interior direction, Phase 4.1 shoreline intersections, lake surface elevation, and the declared shoreline edge indices must agree. No endpoint, anchor, boundary or profile is moved or snapped.

#### Seam construction and ordering

The shared seam is the straight terminal cross-section, ordered from Phase 1 `leftBoundary` to `rightBoundary` (the same order as `riverTerminalCrossSection` and `shorelineIntersections`). Its X/Z endpoints are copied directly from the validated descriptor/source cross-section; every vertex Y is exactly `descriptor.waterSurfaceElevation`, which Phase 4.1 already matched to the lake surface elevation. `seamT` increases monotonically from 0 to 1 in that left-to-right order.

`maxSeamSegmentLength` defaults to 1 world unit and must be positive and finite. The generator inserts deterministic, uniformly parameterized subdivisions so no segment exceeds that length. Existing lake polygon vertices lying along the seam are always retained, even when they are not on the uniform subdivision schedule. The union is sorted by `seamT`, and duplicate consecutive vertices are rejected. The exact same `sharedSeam.vertices` array is referenced by both `riverSide.vertices` and `lakeSide.vertices`; consumers must not independently copy, round, subdivide or reconstruct it.

#### Geometry ownership and constraints

- The river owns its existing Phase 1/3 water footprint up to its terminal cap. `riverSide` identifies that terminal cap and carries the seam plus the river-interior direction.
- The lake owns its existing polygon surface inward from the shoreline. `lakeSide` identifies the shoreline span and carries the same seam array plus the opposite interior direction.
- The shared edge itself owns no faces. `surfacePartition` explicitly records river ownership, lake ownership, and that no shared-edge or overlapping junction faces are generated.
- Phase 4.2 returns boundary constraints and validation metadata, not triangles or a junction patch. It does not alter either existing surface generator or renderer. Later surface integration must inject this exact shared seam into both triangulations while preserving single ownership of faces.

The seam must be an actual straight, collinear span of the lake polygon boundary and must exactly equal the Phase 1 terminal cross-section endpoints. Multiple consecutive collinear lake polygon edges are supported; all intermediate authored shoreline vertices are preserved. Reversed lake polygon winding is supported. Concave lake polygons are supported when the inlet lies on a valid straight boundary span and the two surface interiors remain disjoint. Curved river approaches and variable widths are supported because only the terminal cross-section is shared.

Non-collinear or curved shoreline spans are deliberately rejected. A straight Phase 1 terminal cross-section cannot be identical edge-to-edge with a curved/polyline shoreline span without changing the Phase 1 terminal-boundary contract or introducing a curved terminal cap. Phase 4.1 currently provides a straight terminal cross-section and its shoreline edge indices, which are sufficient for the supported collinear-span case. Supporting curved shoreline mouths would require a separately approved additive descriptor/terminal-boundary extension; this implementation does not silently approximate it.

#### Geometric validation

Generation rejects malformed descriptors, mismatched source IDs or endpoint data, invalid river geometry, invalid/self-intersecting lake polygons, stale shoreline edge indices, missing/incomplete/non-collinear shoreline coverage, non-identical seam endpoints, non-finite elevations/coordinates, non-positive seam length, duplicate/zero-length seam segments, incorrect vertex ordering or interpolation, excessive subdivision length, and overlapping river/lake surface interiors or boundary crossings away from the seam. Interior overlap is measured by triangulating both simple polygons and summing their pairwise triangle-intersection areas; this detects concave overlaps that vertex-only and vertex-average probes can miss. The result validator also rejects incomplete or malformed result structures without throwing. The exported validator can re-run source, ownership, seam identity and deterministic regeneration checks on a result. No triangles are generated in this phase, so triangle degeneracy and face winding are not applicable here.

The dedicated `RiverLakeJunctionReview` composition uses the actual Phase 4.2 generator and diagnostic river/lake surface footprints. It provides top-down, elevated straight-inlet, curved-inlet and seam close-up views. Its diagnostic colors and seam markers are review-only and do not alter production materials or renderers.

### Planned terrain and rendering work (Phases 4.3–4.4)

Phase 4.3 will define the unified terrain/bed adapter and transition. It is not implemented here. Phase 4.4 will integrate the exact Phase 4.2 seam constraints into lake and river surface triangulation/rendering. Existing renderers do not consume the new constraints yet; Phase 4.2 is an additive geometry/API stage only.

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

The runtime geometry pipeline is exposed by `generateRiverGeometry(river, config)` in `water-river-geometry.ts`. It uses **Option B: the authored control-point polyline is the authoritative channel centreline**. It passes through every authored control point. No smoothed Catmull–Rom centreline is generated or implied.

Each straight authored segment is tessellated so no station interval exceeds `maxSampleSpacing`. This setting controls tessellation only; it does not smooth or alter the path. Each station has exactly one corresponding left and right cross-section endpoint, computed from its segment tangent and the authored half-width. At a non-collinear corner, the waypoint is represented by two one-sided stations at the same position and cumulative distance, one for each adjacent segment direction. Collinear waypoints are coalesced to avoid duplicate edges.

The boundary paths are distinct from the per-station cross-section arrays. At each corner, the inside boundary is trimmed to the intersection of the incoming and outgoing offset lines. The outside boundary connects the two one-sided offset points with a bevel. The inside miter is accepted only when its length is within `maxMiterRatio` times the local half-width and it leaves positive clearance on both adjacent authored segments. A corner that exceeds this limit or consumes an adjacent segment is rejected with a diagnostic. The footprint is the closed polygon formed from the joined right boundary path followed by the reversed joined left boundary path.

Validation checks one-to-one station cross-sections, tangent/normal frames, station ordering and exact distance increments, cross-section orientation/midpoint/width, centreline containment, zero-length edges, adjacent-edge overlap, non-adjacent self-intersections, left/right boundary intersections, exact footprint construction, simple-polygon validity, positive area and counter-clockwise winding. It does not suppress genuine intersections. Tight, self-crossing or too-short corridors fail rather than being silently altered.

Because the centreline is piecewise linear and each station is interpolated directly on its authored segment, plan-view `approximationError` is exactly zero for this representation. Profile values and `distanceAlongCenterline` use exact Euclidean segment lengths and linear interpolation within each authored segment. This is exact for the authored polyline, not for any smoothed path.

The optional bend-radius estimate is a warning only; final joined-boundary and footprint validation is authoritative. The result is deterministic for identical input and settings.

Phase 1 stops at channel plan-view geometry. It does not carve terrain, update terrain meshes, generate a riverbed, create a water surface, render, join lakes, expose runtime river spatial queries, integrate forests or simulate flow. Existing lake functions and rendering paths are unchanged.


## River terrain adaptation (Phase 2)

`createRiverTerrainAdapter` in `water-river-terrain.ts` consumes a Phase 1 `RiverDefinition`, the original terrain height function and the Phase 1 geometry settings. It creates one authoritative adapted `heightAt(x, z)` function and a `sampleAt(x, z)` spatial query. The original terrain function is never mutated, and the lake-only `createWaterTerrainHeightAt` adapter remains unchanged and independent.

### Height semantics

- Original terrain elevation is the value returned by the supplied terrain function.
- Water-surface elevation and bed depth are interpolated from the exact Phase 1 authored-polyline profile.
- Riverbed elevation is `waterSurfaceElevation - bedDepth` (absolute world-space Y). It is below the water surface by the authored depth and is the terrain height throughout the wetted channel. The adapter rejects a bed above the original terrain instead of silently raising the channel floor; this is checked at generated stations and again at runtime queries.
- The bank shoulder spans `bankWidth` horizontally outward from each wetted channel edge. A cubic smoothstep raises the bed from riverbed elevation to water-surface elevation across this shoulder.
- The outer bank transition spans `bankTransitionWidth` beyond the shoulder. A second cubic smoothstep blends from water-surface elevation to the original terrain height. At the outer edge, the result is exactly the original terrain; outside the transition envelope, terrain is unchanged.
- Channel membership and bank offsets are measured from the exact Phase 1 footprint polygon, including its mitered inner corners, bevelled outer corners and terminal cross-sections. The nearest point on that polygon boundary determines the signed bank offset. The local profile is interpolated from the nearest authored centreline segment; when adjacent segments are within two world units of equal distance, their profile values are smoothly blended to avoid a discontinuity across the corner's medial region. This blends only the spatial profile selection, not the authored centreline or channel footprint. No separate capsule or smoothed centreline is substituted.

`sampleAt` reports `channel`, `bank` or `transition`, along with the original terrain elevation, adapted terrain elevation, water surface, bed elevation, bed depth, width and signed distances. It returns `undefined` outside the river's complete transition envelope. `heightAt` always returns a terrain elevation, including the untouched original terrain outside the envelope.

### Terminal cross-sections

The Phase 1 footprint is a closed polygon whose first and last edges are the authored terminal cross-sections. The channel exists only on or inside this footprint: the exact endpoint belongs to the channel boundary, while any point beyond the cap is outside the channel. Each candidate segment projection clamps to its authored segment endpoints. The ordinary two-world-unit profile blend still applies wherever another segment candidate is within that distance-difference radius; therefore a short first or last segment can blend its endpoint profile with the adjacent segment even at the cap. This does not move the cap or extend the channel: signed distance from the closed cap still drives only the finite bed-to-water shoulder over `bankWidth`, followed by the outer transition over `bankTransitionWidth`, and original terrain is restored at the apron edge. The profile-gradient bound below applies unchanged throughout both terminal aprons.

### Maximum bank slope and validation

`maxBankSlope` is the maximum permitted magnitude of the horizontal terrain gradient in the bank shoulder and outer bank transition. It does not constrain the longitudinal grade of the riverbed inside the channel.

The shoulder's analytic upper bound is `max(profileBedGradient, profileSurfaceGradient) + 1.5 * maxBedDepth / bankWidth`. The outer transition's analytic upper bound is `max(terrainGradientBound, profileSurfaceGradient) + 1.5 * maxAbsTerrainSurfaceDifference / bankTransitionWidth`. The derivation is as follows.

#### Analytic profile-gradient bound

Let `N` be the number of authored control points and `C=N-1` the number of authored straight segments. The implementation's `bestBySegment` map retains one candidate for each authored `segmentIndex`, not one candidate per tessellation interval. The generated subsegments partition each authored straight segment. Their minimum distance is exactly the distance to the whole closed segment, and the selected subsegment profile agrees with the authored linear profile at that closest point (including shared tessellation endpoints). Thus the candidate count is exactly `C`, independent of geometry sampling density.

For candidate `i`, let `d_i(p)` be the distance from query point `p` to its closed authored segment, and let `d_min(p)=min_i d_i(p)`. Distance to a closed segment is 1-Lipschitz, and a finite minimum of 1-Lipschitz functions is 1-Lipschitz. Hence `delta_i=d_i-d_min` is 2-Lipschitz over the entire plane, including closest-point projection transitions at segment endpoints and changes in nearest-candidate identity.

The actual implementation gives every candidate satisfying `delta_i < R` the weight `w_i=smoothstep(1-delta_i/R)`, with `R=2` world units; all other weights are zero. Cubic smoothstep has maximum derivative `1.5`, so every weight is `3/R`-Lipschitz. Both cutoffs are continuous, with zero smoothstep derivative at normalized inputs 0 and 1.

**The active set is not limited to the nearest two candidates.** All `C-1` non-nearest candidates can be active simultaneously, and the bound below includes all of them. At least one nearest candidate always has `delta_i=0` and weight 1, so `W=sum_i(w_i)>=1`. At any point where the weights are differentiable, every tied nearest candidate also has zero weight derivative: its smoothstep input is exactly 1, where smoothstep's derivative is zero. Therefore at most `C-1` candidate weight gradients can be nonzero. Each is bounded by `3/R`, giving:

`S = sum_i(|grad w_i|) <= 3(C-1)/R`.

For the normalized weights `alpha_i=w_i/W`, the quotient rule gives:

`sum_i(|grad alpha_i|) <= S/W + |grad W|/W <= 2S/W <= 6(C-1)/R`,

because `|grad W| <= sum_i(|grad w_i|)=S` and `W>=1`. This calculation includes the full active candidate set, even when every non-nearest candidate contributes. At nearest-candidate ties, multiple candidates can have weight 1, but their weight derivatives are zero at the tie because smoothstep is flat at 1. Candidate ordering therefore causes no jump or omitted derivative term. The weights and their normalization are globally Lipschitz; the almost-everywhere gradient bound extends to the global Lipschitz bound by absolute continuity along any line segment. The zero-weight cutoff is handled the same way because smoothstep is flat at 0.

Each candidate scalar profile is the authored linear profile composed with projection onto its closed segment. Projection onto a closed convex segment is non-expansive, including when the closest point transitions onto or off either endpoint. Its profile gradient is therefore bounded by the maximum authored-segment slope `M`. The bed profile is also linear on each authored segment because it interpolates the authored endpoint values `waterSurfaceElevation-bedDepth`.

The returned profile is `P=sum_i(alpha_i*f_i)`. Since the normalized weights sum to one, `sum_i(grad alpha_i)=0`. Subtracting the minimum authored profile value `f_min` from every candidate profile leaves the blend unchanged and gives `0<=f_i-f_min<=Delta`, where `Delta` is the maximum-minus-minimum authored profile range. Therefore:

`|grad P| <= M + Delta*sum_i(|grad alpha_i|) <= M + 6(C-1)*Delta/R`.

With `C=N-1`, this is the implementation's existing formula:

`profileGradientBound = M + 6*(N-2)*Delta/R`.

This derivation applies separately to water-surface elevation and bed elevation. It covers the entire plane: channel interior, all segment-transition and multi-candidate blend regions, candidate-order/tie boundaries, closest-point projection transitions, and both terminal aprons. The first and last candidates are ordinary closed-segment projections; clamping at their endpoints preserves non-expansiveness. Variable width does not enter this vertical-profile bound; it changes the validated footprint, whose signed distance remains 1-Lipschitz for the shoulder/transition formulas. Tight bends that pass Phase 1 footprint validation do not change the candidate-distance or profile argument.

The shoulder's analytic upper bound is `max(profileBedGradient, profileSurfaceGradient) + 1.5*maxBedDepth/bankWidth`. The outer transition's analytic upper bound is `max(terrainGradientBound, profileSurfaceGradient) + 1.5*maxAbsTerrainSurfaceDifference/bankTransitionWidth`. These follow from the same smoothstep derivative bound and the 1-Lipschitz signed distance to the closed footprint.

A plain `terrainHeightAt(x, z)` callback provides no derivative guarantee. Adapter creation therefore requires `terrainGradientBound`: a caller-certified global upper bound for the magnitude of the source terrain's horizontal gradient over the complete affected bounds. Missing or non-finite bounds are rejected. A regular validation grid samples the complete expanded bounds, checks observed finite-difference gradients against the declaration, and computes a bound on the maximum terrain-to-water elevation difference by adding the terrain/profile Lipschitz constant times the grid's covering radius. The resulting analytic shoulder and transition bounds are compared with `maxBankSlope`; configurations that cannot satisfy the limit are rejected. The bed-clearance check uses the same covering-radius method and rejects cases where the source terrain cannot be proven to remain above the configured bed.

The global guarantee is conditional on the caller's `terrainGradientBound` being a true bound for the supplied terrain function throughout the affected region. Grid finite differences and the additional 96-sample lateral cross-section checks are diagnostics that can detect a false declaration at sampled locations; they are not, by themselves, proofs of a global derivative bound. Terrain generators that cannot provide a reliable global bound are unsupported and must not be passed to this adapter. Errors identify the failed bound and recommend a wider bank/transition, a lower bed or profile variation, a tighter validation grid, or a corrected source-terrain bound.

### Mesh bounds and resolution

The adapter exposes `meshRequirements.requiredBounds` and `meshRequirements.maximumGridSpacing`. Required bounds are the axis-aligned bounds of the Phase 1 footprint expanded on every side by `bankWidth + bankTransitionWidth`; mesh bounds must cover this entire area, including both terminal aprons. The maximum permitted grid spacing is the minimum of one quarter of the minimum channel width, one quarter of `bankWidth`, one quarter of `bankTransitionWidth`, and half the largest generated Phase 1 station interval. Both X and Z grid spacings must be no greater than this value. This provides at least four cells across each smallest width feature and at least two cells per largest geometry station interval. `createRiverTerrainMeshData` rejects insufficient bounds and under-resolved grids rather than silently creating a mesh that cannot represent the envelope.

Callers should obtain the bounds and spacing from `adapter.meshRequirements`, expand those bounds if desired, and choose segment counts so the resulting X/Z cell sizes meet the stated limit. These are explicit sampling requirements, not a guarantee that every arbitrary procedural shape is visually converged at any camera distance; use a finer grid where additional visual detail is required.

### Mesh and spatial-query identity

`createRiverTerrainMeshData` validates complete envelope coverage and feature-based resolution, then builds regular-grid world-space vertices by calling the adapter's exact `heightAt` function for every vertex. `RiverTerrainMesh` turns that data into a Three.js `BufferGeometry` with indexed triangles and computed normals/bounds. Runtime point queries call the same `heightAt` function. Mesh Y coordinates are stored as Float32, so they equal the Float32-rounded result of a query at the corresponding mesh X/Z coordinate; no second river-height formula exists in the mesh path.

The mesh grid bounds and segment counts are explicit inputs. A renderer must use `createRiverTerrainMeshData` / `RiverTerrainMesh` for the terrain surface it renders and must use the same adapter for props or spatial height queries. Independently sampling the original terrain function would bypass carving and is not the Phase 2 contract.

### Phase 2 scope

This phase provides reusable river terrain adaptation and renderable mesh construction only. It does not add a river water-surface mesh, water rendering/materials, river-to-lake junctions, forest/scatter integration, flow simulation, or changes to any existing lake composition. Existing lake terrain adaptation and lake regression tests remain unchanged.


## River water-surface geometry (Phase 3)

`createRiverWaterSurfaceGeometry(geometry, maxTriangleEdge?)` in `water-river-surface.ts` creates a dedicated, indexed water mesh from the validated Phase 1 `RiverGeneratedGeometry`. It does not derive a second centreline, width, offset curve or channel polygon. The closed Phase 1 `footprint` is the exact plan-view boundary of the water surface, including its joined left/right paths and the two terminal cross-section caps.

### Authoritative longitudinal elevation

Every initial boundary vertex and every refinement vertex obtains its Y elevation from `sampleRiverLongitudinalProfile` in `water-river-terrain.ts`. That exported function delegates directly to the same private `nearestProfile` evaluator used by `createRiverTerrainAdapter`; it is not a second interpolation implementation.

The evaluator projects onto each authored straight centreline segment, calculates exact cumulative distance along that segment, interpolates the authored surface/bed/width profile by segment fraction, and applies the existing two-world-unit smooth spatial blend between nearby segment candidates around bends. Thus the water mesh and Phase 2 terrain/spatial queries share segment identity, distance semantics, endpoint projection and corner blending. No renderer-side flattening, clamping or fallback profile is applied. Missing or invalid profile values reject mesh generation.

### Width, boundaries and terminal caps

The water polygon comes from the Phase 1 generated footprint. Its left/right boundary paths already encode the full wetted width at each station, variable width interpolation, inner miter trims, outer bevel joins and the terminal cross-sections. Phase 3 does not reconstruct these offsets. Polygon triangulation covers the closed footprint, so the water surface terminates at the same start/end caps as the channel and does not extend into the bank shoulder or outer transition.

### Triangulation and numerical validation

The simple counter-clockwise footprint is first reduced only by removing redundant collinear boundary samples that lie between their neighbours; this preserves the exact polygon boundary. The cleaned contour is triangulated with Three.js's Earcut-backed `ShapeUtils`. Any degenerate face after cleanup is rejected, and the sum of triangle areas must match the validated footprint area within a small numeric tolerance. Each triangle is uniformly subdivided until its horizontal edges meet the requested `maxTriangleEdge` (default 2 world units). Every new vertex is sampled through the authoritative Phase 2 profile evaluator. Triangle indices are reversed for upward-facing Three.js faces. Vertex normals are calculated from centred finite differences of the same authoritative water-elevation evaluator (0.25 world-unit sample step), then normalized with positive Y; this avoids facet seams from triangle-local normal averaging while following the actual longitudinal slope.

Generation rejects invalid Phase 1 geometry, non-finite or missing profile samples, non-positive bed depth, non-positive water-to-bed clearance, degenerate/inverted triangles, invalid normals, and triangles exceeding the refinement bound. It does not discard bad sections or alter authored elevations to make a mesh appear valid. `validateRiverWaterSurfaceGeometry` exposes the numerical checks for tests and downstream consumers.

The authored profile evaluator has positive water-to-bed clearance everywhere in its domain because it blends positive authored bed depths with non-negative normalized weights. The generated mesh checks this clearance at every Float32 vertex. The triangulated surface is a piecewise-planar approximation between those vertices; its accuracy is controlled by `maxTriangleEdge`, not an analytic curvature/error bound. Triangle area, winding, finite normals and horizontal edge length are checked numerically. These checks do not constitute a formal proof of global geometric non-intersection at arbitrary floating-point precision.

### Rendering and reuse

`RiverWaterSurface` in `src/shared/three/environment/RiverWaterSurface.tsx` is the shared renderer. It accepts Phase 1 geometry and a separate reusable material configuration. It owns and disposes its Three.js geometry on replacement and unmount. The existing polygon-based `WaterSurface` and lake path are unchanged.

Any environment can later render a river by passing the same validated `RiverGeneratedGeometry` used by its Phase 2 `RiverTerrainAdapter` to `RiverWaterSurface`. The environment must continue to use that adapter for its carved terrain mesh and spatial queries. Phase 3 does not add lake junctions, forest river placement, flow animation, foam, waterfalls or rapids.

The dedicated `RiverPhase3Review` composition contains a straight sloped river and a curved sloped river, both with variable widths and visible Phase 2 terrain/bed geometry. Its four still frames provide elevated, low-oblique, curved-channel and channel-edge close-up views.
