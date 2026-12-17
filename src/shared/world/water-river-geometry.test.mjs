import test from "node:test";
import assert from "node:assert/strict";
import {generateRiverGeometry,validateGeneratedRiverGeometry,validateRiverDefinition,validateRiverGeometryConfig} from "./water-river-geometry.ts";
import {validateWaterSystemConfig} from "./water-world.ts";

const river=(centerline,extra={})=>({id:"test-river",kind:"river",centerline,bankWidth:2,bankTransitionWidth:3,maxBankSlope:0.5,...extra});
const cp=(x,z,width=6,elevation=10,bedDepth=2)=>({x,z,width,waterSurfaceElevation:elevation,bedDepth});
const straight=river([cp(0,0),cp(20,0)]);

test("generates deterministic smooth geometry for a straight river",()=>{
 const a=generateRiverGeometry(straight),b=generateRiverGeometry(straight);
 assert.deepEqual(a,b);
 assert.ok(a.centerline.length>=6);
 assert.ok(a.leftBoundary.length>=2&&a.rightBoundary.length>=2);
 assert.ok(a.footprint.length>=4);
 assert.ok(validateGeneratedRiverGeometry(a).valid);
 assert.ok(a.centerline.every(s=>Number.isFinite(s.distanceAlongCenterline)));
 assert.deepEqual(a.leftBoundary,b.leftBoundary);
 assert.deepEqual(a.rightBoundary,b.rightBoundary);
 assert.ok(a.centerline.at(-1).distanceAlongCenterline>19.9);
});

test("centripetal curve and adaptive sampling follow a winding centreline",()=>{
 const r=river([cp(0,0,6),cp(10,0,8,9),cp(14,9,5,8),cp(24,12,7,7)]);
 const g=generateRiverGeometry(r,{maxSampleSpacing:2,maxApproximationError:0.025});
 assert.ok(g.centerline.length>12);
 assert.ok(g.centerline.some((s,i)=>i>0&&Math.abs(s.tangent.z)>0.1));
 assert.ok(g.centerline.every((s,i)=>i===0||s.distanceAlongCenterline>g.centerline[i-1].distanceAlongCenterline));
 assert.ok(g.approximationError>0,"curved centreline must report a measured non-zero chord error");
 assert.ok(g.approximationError<=0.025+1e-8);
 assert.ok(validateGeneratedRiverGeometry(g).valid);
 assert.ok(g.footprint.reduce((sum,p,i)=>{const n=g.footprint[(i+1)%g.footprint.length];return sum+p.x*n.z-n.x*p.z;},0)>0,"footprint must be counter-clockwise");
});

test("width and elevation profiles interpolate over sampled arc length",()=>{
 const r=river([cp(0,0,4,12,1),cp(10,0,10,8,3),cp(20,0,6,6,2)]);
 const g=generateRiverGeometry(r,{maxSampleSpacing:1});
 assert.ok(Math.abs(g.centerline[0].width-4)<1e-6);
 assert.ok(Math.abs(g.centerline.at(-1).width-6)<1e-6);
 assert.ok(g.centerline.some(s=>s.width>4&&s.width<10));
 assert.ok(g.centerline.some(s=>s.waterSurfaceElevation<12&&s.waterSurfaceElevation>8));
 assert.ok(g.centerline.every(s=>s.bedDepth>0));
});

test("bounded joins use bevel fallback when the miter limit is exceeded",()=>{
 const r=river([cp(0,0,8),cp(10,0,8),cp(10,10,8),cp(20,10,8)]);
 const g=generateRiverGeometry(r,{maxMiterRatio:1,maxSampleSpacing:1});
 assert.ok(g.leftJoins.some(j=>j.kind==="bevel")||g.rightJoins.some(j=>j.kind==="bevel"));
 assert.ok(validateGeneratedRiverGeometry(g).valid);
 assert.ok(g.footprint.reduce((sum,p,i)=>{const n=g.footprint[(i+1)%g.footprint.length];return sum+p.x*n.z-n.x*p.z;},0)>0,"bevelled footprint must be counter-clockwise");
});

test("sharp S bends and tight loops are rejected when final offsets self-intersect",()=>{
 const loop=river([cp(0,0,8),cp(10,10,8),cp(0,10,8),cp(10,0,8)]);
 assert.throws(()=>generateRiverGeometry(loop,{maxSampleSpacing:0.5,maxApproximationError:0.01}),/Invalid generated geometry|unstable|intersect/);
});

test("invalid authored data reports finite, positive and non-zero constraints",()=>{
 assert.ok(validateRiverDefinition(river([cp(0,0),cp(0,0)])).some(e=>e.includes("zero-length")));
 assert.ok(validateRiverDefinition(river([cp(0,0,0),cp(5,0)])).some(e=>e.includes("width must be positive")));
 assert.ok(validateRiverDefinition(river([cp(NaN,0),cp(5,0)])).some(e=>e.includes("x must be finite")));
 assert.ok(validateRiverDefinition({...straight,bankWidth:-1}).some(e=>e.includes("bankWidth must be non-negative")));
 assert.ok(validateRiverDefinition({...straight,centerline:[null,cp(5,0)]}).some(e=>e.includes("must be an object")));
});

test("geometry configuration rejects invalid limits and sample caps are enforced",()=>{
 assert.ok(validateRiverGeometryConfig({maxSamples:2}).length>0);
 assert.ok(validateRiverGeometryConfig({maxApproximationError:0}).length>0);
 assert.throws(()=>generateRiverGeometry(straight,{maxSamples:3,maxSampleSpacing:0.1}),/maxSamples/);
});

test("water config validation includes river definitions and cross-system duplicate IDs",()=>{
 const good={bodies:[],rivers:[straight]};
 assert.deepEqual(validateWaterSystemConfig(good),[]);
 const bad={bodies:[],rivers:[straight,{...straight}]};
 assert.ok(validateWaterSystemConfig(bad).some(e=>e.includes("unique")));
 assert.ok(validateWaterSystemConfig({bodies:[],rivers:[{...straight,bankWidth:NaN}]}).some(e=>e.includes("bankWidth must be finite")));
});

test("final validator rejects reversed winding and non-finite generated coordinates",()=>{
 const valid=generateRiverGeometry(straight);
 const reversed={...valid,footprint:[...valid.footprint].reverse()};
 assert.ok(validateGeneratedRiverGeometry(reversed).errors.some(e=>e.includes("winding")));
 const nonFinite={...valid,leftBoundary:valid.leftBoundary.map((p,i)=>i===0?{x:Infinity,z:p.z}:p)};
 assert.ok(validateGeneratedRiverGeometry(nonFinite).errors.some(e=>e.includes("non-finite")));
 const overError={...valid,approximationError:valid.maxApproximationError+1};
 assert.ok(validateGeneratedRiverGeometry(overError).errors.some(e=>e.includes("maxApproximationError")));
});
