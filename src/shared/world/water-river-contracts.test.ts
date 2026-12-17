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
 riverEndpoint:"end",lakeBoundaryPoint:{x:10,z:20},positionTolerance:0.01
};
const config:WaterSystemConfig={
 bodies:[],rivers:[river],riverLakeConnections:[connection],
 riverGeometry:{minimumBendRadius:5,bendRadiusSafetyMargin:1,maxMiterRatio:2,maxSamples:4096}
};
const sample:RiverPointSample={
 riverId:"river-main",kind:"river",zone:"channel",distanceAlongCenterline:12,
 waterSurfaceElevation:11,bedElevation:9,terrainElevation:9,waterDepth:2,width:7,
 signedWaterDistance:1,signedOuterBankDistance:3,signedTransitionEndDistance:6
};
const bankSample:RiverPointSample={...sample,zone:"bank",signedWaterDistance:-1,signedOuterBankDistance:2,signedTransitionEndDistance:5};
const transitionSample:RiverPointSample={...sample,zone:"transition",signedWaterDistance:-4,signedOuterBankDistance:-2,signedTransitionEndDistance:2};
const fields:RiverWorldFields={
 rivers:[river],riverAt:()=>river,sampleAt:()=>sample,isWaterAt:()=>true,isRiverBankAt:()=>false,isRiverTransitionAt:()=>false,
 surfaceElevationAt:()=>11,bedElevationAt:()=>9,signedWaterDistanceAt:()=>1,
 signedOuterBankDistanceAt:()=>3,signedTransitionEndDistanceAt:()=>6
};
void config;void fields;void bankSample;void transitionSample;

// @ts-expect-error river width must be numeric
const invalidWidth:RiverDefinition={...river,centerline:[{x:0,z:0,waterSurfaceElevation:1,width:"wide",bedDepth:1}]};
// @ts-expect-error connection endpoint is explicit and limited to the river ends
const invalidEndpoint:RiverLakeConnection={...connection,riverEndpoint:"middle"};
void invalidWidth;void invalidEndpoint;

