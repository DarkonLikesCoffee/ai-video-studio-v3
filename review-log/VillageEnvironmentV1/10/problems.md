# VillageEnvironmentV1 · Round 10

## Review coverage
- Introduced the catalogue's `wall-uneven-brick-straight` asset into the village-only composition manifest.
- The brick wall is assigned to the rear and side wall modules of a deterministic subset of cottages (lot indices where index modulo four equals one).
- The street-facing door and window modules remain unchanged.
- The new regression test compares the brick and plaster straight-wall size, bounds, and pivot metadata and checks the deterministic module counts.
- This is a material/module substitution test; it does not add a new shared environment or asset-rendering abstraction.

## Technical issues
- Round 10 CI and render are pending.
- The selected brick model must remain dimension- and pivot-compatible with the plaster straight-wall module. The regression test fails if the catalogue metadata diverges.

## Three worst aesthetic problems
1. The ten cottages still share the same overall footprint and roof silhouette.
2. The current high aerial camera makes wall-material differences difficult to inspect.
3. The village remains a sparse layout diagnostic rather than a finished populated scene.

## Motion check
This is a one-frame static environment diagnostic. No moving subject is present.

## Review focus
- Confirm brick modules align with the existing side and rear plaster-wall positions without visible offsets or gaps.
- Confirm the asset manifest downloader fetches only the newly selected module in addition to the existing village pack assets.
- Preserve the shared terrain fields and asset-batch contracts.
