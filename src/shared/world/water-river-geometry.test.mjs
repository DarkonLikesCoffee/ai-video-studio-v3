import test from "node:test";
import assert from "node:assert/strict";
import {generateRiverGeometry,validateGeneratedRiverGeometry,validateRiverDefinition,validateRiverGeometryConfig} from "./water-river-geometry.ts";
import {validateWaterSystemConfig} from "./water-world.ts";

const river=(centerline,extra={})=>({id:"test-river",kind:"river",centerline,bankWidth:2,bankTransitionWidth:3,maxBankSlope:0.5,...extra});
const cp=(x,z,width=6,elevation=10,bedDepth=2)=>({x,z,width,waterSurfaceElevation:elevation,bedDepth});
const straight=river([cp(0,0),cp(20,0)]);
const cross=(a,b)=>a.x*b.z-a.z*b.x;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inside=(p,poly)=>{
 let yes=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}
 return yes||poly.some((a,i)=>Math.abs(cross({x:poly[(i+1)%poly.length].x-a.x,z:poly[(i+1)%poly.length].z-a.z},{x:p.x-a.x,z:p.z-a.z}))<1e-7&&p.x>=Math.min(a.x,poly[(i+1)%poly.length].x)-1e-7&&p.x<=Math.max(a.x,poly[(i+1)%poly.length].x)+1e-7&&p.z>=Math.min(a.z,poly[(i+1)%poly.length].z)-1e-7&&p.z<=Math.max(a.z,poly[(i+1)%poly.length].z)+1e-7);
};
const assertSections=g=>{
 assert.equal(g.centerline.length,g.leftBoundary.length);
 assert.equal(g.centerline.length,g.rightBoundary.length);
 for(let i=0;i<g.centerline.length;i++){
  const s=g.centerline[i],l=g.leftBoundary[i],r=g.rightBoundary[i];
  assert.ok(cross(s.tangent,{x:l.x-s.x,z:l.z-s.z})>0,"left cross-section point must be left of its station");
  assert.ok(cross(s.tangent,{x:r.x-s.x,z:r.z-s.z})<0,"right cross-section point must be right of its station");
  assert.ok(Math.abs((l.x-r.x)*s.normal.x+(l.z-r.z)*s.normal.z-s.width)<1e-5,"paired section preserves authored width");
  assert.ok(Math.hypot((l.x+r.x)/2-s.x,(l.z+r.z)/2-s.z)<1e-5,"paired section midpoint equals its centreline station");
  assert.ok(inside(s,g.footprint),"authoritative station is inside footprint");
 }
 assert.ok(g.footprint.reduce((sum,p,i)=>{const n=g.footprint[(i+1)%g.footprint.length];return sum+p.x*n.z-n.x*p.z;},0)>0,"footprint is counter-clockwise");
 assert.ok(validateGeneratedRiverGeometry(g).valid);
};

test("straight polyline is deterministic and tessellated at maxSampleSpacing",()=>{
 const a=generateRiverGeometry(straight),b=generateRiverGeometry(straight);
 assert.deepEqual(a,b);
 assert.ok(a.centerline.length>=6);
 assert.ok(a.centerline.every((s,i)=>i===0||dist(s,a.centerline[i-1])<=4+1e-8));
 assert.equal(a.approximationError,0);
 assertSections(a);
});

test("profile interpolation and station distance use exact authored segment lengths",()=>{
 const r=river([cp(0,0,4,12,1),cp(10,0,10,8,3),cp(20,0,6,6,2)]);
 const g=generateRiverGeometry(r,{maxSampleSpacing:1});
 const atFive=g.centerline.find(s=>Math.abs(s.x-5)<1e-8);
 assert.ok(atFive);
 assert.equal(atFive.width,7);
 assert.equal(atFive.waterSurfaceElevation,10);
 assert.equal(atFive.bedDepth,2);
 assert.equal(atFive.distanceAlongCenterline,5);
 assert.equal(g.centerline.at(-1).distanceAlongCenterline,20);
 assert.equal(g.approximationError,0);
 assertSections(g);
});

test("left and right 90-degree turns use inner miter trims and outer bevel joins",()=>{
 for(const points of [
  [cp(0,0),cp(10,0),cp(10,10)],
  [cp(0,0),cp(10,0),cp(10,-10)]
 ]){
  const g=generateRiverGeometry(river(points),{maxSampleSpacing:2});
  assert.ok(g.leftBoundaryPath.length>0&&g.rightBoundaryPath.length>0);
  assert.ok(g.leftBoundaryPath.length<g.leftBoundary.length||g.rightBoundaryPath.length<g.rightBoundary.length,"inner boundary must be trimmed at the corner");
  assert.ok(g.leftBoundaryPath.length===g.leftBoundary.length||g.rightBoundaryPath.length===g.rightBoundary.length,"outer boundary retains the bevel endpoints");
  assertSections(g);
 }
});

test("acute and obtuse deflection corners produce bounded valid footprints",()=>{
 const acute=generateRiverGeometry(river([cp(0,0),cp(10,0),cp(17.0710678,7.0710678)]));
 const obtuse=generateRiverGeometry(river([cp(0,0),cp(10,0),cp(5,8.660254)]));
 assertSections(acute);
 assertSections(obtuse);
 assert.throws(()=>generateRiverGeometry(river([cp(0,0),cp(10,0),cp(2.928932,7.071068)])),/maxMiterRatio/);
});

test("consecutive S-shaped turns create a simple closed footprint",()=>{
 const g=generateRiverGeometry(river([cp(0,0),cp(10,0),cp(10,10),cp(20,10)]),{maxSampleSpacing:2});
 assertSections(g);
 assert.equal(g.footprint.length,g.leftBoundaryPath.length+g.rightBoundaryPath.length);
});

test("variable width at a corner is preserved on both one-sided cross-sections",()=>{
 const g=generateRiverGeometry(river([cp(0,0,6),cp(10,0,10),cp(10,10,8)]));
 const atCorner=g.centerline.map((s,i)=>({s,i})).filter(x=>Math.abs(x.s.x-10)<1e-8&&Math.abs(x.s.z)<1e-8);
 assert.equal(atCorner.length,2);
 assert.ok(atCorner.every(x=>x.s.width===10));
 assertSections(g);
});

test("very short segments relative to channel width are rejected when the inner miter consumes them",()=>{
 const short=river([cp(0,0,6),cp(10,0,6),cp(10,1,6),cp(20,1,6)]);
 assert.throws(()=>generateRiverGeometry(short,{maxSampleSpacing:1}),/too short for the channel width/);
});

test("tight bends and self-crossing corridors are rejected",()=>{
 const tight=river([cp(0,0,12),cp(10,0,12),cp(10,2,12),cp(20,2,12)]);
 const loop=river([cp(0,0,8),cp(10,10,8),cp(0,10,8),cp(10,0,8)]);
 assert.throws(()=>generateRiverGeometry(tight,{maxSampleSpacing:0.25}),/too short|maxMiterRatio|intersect|footprint/);
 assert.throws(()=>generateRiverGeometry(loop,{maxSampleSpacing:0.5}),/Invalid generated geometry|intersect|too short|maxMiterRatio/);
});

test("collinear authored points do not create zero-length boundary edges",()=>{
 const g=generateRiverGeometry(river([cp(0,0),cp(5,0),cp(10,0)]));
 assert.ok(g.centerline.every((s,i)=>i===0||dist(s,g.centerline[i-1])>1e-8));
 assertSections(g);
});

test("invalid authored data and geometry settings are rejected",()=>{
 assert.ok(validateRiverDefinition(river([cp(0,0),cp(0,0)])).some(e=>e.includes("zero-length")));
 assert.ok(validateRiverDefinition(river([cp(0,0,0),cp(5,0)])).some(e=>e.includes("width must be positive")));
 assert.ok(validateRiverDefinition(river([cp(NaN,0),cp(5,0)])).some(e=>e.includes("x must be finite")));
 assert.ok(validateRiverDefinition({...straight,bankWidth:-1}).some(e=>e.includes("bankWidth must be non-negative")));
 assert.ok(validateRiverGeometryConfig({maxSamples:2}).length>0);
 assert.ok(validateRiverGeometryConfig({maxSampleSpacing:0}).length>0);
 assert.ok(validateRiverGeometryConfig({maxMiterRatio:0.5}).length>0);
 assert.throws(()=>generateRiverGeometry(straight,{maxSamples:3,maxSampleSpacing:0.1}),/maxSamples/);
});

test("water config validation includes river definitions and cross-system duplicate IDs",()=>{
 assert.deepEqual(validateWaterSystemConfig({bodies:[],rivers:[straight]}),[]);
 assert.ok(validateWaterSystemConfig({bodies:[],rivers:[straight,{...straight}]}).some(e=>e.includes("unique")));
 assert.ok(validateWaterSystemConfig({bodies:[],rivers:[{...straight,bankWidth:NaN}]}).some(e=>e.includes("bankWidth must be finite")));
});

test("validator rejects malformed generated station and boundary arrays",()=>{
 const valid=generateRiverGeometry(straight);
 const missing={...valid,leftBoundary:valid.leftBoundary.slice(1)};
 assert.ok(validateGeneratedRiverGeometry(missing).errors.some(e=>e.includes("exactly one corresponding")));
 const nonFinite={...valid,leftBoundary:valid.leftBoundary.map((p,i)=>i===0?{x:Infinity,z:p.z}:p)};
 assert.ok(validateGeneratedRiverGeometry(nonFinite).errors.some(e=>e.includes("cross-section")));
 const zeroEdge={...valid,leftBoundaryPath:[...valid.leftBoundaryPath,valid.leftBoundaryPath.at(-1)]};
 assert.ok(validateGeneratedRiverGeometry(zeroEdge).errors.some(e=>e.includes("zero-length edge")));
 const outside={...valid,centerline:valid.centerline.map((s,i)=>i===2?{...s,x:1000}:s)};
 assert.ok(validateGeneratedRiverGeometry(outside).errors.some(e=>e.includes("outside the channel footprint")));
});

test("validator rejects self-intersecting boundary paths and left/right boundary crossings",()=>{
 const valid=generateRiverGeometry(straight);
 const bowTie=[{x:0,z:3},{x:20,z:-3},{x:0,z:-3},{x:20,z:3}];
 const badBoundary={...valid,leftBoundaryPath:bowTie,footprint:[...valid.rightBoundaryPath,...bowTie.slice().reverse()]};
 assert.ok(validateGeneratedRiverGeometry(badBoundary).errors.some(e=>e.includes("left boundary path self-intersects")));
 const crossing=[{x:0,z:3},{x:10,z:-3},{x:20,z:3}];
 const crossingGeometry={...valid,leftBoundaryPath:crossing,footprint:[...valid.rightBoundaryPath,...crossing.slice().reverse()]};
 assert.ok(validateGeneratedRiverGeometry(crossingGeometry).errors.some(e=>e.includes("boundary paths intersect")));
});

test("validator safely rejects malformed objects and out-of-order station distances",()=>{
 assert.equal(validateGeneratedRiverGeometry(null).valid,false);
 const valid=generateRiverGeometry(straight);
 const malformed={...valid,centerline:[null],leftBoundary:[null],rightBoundary:[null],leftBoundaryPath:[null],rightBoundaryPath:[null],footprint:[null]};
 assert.doesNotThrow(()=>validateGeneratedRiverGeometry(malformed));
 assert.equal(validateGeneratedRiverGeometry(malformed).valid,false);
 const brokenFootprint={...valid,footprint:[null,...valid.footprint.slice(1)]};
 assert.doesNotThrow(()=>validateGeneratedRiverGeometry(brokenFootprint));
 assert.equal(validateGeneratedRiverGeometry(brokenFootprint).valid,false);
 const outOfOrder={...valid,centerline:valid.centerline.map((s,i)=>i===2?{...s,distanceAlongCenterline:-5}:s)};
 assert.ok(validateGeneratedRiverGeometry(outOfOrder).errors.some(e=>e.includes("inconsistent order")));
});

test("validator rejects a boundary path that diverges from its paired cross-sections",()=>{
 const valid=generateRiverGeometry(river([cp(0,0),cp(10,0),cp(10,10)]));
 const shifted=valid.leftBoundaryPath.map(p=>({x:p.x,z:p.z+1}));
 const altered={...valid,leftBoundaryPath:shifted,footprint:[...valid.rightBoundaryPath,...shifted.slice().reverse()]};
 assert.ok(validateGeneratedRiverGeometry(altered).errors.some(e=>e.includes("joined boundary paths do not match")));
});

test("validator rejects a crossed left/right boundary and a mismatched footprint",()=>{
 const valid=generateRiverGeometry(straight);
 const crossed={...valid,leftBoundaryPath:valid.rightBoundaryPath,rightBoundaryPath:valid.leftBoundaryPath};
 assert.ok(validateGeneratedRiverGeometry(crossed).errors.some(e=>e.includes("footprint does not match")||e.includes("boundary paths intersect")||e.includes("winding")));
 const wrongFootprint={...valid,footprint:[...valid.footprint].reverse()};
 assert.ok(validateGeneratedRiverGeometry(wrongFootprint).errors.some(e=>e.includes("footprint does not match")||e.includes("winding")));
});

test("validator rejects zero-area, reversed, non-finite and self-intersecting footprints",()=>{
 const valid=generateRiverGeometry(straight);
 const reversed={...valid,footprint:[...valid.footprint].reverse()};
 assert.ok(validateGeneratedRiverGeometry(reversed).errors.some(e=>e.includes("winding")||e.includes("footprint does not match")));
 const nonFinite={...valid,footprint:valid.footprint.map((p,i)=>i===0?{x:Infinity,z:p.z}:p)};
 assert.ok(validateGeneratedRiverGeometry(nonFinite).errors.some(e=>e.includes("footprint")));
 const collapsed={...valid,footprint:valid.footprint.map(()=>({x:0,z:0}))};
 assert.ok(validateGeneratedRiverGeometry(collapsed).errors.some(e=>e.includes("zero area")||e.includes("zero-length")));
 const crossed={...valid,footprint:[valid.footprint[0],valid.footprint[2],valid.footprint[1],valid.footprint[3],...valid.footprint.slice(4)]};
 assert.ok(validateGeneratedRiverGeometry(crossed).errors.length>0);
});
