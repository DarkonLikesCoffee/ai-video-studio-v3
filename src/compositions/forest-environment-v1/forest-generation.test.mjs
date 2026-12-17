import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {SpatialHash2D} from "../../shared/world/spatial-hash-2d.ts";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {FOREST_CONFIG_PRESETS} from "./forest-presets.ts";
import {generateForestWorld} from "./forest-world.ts";
import {buildForestAssetPlacements} from "./forest-asset-placement.ts";
import {validateForestConfig} from "./forest-config-validation.ts";
import {createWaterWorldFields} from "../../shared/world/water-world.ts";
import {FOREST_WATER_DRY_MARGIN,FOREST_WATER_SHORELINE_TRANSITION_WIDTH} from "./forest-config.ts";
import {FOREST_LAKE_CONFIG} from "../forest-lake-v1/forest-lake-config.ts";

const catalogue=JSON.parse(await readFile(new URL("../../shared/assets/catalogue.json",import.meta.url),"utf8"));
const manifest=JSON.parse(await readFile(new URL("./assets.json",import.meta.url),"utf8"));
const catalogueIds=new Set(Object.keys(catalogue));
const manifestIds=new Set(manifest.assets);

const layer=(world,name)=>world.placements.filter(point=>point.layer===name);
const pairKey=(x,z)=>Math.floor(x)+":"+Math.floor(z);

// Frozen copy of the pre-scatter forest sampling loops. Do not refactor this helper:
// it is the reference oracle for placement compatibility across all forest presets.
const legacyForestPlacements=(config)=>{
  const fields=createEnvironmentWorldFields(config.world);
  const {bounds,corridor}=config.world;
  const placements=[],canopy=[];
  const treeSettings=config.scatterLayers.canopy;
  const treeRandom=createSeededRandom(treeSettings.seed);
  const treeCells=new SpatialHash2D(treeSettings.cellSize);
  for(let attempt=0;attempt<treeSettings.attempts&&canopy.length<treeSettings.count;attempt++){
    const x=bounds.minX+treeRandom()*(bounds.maxX-bounds.minX);
    const z=bounds.minZ+treeRandom()*(bounds.maxZ-bounds.minZ);
    if(fields.isInsideCorridor(x,z,treeSettings.corridorClearance))continue;
    const localDensity=fields.densityAt(x,z);
    if(treeRandom()>localDensity*treeSettings.densityAcceptance.multiplier)continue;
    const radius=treeSettings.minimumSpacing.base+(1-localDensity)*treeSettings.minimumSpacing.densityFactor;
    let valid=true;
    for(const other of treeCells.nearby(x,z,treeSettings.neighbourCells)){
      const required=(radius+other.radius)*0.5;
      if((x-other.x)**2+(z-other.z)**2<required*required){valid=false;break;}
    }
    if(!valid)continue;
    const point={x,y:fields.heightAt(x,z),z,radius,layer:"canopy"};
    canopy.push(point);placements.push(point);treeCells.insert(point);
  }
  const underSettings=config.scatterLayers.understory;
  const underRandom=createSeededRandom(underSettings.seed);
  const underCells=new SpatialHash2D(underSettings.cellSize);
  let understoryCount=0;
  for(let attempt=0;attempt<underSettings.attempts&&understoryCount<underSettings.count;attempt++){
    const clustered=underRandom()<underSettings.clusterAround.probability;
    let x,z;
    if(clustered){
      const host=canopy[Math.floor(underRandom()*canopy.length)];
      if(!host)break;
      const angle=underRandom()*Math.PI*2;
      const distance=host.radius*underSettings.clusterAround.distance.radiusFactor
        +underRandom()*underSettings.clusterAround.distance.jitter;
      x=host.x+Math.cos(angle)*distance;z=host.z+Math.sin(angle)*distance;
    }else{
      x=bounds.minX+underRandom()*(bounds.maxX-bounds.minX);
      z=bounds.minZ+underRandom()*(bounds.maxZ-bounds.minZ);
      const acceptance=underSettings.densityAcceptance;
      if(fields.densityAt(x,z)>acceptance.openMaxDensity||underRandom()>acceptance.openProbability)continue;
    }
    if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ
      ||fields.isInsideCorridor(x,z,underSettings.corridorClearance))continue;
    const acceptance=underSettings.densityAcceptance;
    if(fields.densityAt(x,z)<acceptance.minimumDensity
      ||(clustered&&underRandom()>acceptance.clusteredAcceptance))continue;
    let valid=true;
    for(const other of underCells.nearby(x,z,underSettings.neighbourCells)){
      if((x-other.x)**2+(z-other.z)**2<underSettings.minimumSpacing**2){valid=false;break;}
    }
    if(!valid)continue;
    const point={x,y:fields.heightAt(x,z)+underSettings.heightOffset,z,
      radius:underSettings.placementRadius,layer:"understory"};
    placements.push(point);understoryCount++;underCells.insert(point);
  }
  return placements;
};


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
  const settings=config.scatterLayers.canopy;
  const maxRadius=settings.minimumSpacing.base+(1-config.world.density.min)*settings.minimumSpacing.densityFactor;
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
  assert.equal(trees.length,config.scatterLayers.canopy.count,label+" tree target");
  assert.equal(ground.length,config.scatterLayers.understory.count,label+" understory target");
  assert.equal(world.placements.length,trees.length+ground.length,label+" total placements");

  for(const point of world.placements){
    assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z),label+" finite position");
    assert.ok(point.x>=bounds.minX&&point.x<=bounds.maxX,label+" x inside world bounds");
    assert.ok(point.z>=bounds.minZ&&point.z<=bounds.maxZ,label+" z inside world bounds");
    assert.ok(Number.isFinite(world.densityAt(point.x,point.z)),label+" finite local density");
    assert.ok(world.densityAt(point.x,point.z)>=density.min&&world.densityAt(point.x,point.z)<=density.max,label+" local density clamped");
    const expectedY=world.heightAt(point.x,point.z)+(point.layer==="understory"?config.scatterLayers.understory.heightOffset:0);
    assert.ok(Math.abs(point.y-expectedY)<1e-9,label+" placement follows terrain height");
    const margin=config.scatterLayers[point.layer].corridorClearance;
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
  assertMinimumSpacing(ground,config.scatterLayers.understory.minimumSpacing,label+" understory");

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
  const treeIds=new Set([...config.assets.deciduousModels,...config.assets.coniferModels]);
  const groundIds=new Set(config.assets.groundAssets.map(asset=>asset.id));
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
      const isDeciduous=config.assets.deciduousModels.includes(batch.id);
      for(const instance of batch.instances){
        if(isDeciduous)assert.ok(config.assets.foliageColors.includes(instance.foliageColor),label+" deciduous foliage tint");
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
    assert.deepEqual(first.placements,legacyForestPlacements(preset.config),
      preset.id+" placements must be byte-for-byte compatible with the original generator");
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
  changedUnderstory.scatterLayers.understory.seed+=1;

  const baseWorld=generateForestWorld(baseConfig);
  const changedUnderstoryWorld=generateForestWorld(changedUnderstory);
  assert.deepEqual(layer(changedUnderstoryWorld,"canopy"),layer(baseWorld,"canopy"));
  assert.notDeepEqual(layer(changedUnderstoryWorld,"understory"),layer(baseWorld,"understory"));

  const changedTrees=structuredClone(preset.config);
  changedTrees.scatterLayers.canopy.seed+=1;
  const changedTreeWorld=generateForestWorld(changedTrees);
  assert.notDeepEqual(layer(changedTreeWorld,"canopy"),layer(baseWorld,"canopy"));
});

test("changing the asset seed does not alter model-independent world coordinates",()=>{
  const config=structuredClone(FOREST_CONFIG_PRESETS[0].config);
  const world=generateForestWorld(config);
  const before=world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer}));
  const batchesA=buildForestAssetPlacements(world,config);

  config.assets.seed+=1;
  const after=world.placements.map(({x,y,z,radius,layer})=>({x,y,z,radius,layer}));
  const batchesB=buildForestAssetPlacements(world,config);

  assert.deepEqual(after,before,"asset selection must not mutate world placements");
  assert.notDeepEqual(batchesB,batchesA,"a changed asset seed should change model selection or transforms");
});


test("omitting water preserves every forest terrain sample and placement exactly",()=>{
  const config=structuredClone(FOREST_CONFIG_PRESETS[0].config);
  const baseFields=createEnvironmentWorldFields(config.world);
  const world=generateForestWorld(config);
  for(let ix=0;ix<=40;ix++)for(let iz=0;iz<=40;iz++){
    const x=config.world.bounds.minX+(config.world.bounds.maxX-config.world.bounds.minX)*ix/40;
    const z=config.world.bounds.minZ+(config.world.bounds.maxZ-config.world.bounds.minZ)*iz/40;
    assert.equal(world.heightAt(x,z),baseFields.heightAt(x,z),"no-water terrain height must be bit-identical");
  }
  assert.deepEqual(world.placements,legacyForestPlacements(config),"no-water placements must be bit-identical");
});

test("one lake creates a basin and keeps every canopy and understory placement off water and bank",()=>{
  const config=structuredClone(FOREST_LAKE_CONFIG);
  const baseFields=createEnvironmentWorldFields(config.world);
  const water=createWaterWorldFields(config.water);
  const body=config.water.bodies[0];
  const world=generateForestWorld(config);
  const center=body.boundary.points.reduce((sum,p)=>({x:sum.x+p.x/body.boundary.points.length,z:sum.z+p.z/body.boundary.points.length}),{x:0,z:0});
  assert.ok(world.heightAt(center.x,center.z)<baseFields.heightAt(center.x,center.z)-1,"lake centre must be cut into a basin");
  assert.ok(world.heightAt(center.x,center.z)<body.surfaceElevation,"water surface must sit above the basin bed");
  const shore=body.boundary.points[0];
  assert.ok(Math.abs(world.heightAt(shore.x,shore.z)-body.surfaceElevation)<1e-8,"terrain meets water level at shoreline");
  for(const point of world.placements){
    assert.ok(water.signedShoreDistanceAt(point.x,point.z)<=-FOREST_WATER_DRY_MARGIN+1e-8,
      point.layer+" must remain beyond the dry bank margin");
    assert.equal(point.y,world.heightAt(point.x,point.z)+(point.layer==="understory"?config.scatterLayers.understory.heightOffset:0),
      "all placements use the shared water-adjusted height");
  }
  // The full rendered path corridor, including its half-width and lake transition,
  // must remain separated at a finer interval than config validation's sampling.
  for(let i=0;i<=1560;i++){
    const z=config.world.corridor.startZ+(config.world.corridor.endZ-config.world.corridor.startZ)*i/1560;
    const centerX=world.pathCenterAt(z)+world.pathEdgeOffsetAt(z);
    const required=world.pathHalfWidthAt(z)+FOREST_WATER_SHORELINE_TRANSITION_WIDTH;
    assert.ok(water.signedShoreDistanceAt(centerX,z)<-required,
      "path corridor must remain outside the lake shoreline transition at z="+z.toFixed(2));
  }
  // The final catalogue instances preserve the shared terrain Y used by their
  // source placement; canopy retains its pre-existing grounding offset.
  const instanceByXZ=new Map();
  for(const batch of buildForestAssetPlacements(world,config))for(const instance of batch.instances)
    instanceByXZ.set(instance.position[0]+","+instance.position[2],instance.position[1]);
  for(const point of world.placements){
    const y=instanceByXZ.get(point.x+","+point.z);
    assert.ok(Number.isFinite(y),"every water-adjusted placement must create an asset instance");
    assert.equal(y,point.y-(point.layer==="canopy"?.045:0),
      "asset instance must use the same water-adjusted terrain height");
  }
  assert.ok(FOREST_WATER_DRY_MARGIN>FOREST_WATER_SHORELINE_TRANSITION_WIDTH);
});

test("water validation rejects a lake whose shoreline transition reaches the forest path",()=>{
  const config=structuredClone(FOREST_LAKE_CONFIG);
  config.water.bodies[0].boundary.points=[{x:8,z:-4},{x:12,z:-4},{x:12,z:4},{x:8,z:4}];
  const errors=validateForestConfig(config,{catalogueIds,compositionAssetIds:manifestIds});
  assert.ok(errors.some(error=>error.includes("water shoreline transition overlaps the forest path corridor")),
    "the bank/transition must be checked, not only polygon membership");
});

test("invalid water polygons fail forest environment validation",()=>{
  const config=structuredClone(FOREST_LAKE_CONFIG);
  config.water.bodies[0].boundary.points[1]={...config.water.bodies[0].boundary.points[0]};
  const errors=validateForestConfig(config,{catalogueIds,compositionAssetIds:manifestIds});
  assert.ok(errors.some(error=>error.includes("water.bodies[0].boundary must not repeat vertices")));
});
