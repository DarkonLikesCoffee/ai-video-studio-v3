import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {FOREST_CONFIG_PRESETS} from "./forest-presets.ts";
import {generateForestWorld} from "./forest-world.ts";
import {buildForestAssetPlacements} from "./forest-asset-placement.ts";
import {validateForestConfig} from "./forest-config-validation.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const catalogueIds=new Set(Object.keys(catalogue));
const manifestIds=new Set(manifest.assets);

const layer=(world,name)=>world.placements.filter(point=>point.layer===name);
const pairKey=(x,z)=>Math.floor(x)+":"+Math.floor(z);

/** Checks a minimum-distance rule using a spatial hash rather than O(n²) comparisons. */
const assertMinimumSpacing=(points,minimumDistance,label)=>{
  const cells=new Map();
  const minimumSquared=minimumDistance*minimumDistance;
  for(const point of points){
    const gx=Math.floor(point.x/minimumDistance);
    const gz=Math.floor(point.z/minimumDistance);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      for(const other of cells.get((gx+dx)+":"+ (gz+dz))??[]){
        const distanceSquared=(point.x-other.x)**2+(point.z-other.z)**2;
        assert.ok(
          distanceSquared+1e-10>=minimumSquared,
          label+" overlap: "+Math.sqrt(distanceSquared).toFixed(4)+"m < "+minimumDistance.toFixed(4)+"m"
        );
      }
    }
    const key=pairKey(point.x/minimumDistance,point.z/minimumDistance);
    const bucket=cells.get(key)??[];
    bucket.push(point);
    cells.set(key,bucket);
  }
};

const assertTreeSpacing=(trees,config)=>{
  const settings=config.placement.trees;
  const maxRadius=settings.spacingRadiusBase+(1-config.world.density.min)*settings.spacingDensityFactor;
  const cellSize=Math.max(maxRadius,Number.EPSILON);
  const cells=new Map();
  for(const tree of trees){
    const gx=Math.floor(tree.x/cellSize),gz=Math.floor(tree.z/cellSize);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      for(const other of cells.get((gx+dx)+":"+ (gz+dz))??[]){
        const required=(tree.radius+other.radius)*.5;
        const distanceSquared=(tree.x-other.x)**2+(tree.z-other.z)**2;
        assert.ok(
          distanceSquared+1e-10>=required*required,
          "tree spacing overlap: "+Math.sqrt(distanceSquared).toFixed(4)+"m < "+required.toFixed(4)+"m"
        );
      }
    }
    const key=gx+":"+gz,bucket=cells.get(key)??[];
    bucket.push(tree);cells.set(key,bucket);
  }
};

const assertWorldInvariants=(world,config,label)=>{
  const {bounds,path,density}=config.world;
  const trees=layer(world,"canopy");
  const ground=layer(world,"understory");
  assert.equal(trees.length,config.placement.trees.count,label+" tree target");
  assert.equal(ground.length,config.placement.understory.count,label+" understory target");
  assert.equal(world.placements.length,trees.length+ground.length,label+" total placements");

  for(const point of world.placements){
    assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z),label+" finite position");
    assert.ok(point.x>=bounds.minX&&point.x<=bounds.maxX,label+" x inside world bounds");
    assert.ok(point.z>=bounds.minZ&&point.z<=bounds.maxZ,label+" z inside world bounds");
    assert.ok(Number.isFinite(world.densityAt(point.x,point.z)),label+" finite local density");
    assert.ok(world.densityAt(point.x,point.z)>=density.min&&world.densityAt(point.x,point.z)<=density.max,label+" local density clamped");
    const expectedY=world.heightAt(point.x,point.z)+(point.layer==="understory"?config.placement.understory.heightOffset:0);
    assert.ok(Math.abs(point.y-expectedY)<1e-9,label+" placement follows terrain height");
    const margin=point.layer==="canopy"?path.treeClearance:path.understoryClearance;
    const renderedPathCenter=world.pathCenterAt(point.z)+world.pathEdgeOffsetAt(point.z);
    const distanceToPathCenter=Math.abs(point.x-renderedPathCenter);
    assert.ok(
      distanceToPathCenter+1e-9>=world.pathHalfWidthAt(point.z)+margin,
      label+" "+point.layer+" placement intrudes into path clearance"
    );
  }

  for(const tree of trees){
    assert.ok(Number.isFinite(tree.radius)&&tree.radius>0,label+" positive tree spacing radius");
  }
  assertTreeSpacing(trees,config);
  assertMinimumSpacing(ground,config.placement.understory.minimumSpacing,label+" understory");

  // Height and density functions remain finite and bounded over a representative world grid.
  for(let ix=0;ix<=12;ix++)for(let iz=0;iz<=12;iz++){
    const x=bounds.minX+(bounds.maxX-bounds.minX)*ix/12;
    const z=bounds.minZ+(bounds.maxZ-bounds.minZ)*iz/12;
    assert.ok(Number.isFinite(world.heightAt(x,z)),label+" finite terrain height");
    const localDensity=world.densityAt(x,z);
    assert.ok(localDensity>=density.min&&localDensity<=density.max,label+" density stays within clamp");
    assert.ok(world.pathHalfWidthAt(z)>0,label+" positive path width");
    assert.ok(Number.isFinite(world.pathEdgeOffsetAt(z)),label+" finite rendered path offset");
  }
};

const assertAssetBatchInvariants=(batches,world,config,label)=>{
  const treeIds=new Set([...config.placement.assets.deciduousModels,...config.placement.assets.coniferModels]);
  const groundIds=new Set(config.placement.assets.groundAssets.map(asset=>asset.id));
  const allAllowedIds=new Set([...treeIds,...groundIds]);
  let treeInstances=0,groundInstances=0;
  for(const batch of batches){
    assert.ok(catalogueIds.has(batch.id),label+" asset exists in catalogue: "+batch.id);
    assert.ok(manifestIds.has(batch.id),label+" asset is in composition manifest: "+batch.id);
    assert.ok(allAllowedIds.has(batch.id),label+" asset is allowed by config: "+batch.id);
    for(const instance of batch.instances){
      assert.ok(instance.position.every(Number.isFinite),label+" finite model position");
      assert.ok(Number.isFinite(instance.rotation)&&instance.rotation>=0&&instance.rotation<Math.PI*2,label+" rotation range");
      assert.ok(Number.isFinite(instance.scale)&&instance.scale>0,label+" positive model scale");
    }
    if(treeIds.has(batch.id)){
      treeInstances+=batch.instances.length;
      const isDeciduous=config.placement.assets.deciduousModels.includes(batch.id);
      for(const instance of batch.instances){
        if(isDeciduous)assert.ok(config.placement.assets.foliageColors.includes(instance.foliageColor),label+" deciduous foliage tint");
        else assert.equal(instance.foliageColor,undefined,label+" conifers should not receive deciduous leaf tint");
      }
    }else{
      groundInstances+=batch.instances.length;
    }
  }
  assert.equal(treeInstances,layer(world,"canopy").length,label+" one model per canopy placement");
  assert.equal(groundInstances,layer(world,"understory").length,label+" one model per understory placement");
};

for(const preset of FOREST_CONFIG_PRESETS){
  test(preset.name+" world generation invariants",()=>{
    const errors=validateForestConfig(preset.config,{catalogueIds,compositionAssetIds:manifestIds});
    assert.deepEqual(errors,[],preset.id+" config must validate");

    const first=generateForestWorld(preset.config);
    const second=generateForestWorld(preset.config);
    assert.deepEqual(second.placements,first.placements,preset.id+" generation must be reproducible");
    assertWorldInvariants(first,preset.config,preset.id);

    const batches=buildForestAssetPlacements(first,preset.config);
    const repeatedBatches=buildForestAssetPlacements(first,preset.config);
    assert.deepEqual(repeatedBatches,batches,preset.id+" asset assignment must be reproducible");
    assertAssetBatchInvariants(batches,first,preset.config,preset.id);
  });
}

test("placement seeds are independent between canopy and understory generation",()=>{
  const preset=FOREST_CONFIG_PRESETS[0];
  const baseConfig=structuredClone(preset.config);
  const changedUnderstory=structuredClone(preset.config);
  changedUnderstory.placement.understory.seed+=1;

  const baseWorld=generateForestWorld(baseConfig);
  const changedUnderstoryWorld=generateForestWorld(changedUnderstory);
  assert.deepEqual(layer(changedUnderstoryWorld,"canopy"),layer(baseWorld,"canopy"));
  assert.notDeepEqual(layer(changedUnderstoryWorld,"understory"),layer(baseWorld,"understory"));

  const changedTrees=structuredClone(preset.config);
  changedTrees.placement.trees.seed+=1;
  const changedTreeWorld=generateForestWorld(changedTrees);
  assert.notDeepEqual(layer(changedTreeWorld,"canopy"),layer(baseWorld,"canopy"));
});

test("changing the asset seed does not alter model-independent world coordinates",()=>{
  const config=structuredClone(FOREST_CONFIG_PRESETS[0].config);
  const world=generateForestWorld(config);
  const before=world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer}));
  const batchesA=buildForestAssetPlacements(world,config);

  config.placement.assets.seed+=1;
  const after=world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer}));
  const batchesB=buildForestAssetPlacements(world,config);

  assert.deepEqual(after,before,"asset selection must not mutate world placements");
  assert.notDeepEqual(batchesB,batchesA,"a changed asset seed should change model selection or transforms");
});
