import test from "node:test";
import assert from "node:assert/strict";
import {validateEnvironmentConfig} from "./environment-config-validation.ts";
import {DEFAULT_FOREST_CONFIG} from "../../compositions/forest-environment-v1/forest-config.ts";
import {DESERT_CONFIG} from "../../compositions/desert-environment-v1/desert-config.ts";

test("forest and desert use the same validated environment config envelope",()=>{
  assert.deepEqual(validateEnvironmentConfig(DEFAULT_FOREST_CONFIG),[]);
  assert.deepEqual(validateEnvironmentConfig(DESERT_CONFIG),[]);
});

test("shared validator rejects malformed named layers and spacing configuration",()=>{
  const config=structuredClone(DESERT_CONFIG);
  config.scatterLayers.surface.attempts=2;
  config.scatterLayers.surface.neighbourCells=0;
  config.scatterLayers.surface.clusterAround={layer:"missing",probability:0.5,distance:{radiusFactor:0.4,jitter:1}};
  const errors=validateEnvironmentConfig(config);
  assert.ok(errors.some(error=>error.includes("surface.attempts must be at least count")));
  assert.ok(errors.some(error=>error.includes("surface.neighbourCells is too small")));
  assert.ok(errors.some(error=>error.includes("clusterAround.layer does not exist")));
});


test("shared validator rejects scatter bounds outside the world sampling domain",()=>{
  const config=structuredClone(DESERT_CONFIG);
  config.scatterLayers.surface.bounds={
    minX:config.world.bounds.minX-1,
    maxX:config.world.bounds.maxX,
    minZ:config.world.bounds.minZ,
    maxZ:config.world.bounds.maxZ+1,
  };
  assert.ok(validateEnvironmentConfig(config).some(error=>
    error==="scatterLayers.surface.bounds must be contained within world.bounds"
  ));
});
