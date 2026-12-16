# Lakeside water shoreline views

A four-frame review composition demonstrating the shared still-water contract from four close shoreline camera positions: north, east, south and west. Each frame keeps the same generated lake, basin terrain, trees and reeds; only the camera and view label change.

It combines the common terrain field with `createWaterTerrainHeightAt` to form a basin that rises to the water surface at the shoreline and returns smoothly to the original terrain outside the bank. The shared `scatterLayer` sampler consumes the water union distance through `excludeAt`: tree placements avoid water and the immediate bank, while a second reed layer is restricted to the near-shore exterior band.

The shoreline outline is composition-authored at higher resolution; shared water modules do not hardcode a lake-specific shape. Render all four views together with `npm run still -- LakesideWaterV1 0,1,2,3`. The review workflow produces a single four-frame contact sheet. No catalogue assets or dependencies are introduced.

Flow, tides, waves, reflection/refraction, full bathymetry and biome-specific vegetation assets remain future work.
