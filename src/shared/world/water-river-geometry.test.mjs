import test from "node:test";
import assert from "node:assert/strict";
import {generateRiverGeometry,validateGeneratedRiverGeometry,validateRiverDefinition,validateRiverGeometryConfig} from "./water-river-geometry.ts";
import {validateWaterSystemConfig} from "./water-world.ts";

const river=(centerline,extra={})=>({id:"test-river",kind:"river",centerline,bankWidth:2,bankTransitionWidth:3,maxBankSlope:0.5,...extra});
const cp=(x,z,width=6,elevation=10,bedDepth=2)=>({x,z,width,waterSurfaceElevation:elevation,bedDepth});
const straight=river([cp(0,0),cp(20,0)]);
const closestPoint=(p,line)=>{
 let best,dist=Infinity;
 for(let i=0;i<line.length-1;i++){
  const a=line[i],b=line[i+1],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
  const u=l===0?0:Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l));
  const q={x:a.x+u*dx,z:a.z+u*dz},d=Math.hypot(p.x-q.x,p.z-q.z);
  if(d<dist){best=q;dist=d;}
 }
 return best;
};
const cross=(a,b)=>a.x*b.z-a.z*b.x;
const assertBoundaryOrientation=g=>{
 for(const s of g.centerline){
  const left=closestPoint(s,g.leftBoundary),right=closestPoint(s,g.rightBoundary);
  assert.ok(cross(s.tangent,{x:left.x-s.x,z:left.z-s.z})>0,"left boundary must remain on the left");
  assert.ok(cross(s.tangent,{x:right.x-s.x,z:right.z-s.z})<0,"right boundary must remain on the right");
 }
 const area=g.footprint.reduce((sum,p,i)=>{const n=g.footprint[(i+1)%g.footprint.length];return sum+p.x*n.z-n.x*p.z;},0);
 assert.ok(area>0,"footprint must be counter-clockwise");
};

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
 assert.deepEqual(generateRiverGeometry(r,{maxSampleSpacing:2,maxApproximationError:0.025}),g,"identical river inputs must produce identical geometry");
 assert.ok(validateGeneratedRiverGeometry(g).valid);
 assertBoundaryOrientation(g);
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
 const bevels=[...g.leftJoins,...g.rightJoins].filter(j=>j.kind==="bevel");
 assert.ok(bevels.length>0);
 assert.ok([...g.leftJoins,...g.rightJoins].some(j=>j.kind==="trim"),"inside joins must be trimmed at their offset-line intersection");
 const controls=r.centerline;
 assert.ok([...g.leftJoins,...g.rightJoins].filter(j=>j.kind==="miter").every(j=>Math.hypot(j.points[0].x-controls[j.controlPointIndex].x,j.points[0].z-controls[j.controlPointIndex].z)/(controls[j.controlPointIndex].width/2)<=1+1e-8),"all emitted miters must respect maxMiterRatio");
 assert.ok(bevels.every(j=>j.points.length===2&&Math.hypot(j.points[1].x-j.points[0].x,j.points[1].z-j.points[0].z)>1e-8),"bevel entry and exit must be distinct and ordered");
 assert.ok(validateGeneratedRiverGeometry(g).valid);
 assertBoundaryOrientation(g);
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
 const curved=river([cp(0,0),cp(10,0),cp(14,9),cp(24,12)]);
 assert.throws(()=>generateRiverGeometry(curved,{maxApproximationError:1e-12,maxSamples:16}),/maxSamples|maxApproximationError/);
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
 const crossed={...valid,footprint:[valid.footprint[0],valid.footprint[2],valid.footprint[1],valid.footprint[3]]};
 assert.ok(validateGeneratedRiverGeometry(crossed).errors.some(e=>e.includes("footprint self-intersects")));
});
