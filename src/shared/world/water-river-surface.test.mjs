import test from "node:test";
import assert from "node:assert/strict";
import {generateRiverGeometry} from "./water-river-geometry.ts";
import {sampleRiverLongitudinalProfile} from "./water-river-terrain.ts";
import {createRiverWaterSurfaceGeometry,validateRiverWaterSurfaceGeometry} from "./water-river-surface.ts";

const cp=(x,z,elevation,width=6,bedDepth=2)=>({x,z,waterSurfaceElevation:elevation,width,bedDepth});
const river=(points,id="surface-test")=>({id,kind:"river",centerline:points,bankWidth:4,bankTransitionWidth:12,maxBankSlope:100});
const inside=(p,poly)=>{
 let result=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j],dx=b.x-a.x,dz=b.z-a.z;
  const cross=dx*(p.z-a.z)-dz*(p.x-a.x);
  if(Math.abs(cross)<1e-5&&p.x>=Math.min(a.x,b.x)-1e-5&&p.x<=Math.max(a.x,b.x)+1e-5&&
     p.z>=Math.min(a.z,b.z)-1e-5&&p.z<=Math.max(a.z,b.z)+1e-5)return true;
  if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)result=!result;
 }
 return result;
};
const build=(definition,maxSpacing=2)=>generateRiverGeometry(definition,{maxSampleSpacing:maxSpacing,maxMiterRatio:2.5});
const surface=(definition,maxEdge=1.5)=>createRiverWaterSurfaceGeometry(build(definition),maxEdge);
const vertex=(data,index)=>({x:data.positions[index*3],y:data.positions[index*3+1],z:data.positions[index*3+2]});

test("constant water profile produces a constant-height surface",()=>{
 const definition=river([cp(0,0,8),cp(30,0,8)]);
 const g=build(definition),mesh=createRiverWaterSurfaceGeometry(g,1.25);
 for(let i=0;i<mesh.vertexCount;i++)assert.ok(Math.abs(vertex(mesh,i).y-8)<1e-6);
 assert.equal(validateRiverWaterSurfaceGeometry(g,mesh).valid,true);
});

test("increasing and decreasing authored profiles produce the corresponding mesh slopes",()=>{
 for(const [a,b] of [[4,10],[10,4]]){
  const definition=river([cp(0,0,a),cp(30,0,b)]),g=build(definition),mesh=createRiverWaterSurfaceGeometry(g,1.5);
  const start=sampleRiverLongitudinalProfile(g,0,0),middle=sampleRiverLongitudinalProfile(g,15,0),end=sampleRiverLongitudinalProfile(g,30,0);
  assert.ok(start&&middle&&end);
  assert.ok(Math.abs(start.waterSurfaceElevation-a)<1e-8);
  assert.ok(Math.abs(middle.waterSurfaceElevation-(a+b)/2)<1e-8);
  assert.ok(Math.abs(end.waterSurfaceElevation-b)<1e-8);
  assert.ok((b>a?end.waterSurfaceElevation>start.waterSurfaceElevation:end.waterSurfaceElevation<start.waterSurfaceElevation));
  const ys=Array.from({length:mesh.vertexCount},(_,i)=>vertex(mesh,i).y);
  assert.ok(Math.max(...ys)-Math.min(...ys)>Math.abs(b-a)*.8);
 }
});

test("multiple control points interpolate on exact non-uniform authored distances",()=>{
 const definition=river([cp(0,0,12,4),cp(5,0,10,8),cp(20,0,4,6)]);
 const g=build(definition,1.25);
 const atTwo=sampleRiverLongitudinalProfile(g,2,0),atTen=sampleRiverLongitudinalProfile(g,10,0);
 assert.ok(atTwo&&atTen);
 assert.ok(Math.abs(atTwo.waterSurfaceElevation-11.2)<1e-8);
 assert.ok(Math.abs(atTen.waterSurfaceElevation-8)<1e-8);
 assert.ok(Math.abs(atTwo.distanceAlongCenterline-2)<1e-8);
 assert.ok(Math.abs(atTen.distanceAlongCenterline-10)<1e-8);
});

test("variable channel widths are taken from the authoritative left/right Phase 1 boundaries",()=>{
 const g=build(river([cp(0,0,8,4),cp(10,0,7,10),cp(20,0,6,6)]));
 for(let i=0;i<g.centerline.length;i++){
  const s=g.centerline[i],left=g.leftBoundary[i],right=g.rightBoundary[i];
  const width=Math.hypot(left.x-right.x,left.z-right.z);
  assert.ok(Math.abs(width-s.width)<1e-6);
 }
 const mesh=createRiverWaterSurfaceGeometry(g,1.5);
 assert.equal(validateRiverWaterSurfaceGeometry(g,mesh).valid,true);
});

test("curved and S-shaped rivers remain inside the validated channel footprint",()=>{
 const g=build(river([cp(0,0,9),cp(12,0,8),cp(18,9,7),cp(30,9,5),cp(36,0,4)]));
 const mesh=createRiverWaterSurfaceGeometry(g,1.5);
 for(let i=0;i<mesh.vertexCount;i++)assert.ok(inside({x:vertex(mesh,i).x,z:vertex(mesh,i).z},g.footprint));
 assert.equal(validateRiverWaterSurfaceGeometry(g,mesh).valid,true);
});

test("non-uniform station spacing preserves distance-based elevation interpolation",()=>{
 const g=build(river([cp(0,0,10),cp(3,0,9),cp(21,0,3)]),2);
 const samples=g.centerline.filter(s=>Math.abs(s.z)<1e-8);
 assert.ok(samples.some(s=>Math.abs(s.distanceAlongCenterline-3)<1e-8));
 assert.ok(samples.every(s=>Number.isFinite(s.distanceAlongCenterline)));
 const profile=sampleRiverLongitudinalProfile(g,12,0);
 assert.ok(profile);
 assert.ok(Math.abs(profile.waterSurfaceElevation-6)<1e-8);
});

test("terminal caps are represented by closed mesh boundary edges without extending beyond the footprint",()=>{
 const definition=river([cp(0,0,8,4),cp(0,12,7,5),cp(12,12,6,6)]);
 const g=build(definition),mesh=createRiverWaterSurfaceGeometry(g,1.5);
 const surfaceVertices=new Set();
 for(let i=0;i<mesh.vertexCount;i++)surfaceVertices.add(vertex(mesh,i).x.toFixed(5)+","+vertex(mesh,i).z.toFixed(5));
 for(const p of [g.rightBoundaryPath[0],g.leftBoundaryPath[0],g.rightBoundaryPath.at(-1),g.leftBoundaryPath.at(-1)])
  assert.ok(surfaceVertices.has(p.x.toFixed(5)+","+p.z.toFixed(5)));
 for(let i=0;i<mesh.vertexCount;i++)assert.ok(inside({x:vertex(mesh,i).x,z:vertex(mesh,i).z},g.footprint));
});

test("water remains above the bed at mesh vertices and intermediate profile queries",()=>{
 const g=build(river([cp(0,0,8,4,2),cp(12,0,6,8,2.5),cp(24,0,5,6,1.5)]));
 const mesh=createRiverWaterSurfaceGeometry(g,1);
 for(let i=0;i<mesh.vertexCount;i++){
  const p=vertex(mesh,i),profile=sampleRiverLongitudinalProfile(g,p.x,p.z);
  assert.ok(profile&&p.y>profile.bedElevation);
  assert.ok(profile.waterSurfaceElevation-profile.bedElevation>0);
 }
 for(let i=0;i<=100;i++){
  const profile=sampleRiverLongitudinalProfile(g,24*i/100,0);
  assert.ok(profile&&profile.waterSurfaceElevation>profile.bedElevation);
 }
});

test("invalid profiles, impossible geometry and invalid tessellation settings are rejected",()=>{
 assert.throws(()=>build(river([cp(0,0,8),cp(0,0,7)])),/zero-length/);
 const g=build(river([cp(0,0,8),cp(20,0,6)]));
 assert.throws(()=>createRiverWaterSurfaceGeometry(g,0),/positive and finite/);
 assert.throws(()=>createRiverWaterSurfaceGeometry(g,NaN),/positive and finite/);
 const invalid={...g,footprint:[...g.footprint].reverse()};
 assert.throws(()=>createRiverWaterSurfaceGeometry(invalid),/Invalid Phase 1/);
});

test("all triangles are non-degenerate, upward-facing and within the refinement bound",()=>{
 const g=build(river([cp(0,0,9),cp(10,0,8),cp(16,8,6),cp(25,8,4)]));
 const mesh=createRiverWaterSurfaceGeometry(g,1.25);
 assert.equal(validateRiverWaterSurfaceGeometry(g,mesh).valid,true);
 for(let i=0;i<mesh.indices.length;i+=3){
  const a=vertex(mesh,mesh.indices[i]),b=vertex(mesh,mesh.indices[i+1]),c=vertex(mesh,mesh.indices[i+2]);
  const ny=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
  assert.ok(ny>0);
  const edge=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  assert.ok(Math.max(edge(a,b),edge(b,c),edge(c,a))<=1.2501);
 }
});

test("validator rejects degenerate triangles and non-finite vertex data",()=>{
 const g=build(river([cp(0,0,8),cp(20,0,6)])),mesh=createRiverWaterSurfaceGeometry(g);
 const degenerate={...mesh,indices:new Uint32Array([0,0,0])};
 assert.equal(validateRiverWaterSurfaceGeometry(g,degenerate).valid,false);
 const nonFinite={...mesh,positions:new Float32Array(mesh.positions)};
 nonFinite.positions[1]=Infinity;
 assert.equal(validateRiverWaterSurfaceGeometry(g,nonFinite).valid,false);
 const wrongElevation={...mesh,positions:new Float32Array(mesh.positions)};
 wrongElevation.positions[1]+=0.5;
 assert.equal(validateRiverWaterSurfaceGeometry(g,wrongElevation).valid,false);
});
