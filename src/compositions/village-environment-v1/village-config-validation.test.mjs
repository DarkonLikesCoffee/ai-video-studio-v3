import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {VILLAGE_CONFIG} from "./village-config.ts";
import {assertVillageConfigValid,validateVillageConfig} from "./village-config-validation.ts";
import {generateVillageWorld} from "./village-world.ts";
import {buildVillageAssetPlacements} from "./village-asset-placement.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const options={catalogueIds:new Set(Object.keys(catalogue)),compositionAssetIds:new Set(manifest.assets)};
const copy=()=>structuredClone(VILLAGE_CONFIG);
const lotLayer=world=>world.lots;

test("default village configuration validates against catalogue and composition manifest",()=>{
  assert.deepEqual(validateVillageConfig(VILLAGE_CONFIG,options),[]);
  assert.doesNotThrow(()=>assertVillageConfigValid(VILLAGE_CONFIG,options));
});

test("validation rejects unsafe lot spacing and invalid corridor widths",()=>{
  const config=copy();
  config.placement.lots.neighbourCells=0;
  config.world.corridor.widthWaves=[{amplitude:8,frequency:1,phase:0}];
  const errors=validateVillageConfig(config,options);
  assert.ok(errors.some(error=>error.includes("neighbourCells is too small")));
  assert.ok(errors.some(error=>error.includes("corridor width becomes zero or negative")));
});

test("validation rejects invalid bounds, density clamps, and presentation ranges",()=>{
  const config=copy();
  config.world.bounds.minX=80;
  config.world.density.min=.9;
  config.world.density.max=.1;
  config.presentation.camera.near=100;
  config.presentation.camera.far=10;
  const errors=validateVillageConfig(config,options);
  assert.ok(errors.some(error=>error.includes("bounds.minX must be less than maxX")));
  assert.ok(errors.some(error=>error.includes("density.min must not exceed max")));
  assert.ok(errors.some(error=>error.includes("camera.far must be greater than near")));
});

test("lot generation is deterministic and keeps every lot inside bounds and outside street clearance",()=>{
  const first=generateVillageWorld(VILLAGE_CONFIG);
  const second=generateVillageWorld(VILLAGE_CONFIG);
  assert.deepEqual(second.lots,first.lots);
  assert.equal(first.lots.length,VILLAGE_CONFIG.placement.lots.count);
  for(const lot of first.lots){
    assert.ok(lot.x>=VILLAGE_CONFIG.world.bounds.minX&&lot.x<=VILLAGE_CONFIG.world.bounds.maxX);
    assert.ok(lot.z>=VILLAGE_CONFIG.world.bounds.minZ&&lot.z<=VILLAGE_CONFIG.world.bounds.maxZ);
    assert.ok(Number.isFinite(lot.y));
    const streetSlope=(first.corridorCenterAt(lot.z+0.5)+first.corridorEdgeOffsetAt(lot.z+0.5))
      -(first.corridorCenterAt(lot.z-0.5)+first.corridorEdgeOffsetAt(lot.z-0.5));
    const normalLength=Math.hypot(1,streetSlope);
    const expectedFacing=[-lot.side/normalLength,lot.side*streetSlope/normalLength];
    const actualFacing=[Math.sin(lot.rotation),Math.cos(lot.rotation)];
    assert.ok(actualFacing[0]*expectedFacing[0]+actualFacing[1]*expectedFacing[1]>0.999999,
      "house facade must face the street along its local normal");
  }
});

test("house lots obey the configured minimum spacing",()=>{
  const lots=lotLayer(generateVillageWorld(VILLAGE_CONFIG));
  const minimum=VILLAGE_CONFIG.placement.lots.minimumSpacing;
  for(let i=0;i<lots.length;i++)for(let j=i+1;j<lots.length;j++){
    const a=lots[i],b=lots[j];
    assert.ok((a.x-b.x)**2+(a.z-b.z)**2>=minimum*minimum-1e-8);
  }
});

test("changing the lot seed changes placement without changing the shared field functions",()=>{
  const base=generateVillageWorld(VILLAGE_CONFIG);
  const changed=copy();
  changed.placement.lots.seed+=1;
  const other=generateVillageWorld(changed);
  assert.notDeepEqual(other.lots,base.lots);
  for(const [x,z] of [[0,0],[12,-17],[-25,31]]){
    assert.equal(other.heightAt(x,z),base.heightAt(x,z));
    assert.equal(other.densityAt(x,z),base.densityAt(x,z));
  }
});

test("modular building batches use only manifest assets and deterministic valid transforms",()=>{
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const first=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  const second=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  assert.deepEqual(second,first);
  const allowed=new Set(manifest.assets);
  let total=0;
  for(const batch of first){
    assert.ok(catalogue[batch.id]);
    assert.ok(allowed.has(batch.id));
    for(const instance of batch.instances){
      assert.ok(instance.position.every(Number.isFinite));
      assert.ok(Number.isFinite(instance.rotation));
      assert.ok(Number.isFinite(instance.scale)&&instance.scale>0);
      total++;
    }
  }
  assert.equal(first.find(batch=>batch.id==="medieval-village/prop-wagon")?.instances.length,1);
  assert.ok(total>=world.lots.length*9);
});
