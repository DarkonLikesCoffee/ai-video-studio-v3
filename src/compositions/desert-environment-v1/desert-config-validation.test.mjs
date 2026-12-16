import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {DESERT_CONFIG} from "./desert-config.ts";
import {assertDesertConfigValid,validateDesertConfig} from "./desert-config-validation.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const options={catalogueIds:new Set(Object.keys(catalogue)),compositionAssetIds:new Set(manifest.assets)};
const copy=()=>structuredClone(DESERT_CONFIG);

test("default desert configuration passes structural and asset validation",()=>{
  assert.deepEqual(validateDesertConfig(DESERT_CONFIG,options),[]);
  assert.doesNotThrow(()=>assertDesertConfigValid(DESERT_CONFIG,options));
});

test("validation rejects unsafe rock placement and spatial-hash settings",()=>{
  const config=copy();
  config.scatterLayers.surface.attempts=10;
  config.scatterLayers.surface.neighbourCells=0;
  const errors=validateDesertConfig(config,options);
  assert.ok(errors.some(error=>error.includes("attempts must be at least")));
  assert.ok(errors.some(error=>error.includes("neighbourCells is too small")));
});

test("validation rejects invalid terrain, density, and corridor ranges",()=>{
  const config=copy();
  config.world.bounds.minX=80;
  config.world.density.min=.9;
  config.world.density.max=.1;
  config.world.corridor.startZ=90;
  config.world.corridor.endZ=-90;
  config.world.corridor.halfWidthBase=.1;
  config.world.corridor.widthWaves=[{amplitude:2,frequency:1,phase:0}];
  const errors=validateDesertConfig(config,options);
  assert.ok(errors.some(error=>error.includes("bounds.minX must be less than maxX")));
  assert.ok(errors.some(error=>error.includes("density.min must not exceed max")));
  assert.ok(errors.some(error=>error.includes("corridor.startZ must be less than endZ")));
  assert.ok(errors.some(error=>error.includes("corridor width becomes zero or negative")));
});

test("validation rejects missing assets, duplicate choices, and unusable weights or scales",()=>{
  const config=copy();
  config.assets.choices[0].id="missing-pack/missing-rock";
  config.assets.choices[1].id=config.assets.choices[0].id;
  config.assets.choices[0].weight=0;
  config.assets.choices[1].weight=0;
  config.assets.choices[0].scale=[1,-1];
  const errors=validateDesertConfig(config,options);
  assert.ok(errors.some(error=>error.includes("missing from the shared catalogue")));
  assert.ok(errors.some(error=>error.includes("missing from this composition's assets.json")));
  assert.ok(errors.some(error=>error.includes("must not contain duplicate IDs")));
  assert.ok(errors.some(error=>error.includes("positive total weight")));
  assert.ok(errors.some(error=>error.includes("scale[1] must be at least")));
});

test("validation rejects invalid presentation dimensions and camera settings",()=>{
  const config=copy();
  config.presentation.ground.segments=[2000,2000];
  config.presentation.atmosphere.fogFar=20;
  config.presentation.camera.near=100;
  config.presentation.camera.far=10;
  const errors=validateDesertConfig(config,options);
  assert.ok(errors.some(error=>error.includes("more than one million cells")));
  assert.ok(errors.some(error=>error.includes("fogFar must be greater")));
  assert.ok(errors.some(error=>error.includes("camera.far must be greater than near")));
});

test("assertion reports all detected errors and validation does not mutate valid input",()=>{
  const config=copy();
  config.scatterLayers.surface.cellSize=0;
  assert.throws(()=>assertDesertConfigValid(config,options),/Invalid desert configuration/);
  const before=JSON.stringify(DESERT_CONFIG);
  assert.deepEqual(validateDesertConfig(DESERT_CONFIG,options),[]);
  assert.equal(JSON.stringify(DESERT_CONFIG),before);
});
