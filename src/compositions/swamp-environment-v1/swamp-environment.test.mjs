import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {SWAMP_CONFIG} from "./swamp-config.ts";
import {generateSwampWorld} from "./swamp-world.ts";
import {buildSwampAssetPlacements} from "./swamp-asset-placement.ts";
import {validateForestConfig} from "../forest-environment-v1/forest-config-validation.ts";
const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const options={catalogueIds:new Set(Object.keys(catalogue)),compositionAssetIds:new Set(manifest.assets)};
test("swamp config passes the shared and forest-compatible environment contract",()=>assert.deepEqual(validateForestConfig(SWAMP_CONFIG,options),[]));
test("swamp world and selected assets are deterministic",()=>{
 const a=generateSwampWorld(),b=generateSwampWorld();assert.deepEqual(b.placements,a.placements);
 const aa=buildSwampAssetPlacements(a),bb=buildSwampAssetPlacements(b);assert.deepEqual(bb,aa);
 assert.equal(a.placements.filter(p=>p.layer==="canopy").length,SWAMP_CONFIG.scatterLayers.canopy.count);
 assert.equal(a.placements.filter(p=>p.layer==="understory").length,SWAMP_CONFIG.scatterLayers.understory.count);
 for(const batch of aa.catalogue){assert.ok(options.catalogueIds.has(batch.id));assert.ok(options.compositionAssetIds.has(batch.id));for(const item of batch.instances)assert.ok(item.scale>0&&item.position.every(Number.isFinite));}
 assert.ok(aa.reeds.length>0&&aa.logs.length>0&&aa.knees.length>0&&aa.twistedTrees.length>0);
 const nativeTrees=aa.catalogue.filter(batch=>SWAMP_CONFIG.assets.deciduousModels.includes(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 assert.equal(nativeTrees+aa.twistedTrees.length,SWAMP_CONFIG.scatterLayers.canopy.count);
 assert.ok(!aa.catalogue.some(batch=>batch.id==="stylized-nature/mushroom-common"||batch.id==="stylized-nature/bush-common"));
});
test("changing asset seed does not move the sampled world",()=>{
 const world=generateSwampWorld(),before=world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer})),a=buildSwampAssetPlacements(world);
 SWAMP_CONFIG.assets.seed+=1;try{const b=buildSwampAssetPlacements(world);assert.deepEqual(world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer})),before);assert.notDeepEqual(b.catalogue,a.catalogue);}finally{SWAMP_CONFIG.assets.seed-=1;}
});
