import test from "node:test";
import assert from "node:assert/strict";
import {createRiverLakeJunctionDescriptors} from "./water-world.ts";
import {generateRiverGeometry} from "./water-river-geometry.ts";
import {createRiverLakeJunctionGeometry,validateRiverLakeJunctionGeometry} from "./water-river-lake-junction.ts";

const riverDefinition=(id,points)=>({id,kind:"river",centerline:points.map(p=>({x:p.x,z:p.z,waterSurfaceElevation:3,width:p.width??4,bedDepth:2})),bankWidth:1,bankTransitionWidth:2,maxBankSlope:1});
const makeCase=({endpoint="end",points,splitSeam=false,reverseLake=false,concave=false}={})=>{
 const river=riverDefinition("river-main",points??(endpoint==="end"?[{x:-10,z:0},{x:0,z:0}]:[{x:0,z:0},{x:10,z:0}]));
 const geometry=generateRiverGeometry(river,{maxSampleSpacing:2});
 const index=endpoint==="start"?0:geometry.centerline.length-1;
 const a=geometry.leftBoundary[index],b=geometry.rightBoundary[index];
 const tangent=geometry.centerline[index].tangent;
 const interior=endpoint==="start"?tangent:{x:-tangent.x,z:-tangent.z};
 const lakeDirection={x:-interior.x,z:-interior.z};
 const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
 let polygon;
 if(concave&&Math.abs(lakeDirection.x-1)<1e-8){
  polygon=[a,mid,b,{x:b.x+10,z:b.z},{x:b.x+10,z:b.z+1},{x:b.x+5,z:b.z+1},{x:mid.x+5,z:mid.z+1},{x:a.x+10,z:a.z-1},{x:a.x+10,z:a.z}];
 }else{
  polygon=splitSeam?[a,mid,b,{x:b.x+lakeDirection.x*20,z:b.z+lakeDirection.z*20},{x:a.x+lakeDirection.x*20,z:a.z+lakeDirection.z*20}]:
   [a,b,{x:b.x+lakeDirection.x*20,z:b.z+lakeDirection.z*20},{x:a.x+lakeDirection.x*20,z:a.z+lakeDirection.z*20}];
 }
 if(reverseLake)polygon=polygon.slice().reverse();
 const lake={id:"lake-main",kind:"lake",surfaceElevation:3,bedElevation:1,boundary:{kind:"polygon",points:polygon},hydrology:{regime:"still",connections:[]}};
 const config={bodies:[lake],rivers:[river],riverLakeConnections:[{id:"connection-main",riverId:river.id,lakeBodyId:lake.id,riverEndpoint:endpoint,lakeBoundaryPoint:mid,positionTolerance:.01}],riverGeometry:{maxSampleSpacing:2}};
 const descriptor=createRiverLakeJunctionDescriptors(config)[0];
 return{river,geometry,lake,descriptor};
};
const build=(options={},maxSeamSegmentLength=1)=>{
 const input=makeCase(options);
 const args={descriptor:input.descriptor,riverGeometry:input.geometry,lakeBody:input.lake,maxSeamSegmentLength};
 return{...input,args,result:createRiverLakeJunctionGeometry(args)};
};

test("straight end inlet creates one exact shared seam and deterministic subdivision",()=>{
 const {result,args}=build();
 const seam=result.sharedSeam.vertices;
 assert.equal(seam.length,5);
 assert.deepEqual(seam[0],{x:0,y:3,z:2,seamT:0});
 assert.deepEqual(seam.at(-1),{x:0,y:3,z:-2,seamT:1});
 assert.strictEqual(result.riverSide.vertices,seam);
 assert.strictEqual(result.lakeSide.vertices,seam);
 assert.equal(result.sharedSeam.elevation,3);
 assert.equal(result.surfacePartition.sharedEdgeOwner,"neither");
 assert.equal(result.surfacePartition.overlappingFacesGenerated,false);
 assert.equal(validateRiverLakeJunctionGeometry(args,result).valid,true);
 assert.deepEqual(createRiverLakeJunctionGeometry(args),createRiverLakeJunctionGeometry(args));
});

test("start endpoint orientation is preserved without reversing or snapping the seam",()=>{
 const {result,descriptor}=build({endpoint:"start",points:[{x:0,z:0},{x:10,z:0}]});
 assert.equal(result.riverEndpoint,"start");
 assert.deepEqual(result.riverSide.interiorDirection,descriptor.riverInteriorDirection);
 assert.deepEqual(result.lakeSide.interiorDirection,{x:-descriptor.riverInteriorDirection.x,z:-descriptor.riverInteriorDirection.z});
 assert.deepEqual(result.sharedSeam.vertices[0],{x:0,y:3,z:2,seamT:0});
});

test("curved approaches and variable widths use the exact terminal cross-section",()=>{
 const {result,geometry}=build({points:[{x:-20,z:-10,width:3},{x:-10,z:-10,width:4},{x:-5,z:-5,width:5},{x:0,z:-5,width:6}]});
 const last=geometry.centerline.length-1;
 assert.equal(result.sharedSeam.length,6);
 assert.deepEqual(result.sharedSeam.vertices[0],{x:geometry.leftBoundary[last].x,y:3,z:geometry.leftBoundary[last].z,seamT:0});
 assert.deepEqual(result.sharedSeam.vertices.at(-1),{x:geometry.rightBoundary[last].x,y:3,z:geometry.rightBoundary[last].z,seamT:1});
});

test("reversed lake polygon winding preserves the same geometric seam",()=>{
 const normal=build().result.sharedSeam.vertices;
 const reversed=build({reverseLake:true}).result.sharedSeam.vertices;
 assert.deepEqual(reversed,normal);
});

test("collinear shoreline spanning multiple polygon edges retains every shoreline vertex",()=>{
 const {result}=build({splitSeam:true},10);
 assert.deepEqual(result.sharedSeam.vertices.map(v=>v.seamT),[0,.5,1]);
 assert.ok(result.validation.valid);
});

test("concave lake polygons accept a valid straight shoreline span",()=>{
 const {result}=build({concave:true});
 assert.ok(result.validation.valid);
 assert.ok(result.sharedSeam.vertices.length>=2);
});

test("very short but non-degenerate seams are retained",()=>{
 const {result}=build({points:[{x:-10,z:0,width:.00002},{x:0,z:0,width:.00002}]},.00001);
 assert.equal(result.sharedSeam.vertices.length,3);
 assert.ok(result.sharedSeam.length>0);
 assert.ok(result.validation.valid);
});

test("malformed descriptors and descriptor/source mismatches are rejected",()=>{
 const {args,result}=build();
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,descriptor:{...args.descriptor,riverInteriorDirection:{x:0,z:0}}}),/unit vector/);
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,descriptor:{...args.descriptor,shorelineIntersections:[{x:0,z:1},{x:0,z:-2}]}}),/exactly equal|exactly match/);
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,descriptor:{...args.descriptor,riverId:"other"}}),/riverId does not match/);
 assert.equal(validateRiverLakeJunctionGeometry(args,{...result,riverSide:{...result.riverSide,vertices:result.sharedSeam.vertices.slice()}}).valid,false);
});

test("non-collinear, incomplete and degenerate shoreline spans are rejected rather than approximated",()=>{
 const {args}=build();
 const bent={...args,lakeBody:{...args.lakeBody,boundary:{kind:"polygon",points:[{x:0,z:2},{x:1,z:0},{x:0,z:-2},{x:10,z:-2},{x:10,z:2}]}}};
 assert.throws(()=>createRiverLakeJunctionGeometry(bent),/collinear boundary span|gap along/);
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,maxSeamSegmentLength:0}),/positive and finite/);
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,descriptor:{...args.descriptor,shorelineBoundaryEdgeIndices:[99]}}),/edge indices do not match/);
});

test("river/lake surface interiors may touch only along the exact seam",()=>{
 const {args}=build();
 const overlapLake={...args.lakeBody,boundary:{kind:"polygon",points:[
  {x:0,z:2},{x:0,z:-2},{x:-5,z:-2},{x:-5,z:2}
 ]}};
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,lakeBody:overlapLake}),/overlap|intersect away/);
});

test("subdivision rejects an excessive request and output validation detects seam tampering",()=>{
 const {args,result}=build();
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,maxSeamSegmentLength:1e-8}),/100000 segments/);
 const changed={...result,sharedSeam:{...result.sharedSeam,vertices:result.sharedSeam.vertices.map((v,i)=>i===2?{...v,y:4}:v)}};
 assert.equal(validateRiverLakeJunctionGeometry(args,changed).valid,false);
});

test("concave surface overlap is detected even when all vertices and vertex averages miss it",()=>{
 const {args}=build();
 const points=[
  {x:0,z:2},{x:0,z:-2},{x:-1,z:-3},{x:-1,z:30},
  {x:-.7,z:30},{x:-.7,z:3},{x:-.3,z:3},{x:-.3,z:30},{x:0,z:30}
 ];
 const concaveLake={...args.lakeBody,boundary:{kind:"polygon",points}};
 const descriptor={...args.descriptor,shorelineBoundaryEdgeIndices:[0]};
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,lakeBody:concaveLake,descriptor}),/interiors overlap/);
 const reversedLake={...args.lakeBody,boundary:{kind:"polygon",points:points.slice().reverse()}};
 const reversedDescriptor={...args.descriptor,shorelineBoundaryEdgeIndices:[points.length-2]};
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,lakeBody:reversedLake,descriptor:reversedDescriptor}),/interiors overlap/);
});

test("result validator safely rejects missing or malformed geometry structures",()=>{
 const {args,result}=build();
 const malformed=[
  null,
  {},
  {...result,sharedSeam:null},
  {...result,riverSide:null},
  {...result,lakeSide:null},
  {...result,surfacePartition:null},
  {...result,sharedSeam:{...result.sharedSeam,vertices:[{x:NaN,y:3,z:0,seamT:0}]}}
 ];
 for(const value of malformed){
  assert.doesNotThrow(()=>validateRiverLakeJunctionGeometry(args,value));
  assert.equal(validateRiverLakeJunctionGeometry(args,value).valid,false);
 }
});

test("result validator checks seam metrics, endpoint parameters, ownership and result metadata",()=>{
 const {args,result}=build();
 const malformed=[
  {...result,sharedSeam:{...result.sharedSeam,length:result.sharedSeam.length+1}},
  {...result,sharedSeam:{...result.sharedSeam,maxSegmentLength:Infinity}},
  {...result,sharedSeam:{...result.sharedSeam,vertices:result.sharedSeam.vertices.map((v,i)=>i===0?{...v,seamT:.01}:v)}},
  {...result,surfacePartition:{...result.surfacePartition,riverOwner:"lake"}},
  {...result,riverEndpoint:"start"},
  {...result,validation:{...result.validation,valid:false}},
  {...result,validation:{...result.validation,segmentCount:result.validation.segmentCount+1}},
  {...result,validation:null}
 ];
 for(const value of malformed)assert.equal(validateRiverLakeJunctionGeometry(args,value).valid,false);
});

test("malformed lake polygons with adjacent reversed edges are rejected",()=>{
 const {args}=build();
 const points=[
  {x:0,z:2},{x:0,z:-2},{x:10,z:-2},{x:5,z:-2},{x:20,z:2}
 ];
 const lakeBody={...args.lakeBody,boundary:{kind:"polygon",points}};
 assert.throws(()=>createRiverLakeJunctionGeometry({...args,lakeBody}),/overlapping adjacent edges/);
});

