import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {VILLAGE_CONFIG} from "./village-config.ts";
import {assertVillageConfigValid,validateVillageConfig} from "./village-config-validation.ts";
import {generateVillageWorld} from "./village-world.ts";
import {buildVillageAssetPlacements} from "./village-asset-placement.ts";
import {VILLAGE_BUILDING_GEOMETRY as building,VILLAGE_BUILDING_HALF_EXTENT} from "./village-building-geometry.ts";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";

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
  assert.equal(first.find(batch=>batch.id==="medieval-village/stairs-exterior-straight")?.instances.length,Math.ceil(world.lots.length/2));
  assert.equal(first.find(batch=>batch.id==="medieval-village/prop-wooden-fence-single")?.instances.length,Math.ceil(world.lots.length/3)*2);
});



test("brick wall variant is catalogue-compatible and used deterministically on selected cottages",()=>{
  const plaster=catalogue["medieval-village/wall-plaster-straight"];
  const brick=catalogue["medieval-village/wall-uneven-brick-straight"];
  const topOf=asset=>asset.boundsMeters.max[1]+asset.pivotOffsetMeters[1];
  const bottomOf=asset=>asset.boundsMeters.min[1]+asset.pivotOffsetMeters[1];
  assert.equal(brick.sizeMeters[0],plaster.sizeMeters[0]);
  assert.equal(brick.sizeMeters[2],plaster.sizeMeters[2]);
  assert.ok(Math.abs(brick.sizeMeters[1]-plaster.sizeMeters[1])<=0.003,"the wall metadata height difference must remain within the measured 2.1 mm");
  assert.deepEqual(brick.boundsMeters.min.filter((_,index)=>index!==1),plaster.boundsMeters.min.filter((_,index)=>index!==1));
  assert.deepEqual(brick.boundsMeters.max.filter((_,index)=>index!==1),plaster.boundsMeters.max.filter((_,index)=>index!==1));
  assert.equal(bottomOf(brick),bottomOf(plaster),"both wall modules must share the same transformed ground edge");
  assert.equal(building.brickWallYOffset,topOf(plaster)-topOf(brick),"brick modules must be raised to align their transformed top edges");
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const batches=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  const brickBatch=batches.find(batch=>batch.id==="medieval-village/wall-uneven-brick-straight");
  const plasterBatch=batches.find(batch=>batch.id==="medieval-village/wall-plaster-straight");
  const selectedLots=world.lots.filter((_,index)=>index%4===1);
  assert.equal(brickBatch?.instances.length,selectedLots.length*6);
  assert.equal(plasterBatch?.instances.length,(world.lots.length-selectedLots.length)*6);
  for(let lotIndex=0;lotIndex<selectedLots.length;lotIndex++){
    const lot=selectedLots[lotIndex];
    for(const instance of brickBatch.instances.slice(lotIndex*6,(lotIndex+1)*6))
      assert.ok(Math.abs(instance.position[1]-(lot.y+building.brickWallYOffset))<1e-8,"brick wall modules must be raised to the plaster wall top");
  }
  const first=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  assert.deepEqual(buildVillageAssetPlacements(world,VILLAGE_CONFIG),first);
});

test("yard fence panels form a gate opening aligned with the cottage doorway",()=>{
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const fences=buildVillageAssetPlacements(world,VILLAGE_CONFIG)
    .find(batch=>batch.id==="medieval-village/prop-wooden-fence-single");
  const fencedLots=world.lots.filter((_,index)=>index%3===0);
  assert.equal(building.fenceWidth,catalogue["medieval-village/prop-wooden-fence-single"].sizeMeters[0]);
  assert.equal(fences.instances.length,fencedLots.length*2);
  for(let lotIndex=0;lotIndex<fencedLots.length;lotIndex++){
    const lot=fencedLots[lotIndex],cos=Math.cos(lot.rotation),sin=Math.sin(lot.rotation);
    const panels=fences.instances.slice(lotIndex*2,lotIndex*2+2);
    const gateCenter=-building.wallModuleWidth/2;
    const panelOffset=(building.fenceWidth+building.yardFenceGateWidth)/2;
    const expectedX=[gateCenter-panelOffset,gateCenter+panelOffset];
    for(let panelIndex=0;panelIndex<2;panelIndex++){
      const panel=panels[panelIndex];
      const dx=panel.position[0]-lot.x,dz=panel.position[2]-lot.z;
      const localX=dx*cos-dz*sin,localZ=dx*sin+dz*cos;
      assert.ok(Math.abs(localX-expectedX[panelIndex])<1e-8,"fence panel must sit beside the doorway-aligned gate");
      assert.ok(Math.abs(localZ-(building.wallModuleWidth+building.yardFenceFrontOffset))<1e-8,"fence panel must form the front yard boundary");
      assert.ok(Math.abs(panel.position[1]-lot.y)<1e-8);
      assert.ok(Math.abs(panel.rotation-lot.rotation)<1e-8,"fence face must run parallel to the cottage facade");
    }
    const opening=(expectedX[1]-building.fenceWidth/2)-(expectedX[0]+building.fenceWidth/2);
    assert.ok(Math.abs(opening-building.yardFenceGateWidth)<1e-8,"front fence must leave the configured gate opening");
  }
});

test("catalogue dimensions drive wall layout and roof seating",()=>{
  assert.equal(building.wallModuleWidth,catalogue["medieval-village/wall-plaster-straight"].sizeMeters[0]);
  assert.equal(building.wallHeight,catalogue["medieval-village/wall-plaster-straight"].sizeMeters[1]);
  const roofAsset=catalogue["medieval-village/roof-round-tiles-4x4"];
  assert.equal(building.roofWidth,roofAsset.sizeMeters[0]);
  assert.equal(building.roofBaseOffset,roofAsset.boundsMeters.min[1]+roofAsset.pivotOffsetMeters[1]);
  assert.ok(building.roofSeatOverlap>0&&building.roofSeatOverlap<=0.08,"roof overlap must be small enough to avoid burying the roof");
  assert.equal(VILLAGE_BUILDING_HALF_EXTENT,building.wallModuleWidth);
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const batches=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  const roof=batches.find(batch=>batch.id==="medieval-village/roof-round-tiles-4x4");
  assert.equal(roof.instances.length,world.lots.length);
  for(let i=0;i<world.lots.length;i++){
    const lot=world.lots[i];
    const roofInstance=roof.instances[i];
    const roofBottom=roofInstance.position[1]+building.roofBaseOffset*roofInstance.scale;
    assert.ok(Math.abs(roofBottom-(lot.y+building.wallHeight-building.roofSeatOverlap))<1e-9,
      "transformed roof bottom must sit just below the top of the wall modules");
  }
});

test("house footprints are level and blend smoothly back into shared terrain",()=>{
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const raw=VILLAGE_CONFIG.world;
  const original=createEnvironmentWorldFields(raw);
  for(const lot of world.lots){
    for(const localX of [-VILLAGE_BUILDING_HALF_EXTENT,0,VILLAGE_BUILDING_HALF_EXTENT]){
      for(const localZ of [-VILLAGE_BUILDING_HALF_EXTENT,0,VILLAGE_BUILDING_HALF_EXTENT]){
        const x=lot.x+Math.cos(lot.rotation)*localX+Math.sin(lot.rotation)*localZ;
        const z=lot.z-Math.sin(lot.rotation)*localX+Math.cos(lot.rotation)*localZ;
        assert.ok(Math.abs(world.heightAt(x,z)-lot.y)<1e-8,"house footprint must be level at its wall edges and corners");
      }
    }
    const localX=VILLAGE_BUILDING_HALF_EXTENT+1.25,localZ=0;
    const x=lot.x+Math.cos(lot.rotation)*localX+Math.sin(lot.rotation)*localZ;
    const z=lot.z-Math.sin(lot.rotation)*localX+Math.cos(lot.rotation)*localZ;
    assert.ok(Math.abs(world.heightAt(x,z)-original.heightAt(x,z))<1e-8,"terrain must return to the shared field outside the foundation blend");
    const blendX=lot.x+Math.cos(lot.rotation)*(VILLAGE_BUILDING_HALF_EXTENT+0.5);
    const blendZ=lot.z-Math.sin(lot.rotation)*(VILLAGE_BUILDING_HALF_EXTENT+0.5);
    const blended=world.heightAt(blendX,blendZ);
    const rawHeight=original.heightAt(blendX,blendZ);
    assert.ok(blended>=Math.min(lot.y,rawHeight)-1e-8&&blended<=Math.max(lot.y,rawHeight)+1e-8);
  }
});
