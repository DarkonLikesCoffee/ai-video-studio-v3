import test from "node:test";
import assert from "node:assert/strict";
import {createRiverLakeJunctionDescriptors,createWaterWorldFields,createWaterSurfaceGeometry,createWaterTerrainHeightAt,validateWaterSystemConfig} from "./water-world.ts";
const rect=(id,minX,maxX,minZ=-2,maxZ=2,extra={})=>({id,kind:"lake",surfaceElevation:3,bedElevation:-2,boundary:{kind:"polygon",points:[{x:minX,z:minZ},{x:maxX,z:minZ},{x:maxX,z:maxZ},{x:minX,z:maxZ}]},hydrology:{regime:"still",connections:[]},...extra});
const body=rect("lake-main",-5,5,-4,4);
const config={bodies:[body],shorelineBand:2};
test("water membership and union shoreline distance are signed and measured to the real outer boundary",()=>{
 const w=createWaterWorldFields(config);
 assert.equal(w.isWaterAt(0,0),true);assert.equal(w.isWaterAt(20,20),false);
 assert.equal(w.signedShoreDistanceAt(0,0),4);assert.equal(w.signedShoreDistanceAt(7,0),-2);
 assert.equal(w.shorelineDistanceAt(7,0),2);assert.equal(w.isShorelineAt(7,0),true);
 assert.equal(w.isInsideWaterBounds(0,0),true);
});
test("overlapping and edge-connected bodies expose only the union perimeter",()=>{
 const overlap=createWaterWorldFields({bodies:[rect("a",0,6),rect("b",4,10)]});
 assert.equal(overlap.signedShoreDistanceAt(5,0),2);
 assert.equal(overlap.signedShoreDistanceAt(8,0),2);
 assert.equal(overlap.signedShoreDistanceAt(12,0),-2);
 const joined=createWaterWorldFields({bodies:[rect("left",0,4),rect("right",4,8)]});
 assert.equal(joined.signedShoreDistanceAt(4,0),2);
 assert.equal(joined.signedShoreDistanceAt(2,0),2);
 assert.equal(joined.signedShoreDistanceAt(10,0),-2);
});
test("bed elevation, terrain elevation and actual depth remain distinct",()=>{
 const w=createWaterWorldFields(config);
 const belowBed=w.sampleAt(0,0,()=>-4);
 assert.equal(belowBed?.configuredBedElevation,-2);assert.equal(belowBed?.terrainElevation,-4);
 assert.equal(belowBed?.effectiveBedElevation,-2);assert.equal(belowBed?.waterDepth,5);
 const aboveBed=w.sampleAt(0,0,()=>-1);
 assert.equal(aboveBed?.effectiveBedElevation,-1);assert.equal(aboveBed?.waterDepth,4);
 const exposed=w.sampleAt(0,0,()=>4);
 assert.equal(exposed?.waterDepth,0);assert.equal(exposed?.isSubmerged,false);
 const noBed=createWaterWorldFields({bodies:[{...rect("no-bed",0,5),bedElevation:undefined}]});
 assert.equal(noBed.depthAt(2,0,()=>0),3);
});
test("terrain adapter forms a bed-to-shore elevation transition",()=>{
 const w=createWaterWorldFields(config),height=createWaterTerrainHeightAt(w,()=>0,2);
 assert.equal(height(0,0),-2);
 assert.equal(height(5,0),3);
 assert.ok(height(4,0)>-2&&height(4,0)<3);
 assert.ok(height(6,0)>0&&height(6,0)<3);
 assert.equal(height(8,0),0);
});
test("ear clipping triangulates concave polygons and rejects invalid geometry",()=>{
 const concave={...body,boundary:{kind:"polygon",points:[{x:-4,z:-4},{x:4,z:-4},{x:4,z:4},{x:1,z:1},{x:-4,z:4}]}};
 const a=createWaterSurfaceGeometry(concave,3);
 assert.deepEqual(a,createWaterSurfaceGeometry(concave,3));
 assert.equal(a.indices.length,(concave.boundary.points.length*3-2)*3);
 assert.ok(a.vertices.every(Number.isFinite));
 assert.throws(()=>createWaterSurfaceGeometry(body,0),/subdivisionsPerEdge/);
 const bowtie={...body,boundary:{kind:"polygon",points:[{x:0,z:0},{x:4,z:4},{x:0,z:4},{x:4,z:0}]}};
 assert.ok(validateWaterSystemConfig({bodies:[bowtie]}).some(x=>x.includes("self-intersects")));
 assert.throws(()=>createWaterSurfaceGeometry(bowtie),/Invalid water boundary/);
 const repeated={...body,boundary:{kind:"polygon",points:[{x:0,z:0},{x:4,z:0},{x:4,z:0},{x:0,z:4}]}};
 assert.ok(validateWaterSystemConfig({bodies:[repeated]}).some(x=>x.includes("zero-length edge")));
 const collinear={...body,boundary:{kind:"polygon",points:[{x:0,z:0},{x:1,z:0},{x:2,z:0}]}};
 assert.ok(validateWaterSystemConfig({bodies:[collinear]}).some(x=>x.includes("non-zero area")));
});
test("validation rejects duplicate IDs, invalid bed levels and dangling connections",()=>{
 const duplicate={bodies:[rect("same",0,2),rect("same",3,5,-2,2,{hydrology:{regime:"still",connections:["missing"]}})]};
 const messages=validateWaterSystemConfig(duplicate);
 assert.ok(messages.some(x=>x.includes("id must be unique")));
 assert.ok(messages.some(x=>x.includes("unknown body")));
 const invalidBed=rect("bad",0,2);invalidBed.bedElevation=3;
 assert.ok(validateWaterSystemConfig({bodies:[invalidBed]}).some(x=>x.includes("bedElevation must be below")));
});

test("legacy lake-only WaterSystemConfig remains accepted and keeps existing query results",()=>{
 const legacy={bodies:[{
  id:"legacy-lake",kind:"lake",surfaceElevation:3,bedElevation:-2,
  boundary:{kind:"polygon",points:[{x:-2,z:-2},{x:2,z:-2},{x:2,z:2},{x:-2,z:2}]}
 }]};
 const water=createWaterWorldFields(legacy);
 assert.equal(water.isWaterAt(0,0),true);
 assert.equal(water.surfaceElevationAt(0,0),3);
 assert.equal(water.depthAt(0,0,()=>-2),5);
 assert.equal(water.isWaterAt(20,20),false);
});

const river=(id="river-main",endpoint="end",extra={})=>({
 id,kind:"river",centerline:endpoint==="end"?[
  {x:-10,z:0,waterSurfaceElevation:3,width:4,bedDepth:2},
  {x:0,z:0,waterSurfaceElevation:3,width:4,bedDepth:2}
 ]:[
  {x:0,z:0,waterSurfaceElevation:3,width:4,bedDepth:2},
  {x:-10,z:0,waterSurfaceElevation:3,width:4,bedDepth:2}
 ],bankWidth:1,bankTransitionWidth:2,maxBankSlope:1,...extra
});
const connected=(connectionExtra={},riverValue=river(),lakeValue=rect("lake-main",0,10,-5,5,{bedElevation:1}))=>({
 bodies:[lakeValue],rivers:[riverValue],riverLakeConnections:[{
  id:"connection-main",riverId:riverValue.id,lakeBodyId:lakeValue.id,riverEndpoint:"end",
  lakeBoundaryPoint:{x:0,z:0},positionTolerance:0.1,...connectionExtra
 }]
});
test("Phase 4.1 builds deterministic descriptors for both river endpoints",()=>{
 for(const endpoint of ["start","end"]){
  const cfg=connected({},river("river-main",endpoint));
  cfg.riverLakeConnections[0].riverEndpoint=endpoint;
  const descriptor=createRiverLakeJunctionDescriptors(cfg)[0];
  assert.equal(descriptor.riverEndpoint,endpoint);
  assert.deepEqual([...descriptor.shorelineIntersections].sort((a,b)=>a.z-b.z),[{x:0,z:-2},{x:0,z:2}]);
  assert.equal(descriptor.waterSurfaceElevation,3);
  assert.equal(descriptor.lakeSurfaceElevation,3);
  assert.equal(descriptor.approachGrade,0);
  assert.deepEqual(descriptor.shorelineBoundaryEdgeIndices,[3]);
  assert.ok(Number.isFinite(descriptor.riverInteriorDirection.x));
  assert.deepEqual(createRiverLakeJunctionDescriptors(cfg),createRiverLakeJunctionDescriptors(cfg));
 });
});
test("Phase 4.1 validates shoreline anchors and exact positional tolerance boundary",()=>{
 const atBoundary=connected({lakeBoundaryPoint:{x:0,z:0.1},positionTolerance:0.1});
 assert.deepEqual(validateWaterSystemConfig(atBoundary),[]);
 const outside=connected({lakeBoundaryPoint:{x:0,z:0.1001},positionTolerance:0.1});
 assert.ok(validateWaterSystemConfig(outside).some(x=>x.includes("lakeBoundaryPoint is")));
 const wrongEndpoint=connected({lakeBoundaryPoint:{x:0,z:1},positionTolerance:0.1});
 assert.ok(validateWaterSystemConfig(wrongEndpoint).some(x=>x.includes("same shoreline location")));
});
test("Phase 4.1 rejects invalid endpoint and positional tolerance values",()=>{
 assert.ok(validateWaterSystemConfig(connected({positionTolerance:0})).some(x=>x.includes("positionTolerance must be positive and finite")));
 assert.ok(validateWaterSystemConfig(connected({positionTolerance:Number.POSITIVE_INFINITY})).some(x=>x.includes("positionTolerance must be positive and finite")));
 assert.ok(validateWaterSystemConfig(connected({riverEndpoint:"middle"})).some(x=>x.includes("riverEndpoint must be start or end")));
 const badLake=rect("lake-main",0,10,-5,5,{bedElevation:1,surfaceElevation:Number.NaN});
 assert.ok(validateWaterSystemConfig(connected({},river(),badLake)).some(x=>x.includes("surfaceElevation must be finite")));
});
test("Phase 4.1 rejects missing references and non-lake bodies",()=>{
 assert.ok(validateWaterSystemConfig(connected({riverId:"missing"})).some(x=>x.includes("missing river")));
 assert.ok(validateWaterSystemConfig(connected({lakeBodyId:"missing"})).some(x=>x.includes("missing water body")));
 const pond=rect("lake-main",0,10,-5,5,{kind:"pond"});
 assert.ok(validateWaterSystemConfig(connected({},river(),pond)).some(x=>x.includes("kind must be lake")));
});
test("Phase 4.1 rejects duplicate connection IDs, reused endpoints and multiple inlets",()=>{
 const base=connected();
 const duplicateId={...base,riverLakeConnections:[...base.riverLakeConnections,{...base.riverLakeConnections[0],riverId:"river-two"}],rivers:[...base.rivers,river("river-two")]};
 assert.ok(validateWaterSystemConfig(duplicateId).some(x=>x.includes("id must be unique")));
 const duplicateEndpoint={...base,riverLakeConnections:[...base.riverLakeConnections,{...base.riverLakeConnections[0],id:"connection-two"}]};
 assert.ok(validateWaterSystemConfig(duplicateEndpoint).some(x=>x.includes("reuses river endpoint")));
 const multipleInlets={...base,rivers:[...base.rivers,river("river-two")],riverLakeConnections:[...base.riverLakeConnections,{...base.riverLakeConnections[0],id:"connection-two",riverId:"river-two"}]};
 assert.ok(validateWaterSystemConfig(multipleInlets).some(x=>x.includes("one-river-inlet-per-lake")));
});
test("Phase 4.1 rejects invalid surface elevation, excessive approach grade and impossible bed transition",()=>{
 const invalidSurface=river();invalidSurface.centerline[1].waterSurfaceElevation=Number.NaN;
 assert.ok(validateWaterSystemConfig(connected({},invalidSurface)).some(x=>x.includes("waterSurfaceElevation must be finite")));
 const mismatch=river();mismatch.centerline[1].waterSurfaceElevation=3.001;
 assert.ok(validateWaterSystemConfig(connected({},mismatch)).some(x=>x.includes("differs from lake surfaceElevation")));
 const steep=river();steep.centerline[0].waterSurfaceElevation=3.2;
 assert.ok(validateWaterSystemConfig(connected({},steep)).some(x=>x.includes("approach grade")));
 const badBed=river();badBed.centerline.forEach(p=>p.bedDepth=3);
 assert.ok(validateWaterSystemConfig(connected({},badBed)).some(x=>x.includes("bed transition grade")));
 const noLakeBed=rect("lake-main",0,10,-5,5,{bedElevation:undefined});
 assert.ok(validateWaterSystemConfig(connected({},river(),noLakeBed)).some(x=>x.includes("explicit finite lake bedElevation")));
});
test("Phase 4.1 rejects a cap that does not cross the shoreline twice or has reversed orientation",()=>{
 const multipleCrossings=rect("lake-main",0,10,-5,5,{bedElevation:1});
 multipleCrossings.boundary.points=[{x:0,z:-5},{x:10,z:-5},{x:10,z:5},{x:0,z:5},{x:0,z:2},{x:-1,z:1.5},{x:0,z:1},{x:-1,z:0.5},{x:0,z:0},{x:-1,z:-0.5},{x:0,z:-1},{x:-1,z:-1.5},{x:0,z:-2}];
 assert.ok(validateWaterSystemConfig(connected({},river(),multipleCrossings)).some(x=>x.includes("exactly two unique points")));
 const reversed=river("river-main","end");
 reversed.centerline[0].x=10;
 assert.ok(validateWaterSystemConfig(connected({},reversed)).some(x=>x.includes("ambiguous shoreline orientation")||x.includes("exactly two unique points")));
});
test("lake-only and river-only configurations remain valid without inferred connections",()=>{
 const lakeOnly={bodies:[body]};
 assert.deepEqual(validateWaterSystemConfig(lakeOnly),[]);
 const riverOnly={bodies:[],rivers:[river()]};
 assert.deepEqual(validateWaterSystemConfig(riverOnly),[]);
 assert.deepEqual(createRiverLakeJunctionDescriptors(lakeOnly),[]);
});
