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

test("Japanese bamboo forest is rectangular and uses only declared catalogue assets",()=>{
 const config=JAPANESE_BAMBOO_FOREST_CONFIG;
 assert.deepEqual(validateForestConfig(config,{catalogueIds,compositionAssetIds:manifestIds}),[]);
 assert.equal(manifestIds.size,16);
 assert.ok(manifestIds.has("stylized-nature/fern-1"));
 assert.deepEqual([config.world.bounds.maxX-config.world.bounds.minX,config.world.bounds.maxZ-config.world.bounds.minZ],[180,140]);
 assert.deepEqual(config.presentation.ground.size,[180,140]);
 assert.deepEqual([config.world.corridor.startZ,config.world.corridor.endZ],[-70,70]);
 assert.equal(config.presentation.camera.views.length,3);
 assert.ok(config.assets.deciduousModels.every(id=>id.startsWith("cube-world/bamboo")));
 assert.ok(config.assets.groundAssets.every(asset=>manifestIds.has(asset.id)));
 assert.ok(config.assets.groundAssets.some(asset=>asset.id.includes("grass")));
});

test("rectangular bamboo forest generation is deterministic and stays inside its bounds",()=>{
 const config=JAPANESE_BAMBOO_FOREST_CONFIG;
 const first=generateForestWorld(config),second=generateForestWorld(config);
 assert.deepEqual(second.placements,first.placements);
 assert.equal(first.placements.filter(point=>point.layer==="canopy").length,config.scatterLayers.canopy.count);
 assert.equal(first.placements.filter(point=>point.layer==="understory").length,config.scatterLayers.understory.count);
 for(const point of first.placements){
  assert.ok(point.x>=config.world.bounds.minX&&point.x<=config.world.bounds.maxX);
  assert.ok(point.z>=config.world.bounds.minZ&&point.z<=config.world.bounds.maxZ);
 }
 for(let i=0;i<=config.world.corridor.segments;i++){
  const z=config.world.corridor.startZ+i*(config.world.corridor.endZ-config.world.corridor.startZ)/config.world.corridor.segments;
  const center=first.pathCenterAt(z),half=first.pathHalfWidthAt(z),edge=first.pathEdgeOffsetAt(z);
  assert.ok(center-half+edge>=config.world.bounds.minX);
  assert.ok(center+half+edge<=config.world.bounds.maxX);
 }
 const batches=buildForestAssetPlacements(first,config);
 assert.deepEqual(buildForestAssetPlacements(second,config),batches);
 const bamboo=new Set(config.assets.deciduousModels),background=new Set(config.assets.coniferModels);
 const bambooCount=batches.filter(batch=>bamboo.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 const backgroundCount=batches.filter(batch=>background.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 const groundCount=batches.filter(batch=>!bamboo.has(batch.id)&&!background.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 assert.equal(bambooCount,config.scatterLayers.canopy.count);
 assert.equal(backgroundCount,0,"ordinary background trees must not appear");
 assert.equal(groundCount,config.scatterLayers.understory.count);
 for(const batch of batches){
  assert.ok(manifestIds.has(batch.id),"batch asset must be declared in manifest: "+batch.id);
  for(const instance of batch.instances){
   assert.ok(instance.position.every(Number.isFinite));
   assert.ok(Number.isFinite(instance.rotation));
   assert.ok(Number.isFinite(instance.scale)&&instance.scale>0);
  }
 }
});
