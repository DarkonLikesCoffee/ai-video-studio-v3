import test from "node:test";
import assert from "node:assert/strict";
import {createRiverTerrainAdapter,createRiverTerrainMeshData} from "./water-river-terrain.ts";

const river={
  id:"test-river",kind:"river",
  centerline:[
    {x:0,z:-10,waterSurfaceElevation:5,width:4,bedDepth:2},
    {x:0,z:0,waterSurfaceElevation:4.8,width:6,bedDepth:1.8},
    {x:10,z:0,waterSurfaceElevation:4.6,width:8,bedDepth:1.6},
  ],
  bankWidth:4,bankTransitionWidth:12,maxBankSlope:1,
};
const straightRiver={
  id:"straight-test-river",kind:"river",
  centerline:[
    {x:0,z:-20,waterSurfaceElevation:5,width:4,bedDepth:2},
    {x:0,z:20,waterSurfaceElevation:5,width:4,bedDepth:2},
  ],
  bankWidth:4,bankTransitionWidth:12,maxBankSlope:1,
};
const flatTerrain=()=>10;
const makeAdapter=(definition=river,terrain=flatTerrain)=>createRiverTerrainAdapter(definition,terrain,{maxSampleSpacing:2});
const makeStraightAdapter=(definition=straightRiver,terrain=flatTerrain)=>createRiverTerrainAdapter(definition,terrain,{maxSampleSpacing:2});

test("river channel floor is below the water surface by the authored depth profile",()=>{
  const adapter=makeAdapter(),sample=adapter.sampleAt(0,-5);
  assert.ok(sample);assert.equal(sample.zone,"channel");
  assert.ok(sample.bedElevation<sample.waterSurfaceElevation);
  assert.ok(Math.abs(sample.waterSurfaceElevation-sample.bedElevation-sample.bedDepth)<1e-10);
  assert.equal(adapter.heightAt(0,-5),sample.bedElevation);
});

test("variable width and bed profiles interpolate along the authored centreline",()=>{
  const adapter=makeAdapter(),middle=adapter.sampleAt(0,-5);
  assert.ok(middle);assert.equal(middle.width,5);assert.equal(middle.waterSurfaceElevation,4.9);
  assert.equal(middle.bedDepth,1.9);assert.ok(Math.abs(middle.bedElevation-3)<1e-10);
  const later=adapter.sampleAt(4,0);
  assert.ok(later);assert.equal(later.width,6.8);assert.equal(later.waterSurfaceElevation,4.72);
  assert.equal(later.bedDepth,1.72);
});


test("channel and bank membership follow the exact Phase 1 miter/bevel footprint",()=>{
  const adapter=makeAdapter();
  const outsideBevel=adapter.sampleAt(-2,2);
  assert.ok(outsideBevel);
  assert.equal(outsideBevel.zone,"bank");
  assert.ok(outsideBevel.signedChannelDistance<0);
});


test("profile interpolation remains continuous across the outer corner blend zone",()=>{
  const adapter=makeAdapter();
  const before=adapter.heightAt(-2,1.99),after=adapter.heightAt(-2,2.01);
  assert.ok(Math.abs(after-before)<.1);
});

test("bank shoulder rises smoothly from bed to water level",()=>{
  const adapter=makeStraightAdapter(),halfWidth=2;
  const bed=adapter.heightAt(halfWidth,-5),shoulderMiddle=adapter.heightAt(halfWidth+2,-5),shoulderEnd=adapter.heightAt(halfWidth+4,-5);
  assert.equal(bed,3);assert.ok(shoulderMiddle>bed&&shoulderMiddle<5);assert.equal(shoulderEnd,5);
  assert.ok(Math.abs(adapter.heightAt(halfWidth+1.99,-5)-adapter.heightAt(halfWidth+2.01,-5))<.02);
});

test("outer bank transition returns continuously to original terrain",()=>{
  const adapter=makeStraightAdapter(),outerStart=2+4;
  assert.equal(adapter.heightAt(outerStart,-5),5);
  assert.ok(adapter.heightAt(outerStart+6,-5)>5&&adapter.heightAt(outerStart+6,-5)<10);
  assert.equal(adapter.heightAt(outerStart+12,-5),10);assert.equal(adapter.heightAt(outerStart+12.1,-5),10);
  assert.equal(adapter.heightAt(100,100),10);assert.equal(adapter.sampleAt(100,100),undefined);
});

test("mesh vertex heights are the Float32 representation of the same spatial height query",()=>{
  const adapter=makeAdapter(),mesh=createRiverTerrainMeshData(adapter,{
    bounds:{minX:-19.7,maxX:20.3,minZ:-20.2,maxZ:19.8},segmentsX:40,segmentsZ:40,
  });
  assert.equal(mesh.positions.length,41*41*3);assert.equal(mesh.indices.length,40*40*6);
  for(const [ix,iz] of [[20,15],[22,15],[25,15],[20,20],[24,20],[30,20]]){
    const index=(iz*41+ix)*3,x=mesh.positions[index],z=mesh.positions[index+2];
    assert.equal(mesh.positions[index+1],Math.fround(adapter.heightAt(x,z)));
  }
});

test("bank shoulder that cannot satisfy maxBankSlope is rejected with a useful diagnostic",()=>{
  assert.throws(()=>makeStraightAdapter({...straightRiver,bankWidth:1}),/bankWidth is too narrow for maxBankSlope.*increase bankWidth or reduce bedDepth/);
});


test("sampled bank slopes remain within the configured maximum",()=>{
  const adapter=makeStraightAdapter(),halfWidth=2;
  let maximum=0;
  for(const side of [-1,1]){
    let previous=adapter.heightAt(side*halfWidth,-5);
    for(let i=1;i<=240;i++){
      const d=halfWidth+(straightRiver.bankWidth+straightRiver.bankTransitionWidth)*i/240;
      const current=adapter.heightAt(side*d,-5);
      maximum=Math.max(maximum,Math.abs(current-previous)/((straightRiver.bankWidth+straightRiver.bankTransitionWidth)/240));
      previous=current;
    }
  }
  assert.ok(maximum<=straightRiver.maxBankSlope+1e-3);
});

test("outer transition that cannot satisfy maxBankSlope is rejected",()=>{
  const impossible={...straightRiver,bankWidth:8,bankTransitionWidth:.5,maxBankSlope:.5,
    centerline:straightRiver.centerline.map(point=>({...point,waterSurfaceElevation:20}))};
  assert.throws(()=>makeStraightAdapter(impossible,()=>30),/outer bank transition.*cannot satisfy maxBankSlope.*increase bankTransitionWidth/);
});


test("a configured bed above the original terrain is rejected instead of raising the channel floor",()=>{
  assert.throws(()=>makeStraightAdapter(straightRiver,()=>1),/bed elevation .* is above original terrain.*lower the bed elevation/);
});

test("invalid slope and zero-width transition are rejected",()=>{
  assert.throws(()=>makeStraightAdapter({...straightRiver,maxBankSlope:0}),/maxBankSlope must be positive and finite/);
  assert.throws(()=>makeStraightAdapter({...straightRiver,bankTransitionWidth:0}),/bankTransitionWidth must be positive and finite/);
});

test("mesh builder rejects malformed bounds and segment counts",()=>{
  const adapter=makeAdapter();
  assert.throws(()=>createRiverTerrainMeshData(adapter,{bounds:{minX:1,maxX:1,minZ:-1,maxZ:1},segmentsX:4,segmentsZ:4}),/bounds must be finite and have positive area/);
  assert.throws(()=>createRiverTerrainMeshData(adapter,{bounds:{minX:-1,maxX:1,minZ:-1,maxZ:1},segmentsX:0,segmentsZ:4}),/segmentsX and segmentsZ must be positive integers/);
});
