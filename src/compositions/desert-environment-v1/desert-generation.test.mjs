import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {DESERT_CONFIG} from "./desert-config.ts";
import {generateDesertWorld} from "./desert-world.ts";
import {buildDesertAssetPlacements} from "./desert-asset-placement.ts";
import {SpatialHash2D} from "../../shared/world/spatial-hash-2d.ts";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const catalogueIds=new Set(Object.keys(catalogue));
const manifestIds=new Set(manifest.assets);

test("desert uses only its own config and declared rock catalogue assets",()=>{
  assert.ok(DESERT_CONFIG.world&&DESERT_CONFIG.placement.rocks&&DESERT_CONFIG.assets.choices);
  assert.equal("trees" in DESERT_CONFIG.placement,false);
  assert.equal("understory" in DESERT_CONFIG.placement,false);
  for(const choice of DESERT_CONFIG.assets.choices){
    assert.ok(catalogueIds.has(choice.id));
    assert.ok(manifestIds.has(choice.id));
  }
  assert.deepEqual([...manifestIds].sort(),[
    "stylized-nature/pebble-round-1",
    "stylized-nature/rock-medium-1",
  ]);
});

test("dune fields are repeatable, finite, and contain actual ridge variation",()=>{
  const first=createEnvironmentWorldFields(DESERT_CONFIG.world);
  const second=createEnvironmentWorldFields(DESERT_CONFIG.world);
  for(let x=-60;x<=60;x+=10)for(let z=-60;z<=60;z+=10){
    assert.equal(first.heightAt(x,z),second.heightAt(x,z));
    assert.equal(first.densityAt(x,z),second.densityAt(x,z));
    assert.ok(Number.isFinite(first.heightAt(x,z)));
    assert.ok(first.densityAt(x,z)>=DESERT_CONFIG.world.density.min
      &&first.densityAt(x,z)<=DESERT_CONFIG.world.density.max);
  }
  const heights=[];
  for(let x=-60;x<=60;x+=10)for(let z=-60;z<=60;z+=10)heights.push(first.heightAt(x,z));
  assert.ok(Math.max(...heights)-Math.min(...heights)>4);
});

test("desert placement is deterministic, bounded, spaced, and avoids the dry wash",()=>{
  const first=generateDesertWorld(DESERT_CONFIG);
  const second=generateDesertWorld(DESERT_CONFIG);
  assert.deepEqual(first.placements,second.placements);
  assert.equal(first.placements.length,DESERT_CONFIG.placement.rocks.count);
  const settings=DESERT_CONFIG.placement.rocks;
  const hash=new SpatialHash2D(settings.minimumSpacing);
  for(const point of first.placements){
    assert.equal(point.layer,"surface");
    assert.ok(point.x>=DESERT_CONFIG.world.bounds.minX&&point.x<=DESERT_CONFIG.world.bounds.maxX);
    assert.ok(point.z>=DESERT_CONFIG.world.bounds.minZ&&point.z<=DESERT_CONFIG.world.bounds.maxZ);
    assert.ok(Math.abs(point.y-first.heightAt(point.x,point.z)-settings.heightOffset)<1e-9);
    assert.ok(!first.isInsideCorridor(point.x,point.z,settings.corridorClearance));
    assert.equal(hash.hasWithinDistance(point.x,point.z,settings.minimumSpacing),false);
    hash.insert(point);
  }
});

test("desert asset mapping is repeatable and stays inside its manifest",()=>{
  const world=generateDesertWorld(DESERT_CONFIG);
  const first=buildDesertAssetPlacements(world,DESERT_CONFIG);
  const second=buildDesertAssetPlacements(world,DESERT_CONFIG);
  assert.deepEqual(second,first);
  let count=0;
  for(const batch of first){
    assert.ok(catalogueIds.has(batch.id));
    assert.ok(manifestIds.has(batch.id));
    assert.ok(DESERT_CONFIG.assets.choices.some(choice=>choice.id===batch.id));
    for(const instance of batch.instances){
      count++;
      assert.ok(instance.position.every(Number.isFinite));
      assert.ok(Number.isFinite(instance.rotation));
      assert.ok(Number.isFinite(instance.scale)&&instance.scale>0);
      assert.equal(instance.foliageColor,undefined);
    }
  }
  assert.equal(count,world.placements.length);
});

test("changing desert asset seed does not move rock placements",()=>{
  const world=generateDesertWorld(DESERT_CONFIG);
  const config=structuredClone(DESERT_CONFIG);
  config.assets.seed+=1;
  assert.deepEqual(generateDesertWorld(config).placements,world.placements);
  assert.notDeepEqual(buildDesertAssetPlacements(world,config),buildDesertAssetPlacements(world,DESERT_CONFIG));
});
