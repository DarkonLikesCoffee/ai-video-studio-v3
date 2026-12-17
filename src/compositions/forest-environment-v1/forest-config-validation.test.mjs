import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {DEFAULT_FOREST_CONFIG} from "./forest-config.ts";
import {FOREST_CONFIG_PRESETS} from "./forest-presets.ts";
import {assertForestConfigValid,validateForestConfig} from "./forest-config-validation.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const options={
  catalogueIds:new Set(Object.keys(catalogue)),
  compositionAssetIds:new Set(manifest.assets),
};
const copy=value=>structuredClone(value);

test("default forest and every preset pass structural and asset validation",()=>{
  assert.deepEqual(validateForestConfig(DEFAULT_FOREST_CONFIG,options),[]);
  for(const preset of FOREST_CONFIG_PRESETS){
    assert.deepEqual(validateForestConfig(preset.config,options),[],preset.id);
  }
});

test("validation aggregates invalid bounds, density, path and fog settings",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.world.bounds.minX=80;
  config.world.density.min=.9;
  config.world.density.max=.1;
  config.world.corridor.startZ=90;
  config.world.corridor.endZ=-90;
  config.presentation.atmosphere.fogFar=20;
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("world.bounds.minX must be less than maxX")));
  assert.ok(errors.some(error=>error.includes("world.density.min must not exceed max")));
  assert.ok(errors.some(error=>error.includes("world.corridor.startZ must be less than endZ")));
  assert.ok(errors.some(error=>error.includes("fogFar must be greater")));
});

test("validation rejects impossible placement targets and unsafe spatial-hash settings",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.scatterLayers.canopy.count=50000;
  config.scatterLayers.canopy.attempts=100;
  config.scatterLayers.canopy.neighbourCells=0;
  config.scatterLayers.understory.attempts=10;
  config.scatterLayers.understory.neighbourCells=0;
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("canopy.attempts must be at least")));
  assert.ok(errors.some(error=>error.includes("canopy.count exceeds the approximate spacing capacity")));
  assert.ok(errors.some(error=>error.includes("canopy.neighbourCells is too small")));
  assert.ok(errors.some(error=>error.includes("understory.attempts must be at least")));
  assert.ok(errors.some(error=>error.includes("understory.neighbourCells is too small")));
});

test("validation rejects asset IDs absent from catalogue or composition manifest",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.assets.deciduousModels[0]="missing-pack/missing-tree";
  config.assets.groundAssets[0].id="missing-pack/missing-bush";
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("missing from the shared catalogue: missing-pack/missing-tree")));
  assert.ok(errors.some(error=>error.includes("missing from this composition's assets.json manifest: missing-pack/missing-tree")));
  assert.ok(errors.some(error=>error.includes("missing from the shared catalogue: missing-pack/missing-bush")));
});

test("validation rejects duplicate or empty asset sets and unusable weights",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.assets.deciduousModels=[];
  config.assets.coniferModels[1]=config.assets.coniferModels[0];
  for(const asset of config.assets.groundAssets){
    asset.denseWeight=0;
    asset.openWeight=0;
  }
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("deciduousModels must not be empty")));
  assert.ok(errors.some(error=>error.includes("coniferModels must not contain duplicate")));
  assert.ok(errors.some(error=>error.includes("dense ground weights must have a positive total")));
  assert.ok(errors.some(error=>error.includes("open ground weights must have a positive total")));
});

test("validation rejects malformed scales, colours, probabilities and path widths",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.scatterLayers.canopy.youngScale=[1.2,.4];
  config.assets.pineChanceBase=1.5;
  config.assets.foliageColors=["orange"];
  config.world.corridor.halfWidthBase=.1;
  config.world.corridor.widthWaves=[{amplitude:2,frequency:1,phase:0}];
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("youngScale minimum must not exceed maximum")));
  assert.ok(errors.some(error=>error.includes("pine probability must stay between 0 and 1")));
  assert.ok(errors.some(error=>error.includes("foliageColors[0] must be a hexadecimal CSS colour")));
  assert.ok(errors.some(error=>error.includes("corridor width becomes zero or negative")));
});

test("assertForestConfigValid throws one actionable error containing all detected problems",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.presentation.camera.near=100;
  config.presentation.camera.far=10;
  assert.throws(
    ()=>assertForestConfigValid(config,options),
    error=>error instanceof Error
      &&error.message.includes("Invalid forest configuration")
      &&error.message.includes("camera.far must be greater than near")
  );
});

test("validation does not mutate valid input configurations",()=>{
  const before=JSON.stringify(DEFAULT_FOREST_CONFIG);
  assert.deepEqual(validateForestConfig(DEFAULT_FOREST_CONFIG,options),[]);
  assert.equal(JSON.stringify(DEFAULT_FOREST_CONFIG),before);
});


test("optional forest water configuration is validated, including shoreline-to-path clearance",()=>{
  const config=copy(DEFAULT_FOREST_CONFIG);
  config.water={bodies:[{id:"invalid",kind:"lake",surfaceElevation:0,
    boundary:{kind:"polygon",points:[{x:8,z:-4},{x:12,z:-4},{x:12,z:4},{x:8,z:4}]}}]};
  const errors=validateForestConfig(config,options);
  assert.ok(errors.some(error=>error.includes("water shoreline transition overlaps the forest path corridor")));
});
