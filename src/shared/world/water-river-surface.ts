import * as THREE from "three";
import {validateGeneratedRiverGeometry,type RiverGeneratedGeometry} from "./water-river-geometry.ts";
import {sampleRiverLongitudinalProfile} from "./water-river-terrain.ts";
const EPS=1e-9;
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const orient=(a:{x:number;z:number},b:{x:number;z:number},c:{x:number;z:number})=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(b.x-a.x,b.z-a.z);
/** Use Earcut on a contour with redundant collinear boundary samples removed. */
const triangulate=(polygon:readonly {x:number;z:number}[])=>{
 const retained=polygon.map((_,index)=>index);
 let changed=true;
 while(changed&&retained.length>3){
  changed=false;
  for(let i=0;i<retained.length;i++){
   const previous=polygon[retained[(i-1+retained.length)%retained.length]!]!;
   const current=polygon[retained[i]!]!;
   const next=polygon[retained[(i+1)%retained.length]!]!;
   const collinear=Math.abs(orient(previous,current,next))<=EPS;
   const between=(current.x-previous.x)*(current.x-next.x)+(current.z-previous.z)*(current.z-next.z)<=EPS;
   if(collinear&&between){retained.splice(i,1);changed=true;break;}
  }
 }
 if(retained.length<3)throw new Error("River water footprint collapsed while removing collinear boundary samples");
 const contour=retained.map(index=>new THREE.Vector2(polygon[index]!.x,polygon[index]!.z));
 const faces=THREE.ShapeUtils.triangulateShape(contour,[]);
 if(!faces.length)throw new Error("River water footprint triangulation produced no faces");
 const triangles:number[]=[];let totalArea=0;
 for(const face of faces){
  const first=face[0]!,second=face[1]!,third=face[2]!;
  let a=retained[first]!,b=retained[second]!,c=retained[third]!;
  const area=orient(polygon[a]!,polygon[b]!,polygon[c]!);
  if(!finite(area)||Math.abs(area)<=EPS)
   throw new Error("River water footprint contains a degenerate face after collinear cleanup");
  if(area<0)[b,c]=[c,b];
  totalArea+=Math.abs(area)/2;triangles.push(a,b,c);
 }
 const polygonArea=Math.abs(polygon.reduce((sum,p,i)=>{
  const next=polygon[(i+1)%polygon.length]!;
  return sum+p.x*next.z-next.x*p.z;
 },0)/2);
 if(Math.abs(totalArea-polygonArea)>Math.max(1e-6,polygonArea*1e-7))
  throw new Error("River water triangulation does not cover the complete validated footprint");
 return triangles;
};
export type RiverWaterSurfaceGeometry={positions:Float32Array;normals:Float32Array;indices:Uint32Array;maxTriangleEdge:number;vertexCount:number;triangleCount:number};
export type RiverWaterSurfaceValidation={valid:boolean;errors:string[]};
/**
 * Tessellate the exact Phase 1 channel footprint. Every mesh vertex samples
 * the Phase 2 profile evaluator, preserving its exact authored-segment
 * distance interpolation and spatial corner blending.
 */
export const createRiverWaterSurfaceGeometry=(geometry:RiverGeneratedGeometry,maxTriangleEdge=2):RiverWaterSurfaceGeometry=>{
 const geometryValidation=validateGeneratedRiverGeometry(geometry);
 if(!geometryValidation.valid)throw new Error("Invalid Phase 1 river geometry: "+geometryValidation.errors.join("; "));
 if(!finite(maxTriangleEdge)||maxTriangleEdge<=0)throw new Error("maxTriangleEdge must be positive and finite");
 const points=geometry.footprint.map(p=>({x:p.x,z:p.z})),positions:number[]=[];
 const append=(x:number,z:number)=>{
  const profile=sampleRiverLongitudinalProfile(geometry,x,z);
  if(!profile||![profile.waterSurfaceElevation,profile.bedElevation,profile.bedDepth].every(finite))
   throw new Error("River "+geometry.riverId+" has no finite profile at ("+x+", "+z+")");
  if(profile.bedDepth<=0||profile.waterSurfaceElevation<=profile.bedElevation)
   throw new Error("River "+geometry.riverId+" has an invalid water/bed profile at ("+x+", "+z+")");
  const index=positions.length/3;positions.push(x,profile.waterSurfaceElevation,z);return index;
 };
 for(const p of points)append(p.x,p.z);
 let triangles=triangulate(points);
 let largest=0;
 for(let i=0;i<triangles.length;i+=3){
  const a=points[triangles[i]!]!,b=points[triangles[i+1]!]!,c=points[triangles[i+2]!]!;
  largest=Math.max(largest,distance(a,b),distance(b,c),distance(c,a));
 }
 const levels=largest<=maxTriangleEdge?0:Math.ceil(Math.log2(largest/maxTriangleEdge));
 if(levels>12)throw new Error("River "+geometry.riverId+" water-surface refinement requires "+levels+" levels");
 const cache=new Map<string,number>();
 const midpoint=(a:number,b:number)=>{
  const key=a<b?a+":"+b:b+":"+a,old=cache.get(key);if(old!==undefined)return old;
  const i=append((positions[a*3]!+positions[b*3]!)/2,(positions[a*3+2]!+positions[b*3+2]!)/2);
  cache.set(key,i);return i;
 };
 for(let level=0;level<levels;level++){
  cache.clear();const next:number[]=[];
  for(let i=0;i<triangles.length;i+=3){
   const a=triangles[i]!,b=triangles[i+1]!,c=triangles[i+2]!;
   const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
   next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  }
  triangles=next;
  if(positions.length/3>1_000_000)throw new Error("River "+geometry.riverId+" water surface exceeds one million vertices");
 }
 // Footprint ear-clipping is CCW in X/Z; reverse faces for +Y normals.
 const indices:number[]=[];
 for(let i=0;i<triangles.length;i+=3)indices.push(triangles[i]!,triangles[i+2]!,triangles[i+1]!);
 const normals:number[]=[],normalStep=.25;
 const elevationAt=(x:number,z:number)=>{
  const profile=sampleRiverLongitudinalProfile(geometry,x,z);
  if(!profile||!finite(profile.waterSurfaceElevation))
   throw new Error("River "+geometry.riverId+" cannot evaluate a normal around ("+x+", "+z+")");
  return profile.waterSurfaceElevation;
 };
 for(let i=0;i<positions.length;i+=3){
  const x=positions[i]!,z=positions[i+2]!;
  const dx=(elevationAt(x+normalStep,z)-elevationAt(x-normalStep,z))/(2*normalStep);
  const dz=(elevationAt(x,z+normalStep)-elevationAt(x,z-normalStep))/(2*normalStep);
  const length=Math.hypot(dx,1,dz);
  normals.push(-dx/length,1/length,-dz/length);
 }
 const result={positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint32Array(indices),maxTriangleEdge,vertexCount:positions.length/3,triangleCount:indices.length/3};
 const validation=validateRiverWaterSurfaceGeometry(geometry,result);
 if(!validation.valid)throw new Error("Invalid river water surface for "+geometry.riverId+": "+validation.errors.join("; "));
 return result;
};
export const validateRiverWaterSurfaceGeometry=(river:RiverGeneratedGeometry,data:RiverWaterSurfaceGeometry):RiverWaterSurfaceValidation=>{
 const errors:string[]=[];
 if(!(data.positions instanceof Float32Array)||data.positions.length%3!==0)return{valid:false,errors:["positions must be interleaved Float32 XYZ"]};
 if(!(data.normals instanceof Float32Array)||data.normals.length!==data.positions.length)
  return{valid:false,errors:["normals must be a Float32 XYZ array matching positions"]};
 if(!(data.indices instanceof Uint32Array)||data.indices.length%3!==0)return{valid:false,errors:["indices must be a triangle-list Uint32Array"]};
 if(!finite(data.maxTriangleEdge)||data.maxTriangleEdge<=0)errors.push("maxTriangleEdge must be positive and finite");
 if(data.vertexCount!==data.positions.length/3)errors.push("vertexCount does not match positions");
 if(data.triangleCount!==data.indices.length/3)errors.push("triangleCount does not match indices");
 for(let i=0;i<data.positions.length;i+=3){
  const x=data.positions[i]!,y=data.positions[i+1]!,z=data.positions[i+2]!;
  const nx=data.normals[i]!,ny=data.normals[i+1]!,nz=data.normals[i+2]!;
  if(![x,y,z,nx,ny,nz].every(finite)){errors.push("vertex "+i/3+" has non-finite position or normal");continue;}
  const normalLength=Math.hypot(nx,ny,nz);
  if(Math.abs(normalLength-1)>1e-3||ny<=0)errors.push("vertex "+i/3+" has a non-unit or non-upward analytic normal");
  const profile=sampleRiverLongitudinalProfile(river,x,z);
  if(!profile)errors.push("vertex "+i/3+" has no authoritative longitudinal profile");
  else{
   if(Math.abs(y-profile.waterSurfaceElevation)>1e-4)
    errors.push("vertex "+i/3+" does not match the authoritative water-surface elevation");
   if(!(y>profile.bedElevation))
    errors.push("vertex "+i/3+" is not above the authoritative bed profile");
  }
 }
 let triangleArea=0;const seenTriangles=new Set<string>();
 for(let i=0;i<data.indices.length;i+=3){
  const ia=data.indices[i]!,ib=data.indices[i+1]!,ic=data.indices[i+2]!;
  if(ia>=data.vertexCount||ib>=data.vertexCount||ic>=data.vertexCount){errors.push("triangle "+i/3+" has an out-of-range index");continue;}
  const a={x:data.positions[ia*3]!,y:data.positions[ia*3+1]!,z:data.positions[ia*3+2]!};
  const b={x:data.positions[ib*3]!,y:data.positions[ib*3+1]!,z:data.positions[ib*3+2]!};
  const c={x:data.positions[ic*3]!,y:data.positions[ic*3+1]!,z:data.positions[ic*3+2]!};
  const signedArea=orient(a,b,c),triangleKey=[ia,ib,ic].sort((x,y)=>x-y).join(":");
  if(seenTriangles.has(triangleKey))errors.push("triangle "+i/3+" duplicates an existing face");
  seenTriangles.add(triangleKey);triangleArea+=Math.abs(signedArea)/2;
  if(signedArea>=-EPS)errors.push("triangle "+i/3+" is degenerate or has inverted X/Z winding");
  const ab=distance(a,b),bc=distance(b,c),ca=distance(c,a);
  if(Math.max(ab,bc,ca)>data.maxTriangleEdge+1e-4)errors.push("triangle "+i/3+" exceeds maxTriangleEdge");
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(![nx,ny,nz].every(finite)||Math.hypot(nx,ny,nz)<=EPS||ny<=EPS)errors.push("triangle "+i/3+" has a degenerate or non-upward normal");
 }
 const polygonArea=Math.abs(river.footprint.reduce((sum,p,i)=>{
  const next=river.footprint[(i+1)%river.footprint.length]!;
  return sum+p.x*next.z-next.x*p.z;
 },0)/2);
 if(Math.abs(triangleArea-polygonArea)>Math.max(1e-4,polygonArea*1e-6))
  errors.push("triangle faces do not partition the complete water footprint area");
 return{valid:errors.length===0,errors:[...new Set(errors)]};
};
