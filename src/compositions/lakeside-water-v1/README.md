# Water environment comparison

A four-frame review composition comparing four genuinely different water layouts, not four material swatches on one shared lake.

- **Crystal-clear spring:** a compact, irregular pool with a light, translucent surface and a narrow natural bank.
- **Deep glacial lake:** a long, narrow, deep basin with dark blue water and a different shoreline footprint.
- **Swamp and marsh:** a low, partially flooded wetland with scattered shallow pools and short connecting sloughs, mottled muddy ground, gray-green translucent water, swamp oaks, hanging vines, lily pads, cattails, submerged seagrass, denser grass/fern/mushroom understory and fallen logs. The swamp uses an oblique camera so its water, trees and emergent vegetation can be judged in three dimensions.
- **Open coastal ocean:** a broad water body extending beyond the land domain, meeting an irregular coast. It includes a pale coastal margin and subtle surface streaks so it reads as open water rather than an enclosed lake.

The swamp vegetation follows the environmental logic of Minecraft's normal swamp biome (shallow scattered pools, swamp oaks with vines, lily pads, reeds and wetland ground cover) while retaining the project's stylized 3D presentation. Existing catalogue assets are reused for trees and understory; no external assets were imported.

Each variation gets its own water-body geometry, terrain adaptation, vegetation placement and shoreline palette. The shared water-world and surface renderer remain the common foundations; biome-specific layout and presentation stay local to this review composition.

The spring, deep lake and ocean use overhead plan views to make their water footprints and shorelines directly comparable. The swamp uses an oblique view to show its depth and vegetation structure. Render with `npm run still -- LakesideWaterV1 0,1,2,3`.

This is still a visual vertical slice. The swamp ripples are a lightweight visual treatment rather than a physical wave solver; the composition still does not implement tides, currents, refraction, underwater absorption or physically simulated hydrology.
