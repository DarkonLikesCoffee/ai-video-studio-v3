import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {JAPANESE_BAMBOO_FOREST_CONFIG} from "./japanese-bamboo-forest-config.ts";
import {generateForestWorld} from "../forest-environment-v1/forest-world.ts";
import {buildForestAssetPlacements} from "../forest-environment-v1/forest-asset-placement.ts";
import {validateForestConfig} from "../forest-environment-v1/forest-config-validation.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const catalogueIds=new Set(Object.keys(catalogue)),manifestIds=new Set(manifest.assets);

test("Japanese bamboo forest config validates only against its declared catalogue assets",()=>{
 assert.deepEqual(validateForestConfig(JAPANESE_BAMBOO_FOREST_CONFIG,{catalogueIds,compositionAssetIds:manifestIds}),[]);
 assert.equal(manifestIds.size,15);
 assert.ok(JAPANESE_BAMBOO_FOREST_CONFIG.assets.deciduousModels.every(id=>id.startsWith("cube-world/bamboo")));
 assert.ok(JAPANESE_BAMBOO_FOREST_CONFIG.assets.groundAssets.every(asset=>manifestIds.has(asset.id)));
});

test("Japanese bamboo forest generation and asset assignment are deterministic",()=>{
 const config=JAPANESE_BAMBOO_FOREST_CONFIG;
 const first=generateForestWorld(config),second=generateForestWorld(config);
 assert.deepEqual(second.placements,first.placements);
 assert.equal(first.placements.filter(point=>point.layer==="canopy").length,config.scatterLayers.canopy.count);
 assert.equal(first.placements.filter(point=>point.layer==="understory").length,config.scatterLayers.understory.count);
 const batches=buildForestAssetPlacements(first,config);
 assert.deepEqual(buildForestAssetPlacements(second,config),batches);
 const bamboo=new Set(config.assets.deciduousModels),background=new Set(config.assets.coniferModels);
 const bambooCount=batches.filter(batch=>bamboo.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 const backgroundCount=batches.filter(batch=>background.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 const groundCount=batches.filter(batch=>!bamboo.has(batch.id)&&!background.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 assert.equal(bambooCount+backgroundCount,config.scatterLayers.canopy.count);
 assert.equal(groundCount,config.scatterLayers.understory.count);
 assert.ok(bambooCount>backgroundCount*8,"bamboo should dominate the canopy");
 for(const batch of batches){
  assert.ok(manifestIds.has(batch.id),"batch asset must be declared in manifest: "+batch.id);
  for(const instance of batch.instances){
   assert.ok(instance.position.every(Number.isFinite));
   assert.ok(Number.isFinite(instance.rotation));
   assert.ok(Number.isFinite(instance.scale)&&instance.scale>0);
  }
 }
});
