# Lakeside water vertical slice

A one-frame composition demonstrating the shared still-water contract. It combines the common terrain field with `createWaterTerrainHeightAt` to form a basin that rises to the water surface at the shoreline and returns smoothly to the original terrain outside the bank.

The shared `scatterLayer` sampler consumes the water union distance through `excludeAt`: tree placements avoid water and the immediate bank, while a second reed layer is restricted to the near-shore exterior band. This makes water data a real constraint on another environment subsystem.

The shoreline outline is composition-authored at higher resolution; shared water modules do not hardcode a lake-specific shape. Render with `npm run still -- LakesideWaterV1 0`. No catalogue assets or dependencies are introduced.

Flow, tides, waves, reflection/refraction, full bathymetry and biome-specific vegetation assets remain future work.
