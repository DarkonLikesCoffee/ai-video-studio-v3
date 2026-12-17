import test from "node:test";
import assert from "node:assert/strict";
import {createWaterWorldFields} from "./water-world.ts";
import type {RiverDefinition,RiverLakeConnection,RiverPointSample,RiverWorldFields,WaterSystemConfig} from "./water-world.ts";

// Compile-time contract fixture: this file is included by the repository's strict tsc check.
const river:RiverDefinition={
 id:"river-main",kind:"river",bankWidth:2,bankTransitionWidth:3,maxBankSlope:0.5,
 centerline:[
  {x:0,z:0,waterSurfaceElevation:12,width:8,bedDepth:2},
  {x:10,z:20,waterSurfaceElevation:10,width:6,bedDepth:1.5}
 ]
};
const connection:RiverLakeConnection={
 id:"river-main-to-lake",riverId:"river-main",lakeBodyId:"lake-main",
 riverEndpoint:"end",lakeBoundaryPoint:{x:10,z:20}
};
const config:WaterSystemConfig={
 bodies:[],rivers:[river],riverLakeConnections:[connection],
 riverGeometry:{bendRadiusSafetyMargin:1,maxMiterRatio:2,maxSamples:4096}
};
const sample:RiverPointSample={
 riverId:"river-main",kind:"river",zone:"channel",distanceAlongCenterline:12,
 waterSurfaceElevation:11,bedElevation:9,terrainElevation:9,waterDepth:2,width:7,
 signedWaterDistance:1,signedRiverCorridorDistance:3
};
const fields:RiverWorldFields={
 rivers:[river],riverAt:()=>river,sampleAt:()=>sample,isWaterAt:()=>true,isRiverCorridorAt:()=>true,
 surfaceElevationAt:()=>11,bedElevationAt:()=>9,signedWaterDistanceAt:()=>1,
 signedRiverCorridorDistanceAt:()=>3
};
void config;void fields;

// @ts-expect-error river width must be numeric
const invalidWidth:RiverDefinition={...river,centerline:[{x:0,z:0,waterSurfaceElevation:1,width:"wide",bedDepth:1}]};
// @ts-expect-error connection endpoint is explicit and limited to the river ends
const invalidEndpoint:RiverLakeConnection={...connection,riverEndpoint:"middle"};
void invalidWidth;void invalidEndpoint;

test("legacy lake-only WaterSystemConfig remains accepted and keeps existing query results",()=>{
 const legacy:WaterSystemConfig={bodies:[{
  id:"legacy-lake",kind:"lake",surfaceElevation:3,bedElevation:-2,
  boundary:{kind:"polygon",points:[{x:-2,z:-2},{x:2,z:-2},{x:2,z:2},{x:-2,z:2}]}
 }]};
 const water=createWaterWorldFields(legacy);
 assert.equal(water.isWaterAt(0,0),true);
 assert.equal(water.surfaceElevationAt(0,0),3);
 assert.equal(water.depthAt(0,0,()=>-2),5);
 assert.equal(water.isWaterAt(20,20),false);
});
