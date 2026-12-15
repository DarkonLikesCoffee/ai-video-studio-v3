import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {DESERT_CONFIG} from "./desert-config.ts";
import {generateForestWorld} from "../forest-environment-v1/forest-world.ts";
import {buildForestAssetPlacements} from "../forest-environment-v1/forest-asset-placement.ts";
import {validateForestConfig} from "../forest-environment-v1/forest-config-validation.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const catalogueIds=new Set(Object.keys(catalogue));
const manifestIds=new Set(manifest.assets);

test("desert config is valid and references only declared catalogue assets",()=>{
  assert.deepEqual(validateForestConfig(DESERT_CONFIG,{catalogueIds,compositionAssetIds:manifestIds}),[]);
  assert.deepEqual([...manifestIds].sort(),[
    "stylized-nature/pebble-round-1",
    "stylized-nature/rock-medium-1",
  ]);
});

test("dune world generation is deterministic, bounded, and canopy-free",()=>{
  const first=generateForestWorld(DESERT_CONFIG);
  const second=generateForestWorld(DESERT_CONFIG);
  assert.deepEqual(second.placements,first.placements);
  assert.equal(first.placements.filter(point=>point.layer==="canopy").length,0);
  const rocks=first.placements.filter(point=>point.layer==="understory");
  assert.equal(rocks.length,DESERT_CONFIG.placement.understory.count);
  for(const point of rocks){
    assert.ok(point.x>=DESERT_CONFIG.world.bounds.minX&&point.x<=DESERT_CONFIG.world.bounds.maxX);
    assert.ok(point.z>=DESERT_CONFIG.world.bounds.minZ&&point.z<=DESERT_CONFIG.world.bounds.maxZ);
    assert.ok(Number.isFinite(point.y));
    assert.ok(Math.abs(point.y-first.heightAt(point.x,point.z)-DESERT_CONFIG.placement.understory.heightOffset)<1e-9);
    const pathCenter=first.pathCenterAt(point.z)+first.pathEdgeOffsetAt(point.z);
    const clearance=Math.abs(point.x-pathCenter)-first.pathHalfWidthAt(point.z);
    assert.ok(clearance+1e-9>=DESERT_CONFIG.world.path.understoryClearance);
  }
  const heights=[];
  for(let x=-60;x<=60;x+=10)for(let z=-60;z<=60;z+=10)heights.push(first.heightAt(x,z));
  assert.ok(Math.max(...heights)-Math.min(...heights)>4,"terrain should contain meaningful dune variation");
});

test("rock asset mapping is repeatable and stays inside the desert asset manifest",()=>{
  const world=generateForestWorld(DESERT_CONFIG);
  const first=buildForestAssetPlacements(world,DESERT_CONFIG);
  const second=buildForestAssetPlacements(world,DESERT_CONFIG);
  assert.deepEqual(second,first);
  let instanceCount=0;
  for(const batch of first){
    assert.ok(catalogueIds.has(batch.id));
    assert.ok(manifestIds.has(batch.id));
    assert.ok(["stylized-nature/pebble-round-1","stylized-nature/rock-medium-1"].includes(batch.id));
    for(const instance of batch.instances){
      instanceCount++;
      assert.ok(instance.position.every(Number.isFinite));
      assert.ok(Number.isFinite(instance.rotation));
      assert.ok(Number.isFinite(instance.scale)&&instance.scale>0);
      assert.equal(instance.foliageColor,undefined);
    }
  }
  assert.equal(instanceCount,world.placements.length);
});

test("changing desert rock seed does not alter generated dune coordinates",()=>{
  const world=generateForestWorld(DESERT_CONFIG);
  const before=world.placements.map(({x,y,z,layer})=>({x,y,z,layer}));
  const config=structuredClone(DESERT_CONFIG);
  config.placement.assets.seed+=1;
  const after=world.placements.map(({x,y,z,layer})=>({x,y,z,layer}));
  assert.deepEqual(after,before);
  assert.notDeepEqual(buildForestAssetPlacements(world,config),buildForestAssetPlacements(world,DESERT_CONFIG));
});
