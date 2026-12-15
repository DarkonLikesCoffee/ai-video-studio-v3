# Desert environment v1

This is a technical second-environment prototype, not a finished desert scene.

It reuses the forest prototype's deterministic world generator and asset-placement mapping. Its configuration reshapes the terrain into long dune ridges, uses the generated path as a dry wash, and places stones outside the wash.

The current catalogue contains suitable rock and pebble models but no desert vegetation or cactus models, so the prototype intentionally uses only those two asset types.

The configuration and generator still use forest-specific type and function names. That coupling is deliberate for this test: the next architecture step should extract only the parts that both environments have now demonstrated they need. Do not treat the current forest schema as the final shared API.
