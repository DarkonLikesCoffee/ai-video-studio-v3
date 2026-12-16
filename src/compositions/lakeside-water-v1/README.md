# Lakeside water vertical slice

A one-frame composition demonstrating the shared still-water contract. It combines the common terrain height field, shared water data/query fields and shared WaterSurface geometry renderer. Ground material tint is driven by shoreline distance to prove another environment subsystem can consume water state.

Render with `npm run still -- LakesideWaterV1 0`. No catalogue assets or dependencies are introduced. Flow, tides, waves, reflection/refraction and full bathymetry are future work.
