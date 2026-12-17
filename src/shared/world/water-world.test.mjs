import test from "node:test";
import assert from "node:assert/strict";
import {createWaterWorldFields,createWaterSurfaceGeometry,createWaterTerrainHeightAt,validateWaterSystemConfig} from "./water-world.ts";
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
