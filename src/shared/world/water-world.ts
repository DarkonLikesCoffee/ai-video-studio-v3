import {validateRiverDefinition,validateRiverGeometryConfig} from "./water-river-geometry.ts";
import type {EnvironmentBounds} from "./environment-world.ts";

export type WaterBodyKind="ocean"|"sea"|"lake"|"pond"|"river"|"stream"|"rapid"|"wetland"|"swamp"|"marsh"|"estuary"|"delta";
export type WaterFlowRegime="still"|"flowing"|"tidal"|"seasonal";
export type WaterPoint={x:number;z:number};
export type WaterBoundary={kind:"polygon";points:WaterPoint[]};
export type WaterHydrology={regime:WaterFlowRegime;flowDirection?:[number,number];sourceElevation?:number;outletElevation?:number;connections?:string[]};
/** bedElevation is an absolute world-space elevation, not a depth or terrain offset. */
export type WaterBodyDefinition={id:string;kind:WaterBodyKind;boundary:WaterBoundary;surfaceElevation:number;bedElevation?:number;depthOffset?:number;hydrology?:WaterHydrology};
/**
 * A river control point in world-space X/Z coordinates.
 * width is the wetted water-surface width (not the full bank-to-bank corridor).
 * bedDepth is a positive vertical distance below waterSurfaceElevation.
 */
export type RiverControlPoint={
 x:number;z:number;waterSurfaceElevation:number;width:number;bedDepth:number;
};
/**
 * Declarative river input only. Geometry generation is intentionally not part
 * of this contract phase. Control-point values are interpolated by arc length.
 */
export type RiverDefinition={
 id:string;kind:"river"|"stream";centerline:RiverControlPoint[];
 /** Horizontal bank shoulder width on each side of the wetted channel. */
 bankWidth:number;
 /** Horizontal transition from the outer bank to untouched terrain. */
 bankTransitionWidth:number;
 /** Maximum permitted absolute terrain slope across the bank transition. */
 maxBankSlope:number;
};
/** Numerical controls for the future sampled-centreline and offset pipeline. */
export type RiverGeometryConfig={
 /** Optional authored minimum radius; never substitutes for final geometry validation. */
 minimumBendRadius?:number;
 /** Candidate sampling interval; final sampling is also error/curvature adaptive. */
 maxSampleSpacing?:number;
 /** Maximum permitted world-space approximation error for generated geometry. */
 maxApproximationError?:number;
 /** Maximum miter length as a multiple of local half-width. */
 maxMiterRatio?:number;
 /** Safety margin added to the conservative initial bend-radius estimate. */
 bendRadiusSafetyMargin?:number;
 /** Hard upper bound preventing unbounded adaptive subdivision. */
 maxSamples?:number;
};
/**
 * A single river entering a lake. The selected river endpoint must meet the
 * named lake boundary at lakeBoundaryPoint; the junction generator owns the
 * shared transition patch and exact shared boundary vertices.
 */
export type RiverLakeConnection={
 id:string;riverId:string;lakeBodyId:string;
 riverEndpoint:"start"|"end";lakeBoundaryPoint:WaterPoint;
 /** Maximum permitted endpoint-to-shoreline positional mismatch in world units. */
 positionTolerance:number;
};
/** Spatial query result contract; elevations are absolute world-space Y values. */
export type RiverPointSample={
 riverId:string;kind:"river"|"stream";zone:"channel"|"bank"|"transition";
 distanceAlongCenterline:number;waterSurfaceElevation:number;bedElevation:number;
 terrainElevation:number;waterDepth:number;width:number;
 /** Positive inside the wetted channel, zero at the water edge, negative outside. */
 signedWaterDistance:number;
 /** Positive on the channel side of the outer bank, zero at the outer bank, negative beyond it. */
 signedOuterBankDistance:number;
 /** Positive inside the complete terrain-transition envelope, zero at its outer end, negative beyond it. */
 signedTransitionEndDistance:number;
};
/**
 * Future shared query surface. sampleAt returns undefined outside the complete
 * channel + bank + transition envelope. Water-only elevation queries return
 * undefined outside the wetted channel.
 */
export type RiverWorldFields={
 rivers:readonly RiverDefinition[];
 riverAt:(x:number,z:number)=>RiverDefinition|undefined;
 sampleAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>RiverPointSample|undefined;
 isWaterAt:(x:number,z:number)=>boolean;
 isRiverBankAt:(x:number,z:number)=>boolean;
 isRiverTransitionAt:(x:number,z:number)=>boolean;
 surfaceElevationAt:(x:number,z:number)=>number|undefined;
 bedElevationAt:(x:number,z:number)=>number|undefined;
 signedWaterDistanceAt:(x:number,z:number)=>number;
 signedOuterBankDistanceAt:(x:number,z:number)=>number;
 signedTransitionEndDistanceAt:(x:number,z:number)=>number;
};
export type WaterSystemConfig={
 bodies:WaterBodyDefinition[];
 shorelineBand?:number;
 /** Optional river declarations; omitted legacy configs retain existing semantics. */
 rivers?:RiverDefinition[];
 /** Explicit river-to-lake topology; no implicit polygon overlap is a connection. */
 riverLakeConnections?:RiverLakeConnection[];
 riverGeometry?:RiverGeometryConfig;
};
export type WaterPointSample={
 bodyId:string;kind:WaterBodyKind;surfaceElevation:number;terrainElevation:number;
 configuredBedElevation:number|undefined;effectiveBedElevation:number;waterDepth:number;
 /** @deprecated Use waterDepth; retained for existing callers. */ depth:number;
 signedShoreDistance:number;isWater:boolean;isShoreline:boolean;isSubmerged:boolean;
};
const EPS=1e-8,finite=(n:number)=>typeof n==="number"&&Number.isFinite(n);
const orient=(a:WaterPoint,b:WaterPoint,c:WaterPoint)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const onSegment=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>Math.abs(orient(a,b,p))<EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.z>=Math.min(a.z,b.z)-EPS&&p.z<=Math.max(a.z,b.z)+EPS;
const segmentsIntersect=(a:WaterPoint,b:WaterPoint,c:WaterPoint,d:WaterPoint)=>{
 const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
 if(((o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS))&&((o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS)))return true;
 return (Math.abs(o1)<EPS&&onSegment(c,a,b))||(Math.abs(o2)<EPS&&onSegment(d,a,b))||(Math.abs(o3)<EPS&&onSegment(a,c,d))||(Math.abs(o4)<EPS&&onSegment(b,c,d));
};
const pointOnBoundary=(p:WaterPoint,pts:WaterPoint[])=>pts.some((a,i)=>onSegment(p,a,pts[(i+1)%pts.length]!));
const pointInPolygon=(p:WaterPoint,pts:WaterPoint[])=>{
 if(pointOnBoundary(p,pts))return true;
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i]!,b=pts[j]!;if(((a.z>p.z)!==(b.z>p.z))&&(p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x))inside=!inside;}
 return inside;
};
const distanceToSegment=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>{
 const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l===0?0:Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l));
 return Math.hypot(p.x-(a.x+t*dx),p.z-(a.z+t*dz));
};
const distanceToBoundary=(p:WaterPoint,pts:WaterPoint[])=>{let d=Infinity;for(let i=0;i<pts.length;i++)d=Math.min(d,distanceToSegment(p,pts[i]!,pts[(i+1)%pts.length]!));return d;};
const polygonArea=(pts:WaterPoint[])=>pts.reduce((s,p,i)=>{const n=pts[(i+1)%pts.length]!;return s+p.x*n.z-n.x*p.z;},0)/2;
const polygonErrors=(pts:WaterPoint[],path:string)=>{
 const errors:string[]=[];
 if(pts.length<3)return [path+" requires at least three vertices"];
 if(pts.some(p=>!p||!finite(p.x)||!finite(p.z)))return [path+" vertices must contain finite x and z"];
 if(new Set(pts.map(p=>p.x+","+p.z)).size!==pts.length)errors.push(path+" must not repeat vertices");
 for(let i=0;i<pts.length;i++){
  const a=pts[i]!,b=pts[(i+1)%pts.length]!;
  if(Math.hypot(a.x-b.x,a.z-b.z)<EPS)errors.push(path+" has a zero-length edge at "+i);
  if(Math.abs(orient(pts[(i-1+pts.length)%pts.length]!,a,b))<EPS&&
     ((a.x-pts[(i-1+pts.length)%pts.length]!.x)*(b.x-a.x)+(a.z-pts[(i-1+pts.length)%pts.length]!.z)*(b.z-a.z))< -EPS)
    errors.push(path+" has a 180-degree reversal at "+i);
  for(let j=i+1;j<pts.length;j++){
   if(j===i||(j+1)%pts.length===i||(i+1)%pts.length===j)continue;
   if(segmentsIntersect(a,b,pts[j]!,pts[(j+1)%pts.length]!))errors.push(path+" self-intersects at edges "+i+" and "+j);
  }
 }
 if(Math.abs(polygonArea(pts))<EPS)errors.push(path+" must have non-zero area");
 return [...new Set(errors)];
};
export const validateWaterSystemConfig=(value:unknown):string[]=>{
 const errors:string[]=[];
 if(!value||typeof value!=="object"||Array.isArray(value))return ["water config must be an object"];
 const config=value as Partial<WaterSystemConfig>;
 if(!Array.isArray(config.bodies))errors.push("water.bodies must be an array");
 const bodies=Array.isArray(config.bodies)?config.bodies:[],ids=new Set<string>(),bodyIds=new Set<string>();
 const kinds:WaterBodyKind[]=["ocean","sea","lake","pond","river","stream","rapid","wetland","swamp","marsh","estuary","delta"];
 bodies.forEach((b,i)=>{
  const p="water.bodies["+i+"]";
  if(!b||typeof b!=="object"){errors.push(p+" must be an object");return;}
  if(typeof b.id!=="string"||!b.id.trim())errors.push(p+".id must be a non-empty string");
  else if(ids.has(b.id))errors.push(p+".id must be unique");else {ids.add(b.id);bodyIds.add(b.id);}
  if(!kinds.includes(b.kind))errors.push(p+".kind is unsupported");
  if(!finite(b.surfaceElevation))errors.push(p+".surfaceElevation must be finite");
  if(b.bedElevation!==undefined&&!finite(b.bedElevation))errors.push(p+".bedElevation must be finite");
  if(b.depthOffset!==undefined&&(!finite(b.depthOffset)||b.depthOffset<0))errors.push(p+".depthOffset must be finite and non-negative");
  if(b.bedElevation!==undefined&&finite(b.bedElevation)&&finite(b.surfaceElevation)&&b.bedElevation>=b.surfaceElevation)errors.push(p+".bedElevation must be below surfaceElevation");
  if(b.boundary?.kind!=="polygon"||!Array.isArray(b.boundary.points))errors.push(p+".boundary must be a polygon with points");
  else errors.push(...polygonErrors(b.boundary.points,p+".boundary"));
  if(b.hydrology){
   if(!["still","flowing","tidal","seasonal"].includes(b.hydrology.regime))errors.push(p+".hydrology.regime is unsupported");
   const d=b.hydrology.flowDirection;
   if(d&&(!Array.isArray(d)||d.length!==2||!d.every(finite)||Math.hypot(...d)<EPS))errors.push(p+".hydrology.flowDirection must be a non-zero finite [x,z] vector");
   for(const f of ["sourceElevation","outletElevation"] as const)if(b.hydrology[f]!==undefined&&!finite(b.hydrology[f]!))errors.push(p+".hydrology."+f+" must be finite");
   if(b.hydrology.connections&&(!Array.isArray(b.hydrology.connections)||b.hydrology.connections.some(id=>typeof id!=="string"||!id.trim())))errors.push(p+".hydrology.connections must contain non-empty body IDs");
  }
 });
 if(config.shorelineBand!==undefined&&(!finite(config.shorelineBand)||config.shorelineBand<0))errors.push("water.shorelineBand must be finite and non-negative");
 if(config.rivers!==undefined&&!Array.isArray(config.rivers))errors.push("water.rivers must be an array");
 const rivers=Array.isArray(config.rivers)?config.rivers:[];
 rivers.forEach((river,i)=>{
  errors.push(...validateRiverDefinition(river,"water.rivers["+i+"]"));
  if(river&&typeof river==="object"&&typeof river.id==="string"&&river.id.trim()){
   if(ids.has(river.id))errors.push("water.rivers["+i+"].id must be unique across water bodies and rivers");
   else ids.add(river.id);
  }
 });
 if(config.riverGeometry!==undefined)errors.push(...validateRiverGeometryConfig(config.riverGeometry));
 for(const b of bodies)if(b?.hydrology?.connections)for(const id of b.hydrology.connections)if(!bodyIds.has(id))errors.push("water body "+b.id+" connects to unknown body "+id);
 return errors;
};
export const assertWaterSystemConfigValid=(config:WaterSystemConfig):void=>{const e=validateWaterSystemConfig(config);if(e.length)throw new Error("Invalid water configuration:\n- "+e.join("\n- "));};

/** Finds the boundary of the union, excluding overlapped and shared interior edges. */
const exposedUnionEdges=(bodies:readonly WaterBodyDefinition[])=>{
 const edges:{a:WaterPoint;b:WaterPoint}[]=[];
 for(const body of bodies){
  const pts=body.boundary.points;
  for(let i=0;i<pts.length;i++){
   const a=pts[i]!,b=pts[(i+1)%pts.length]!,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   const cuts=[0,1];
   for(const other of bodies)if(other.id!==body.id){
    const q=other.boundary.points;
    for(let j=0;j<q.length;j++){
     const c=q[j]!,d=q[(j+1)%q.length]!;
     const den=dx*(d.z-c.z)-dz*(d.x-c.x);
     if(Math.abs(den)<EPS)continue;
     const t=((c.x-a.x)*(d.z-c.z)-(c.z-a.z)*(d.x-c.x))/den;
     const u=((c.x-a.x)*dz-(c.z-a.z)*dx)/den;
     if(t>EPS&&t<1-EPS&&u>=-EPS&&u<=1+EPS)cuts.push(t);
    }
   }
   cuts.sort((x,y)=>x-y);
   for(let k=0;k<cuts.length-1;k++){
    const t0=cuts[k]!,t1=cuts[k+1]!;
    if(t1-t0<EPS)continue;
    const mid=(t0+t1)/2,mx=a.x+dx*mid,mz=a.z+dz*mid;
    const nx=-dz/len,nz=dx/len,probe=Math.max(1e-6,len*1e-7);
    const left=bodies.some(v=>pointInPolygon({x:mx+nx*probe,z:mz+nz*probe},v.boundary.points));
    const right=bodies.some(v=>pointInPolygon({x:mx-nx*probe,z:mz-nz*probe},v.boundary.points));
    if(left!==right)edges.push({a:{x:a.x+dx*t0,z:a.z+dz*t0},b:{x:a.x+dx*t1,z:a.z+dz*t1}});
   }
  }
 }
 return edges;
};
export type WaterWorldFields={
 bodies:readonly WaterBodyDefinition[];bodyAt:(x:number,z:number)=>WaterBodyDefinition|undefined;
 sampleAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>WaterPointSample|undefined;
 isWaterAt:(x:number,z:number)=>boolean;surfaceElevationAt:(x:number,z:number)=>number|undefined;
 depthAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>number;
 shorelineDistanceAt:(x:number,z:number)=>number;signedShoreDistanceAt:(x:number,z:number)=>number;
 isShorelineAt:(x:number,z:number,band?:number)=>boolean;
 isSubmergedAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>boolean;
 isInsideWaterBounds:(x:number,z:number)=>boolean;bounds:EnvironmentBounds|undefined;
};
export const createWaterWorldFields=(config:WaterSystemConfig):WaterWorldFields=>{
 assertWaterSystemConfigValid(config);
 const bodies=[...config.bodies].sort((a,b)=>a.id.localeCompare(b.id));
 const bb=bodies.map(body=>{const xs=body.boundary.points.map(p=>p.x),zs=body.boundary.points.map(p=>p.z);return{minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};});
 const bounds=bb.length?{minX:Math.min(...bb.map(b=>b.minX)),maxX:Math.max(...bb.map(b=>b.maxX)),minZ:Math.min(...bb.map(b=>b.minZ)),maxZ:Math.max(...bb.map(b=>b.maxZ))}:undefined;
 const edges=exposedUnionEdges(bodies);
 const bodyAt=(x:number,z:number)=>bodies.filter((body,i)=>{const b=bb[i]!;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&pointInPolygon({x,z},body.boundary.points);})
  .sort((a,b)=>b.surfaceElevation-a.surfaceElevation||a.id.localeCompare(b.id))[0];
 const signedShoreDistanceAt=(x:number,z:number)=>{
  if(!edges.length)return -Infinity;
  const p={x,z};let d=Infinity;
  for(const e of edges)d=Math.min(d,distanceToSegment(p,e.a,e.b));
  return bodies.some(b=>pointInPolygon(p,b.boundary.points))?d:-d;
 };
 const shorelineDistanceAt=(x:number,z:number)=>Math.abs(signedShoreDistanceAt(x,z));
 const sampleAt=(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number):WaterPointSample|undefined=>{
  const b=bodyAt(x,z);if(!b)return;
  const terrainElevation=terrainHeightAt(x,z);
  const configuredBedElevation=b.bedElevation;
  const effectiveBedElevation=Math.max(configuredBedElevation??terrainElevation,terrainElevation);
  const waterDepth=Math.max(0,b.surfaceElevation-effectiveBedElevation+(b.depthOffset??0));
  const shore=signedShoreDistanceAt(x,z);
  return{bodyId:b.id,kind:b.kind,surfaceElevation:b.surfaceElevation,terrainElevation,configuredBedElevation,effectiveBedElevation,waterDepth,depth:waterDepth,signedShoreDistance:shore,isWater:true,isShoreline:shore<=(config.shorelineBand??0),isSubmerged:waterDepth>0};
 };
 return{
  bodies,bodyAt,sampleAt,isWaterAt:(x,z)=>Boolean(bodyAt(x,z)),surfaceElevationAt:(x,z)=>bodyAt(x,z)?.surfaceElevation,
  depthAt:(x,z,terrainHeightAt)=>sampleAt(x,z,terrainHeightAt)?.waterDepth??0,
  shorelineDistanceAt,signedShoreDistanceAt,
  isShorelineAt:(x,z,band=config.shorelineBand??0)=>band>0&&shorelineDistanceAt(x,z)<=band,
  isSubmergedAt:(x,z,height)=>{const s=sampleAt(x,z,height);return Boolean(s&&s.waterDepth>0);},
  isInsideWaterBounds:(x,z)=>Boolean(bounds&&x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ),bounds
 };
};

/** Returns a terrain bed profile that slopes from water level at the boundary to configured bed elevation inward. */
export const createWaterTerrainHeightAt=(water:WaterWorldFields,terrainHeightAt:(x:number,z:number)=>number,shorelineTransitionWidth:number)=>{
 if(!finite(shorelineTransitionWidth)||shorelineTransitionWidth<=0)throw new Error("shorelineTransitionWidth must be positive and finite");
 return (x:number,z:number)=>{
  const original=terrainHeightAt(x,z),inside=water.bodyAt(x,z);
  let body=inside,distance=water.signedShoreDistanceAt(x,z);
  if(!body&&distance<0&&Math.abs(distance)<shorelineTransitionWidth){
   let nearest=Infinity;
   for(const candidate of water.bodies){
    const d=distanceToBoundary({x,z},candidate.boundary.points);
    if(d<nearest){nearest=d;body=candidate;}
   }
  }
  if(!body)return original;
  if(distance>=shorelineTransitionWidth)return body.bedElevation??original;
  if(distance>=0){
   const t=Math.max(0,Math.min(1,distance/shorelineTransitionWidth)),s=t*t*(3-2*t);
   const bed=body.bedElevation??original;
   return body.surfaceElevation+(bed-body.surfaceElevation)*s;
  }
  if(-distance>=shorelineTransitionWidth)return original;
  const t=Math.max(0,Math.min(1,-distance/shorelineTransitionWidth)),s=t*t*(3-2*t);
  return body.surfaceElevation+(original-body.surfaceElevation)*s;
 };
};

/** Ear-clips a validated simple polygon into a deterministic still-water surface. */
export const createWaterSurfaceGeometry=(body:WaterBodyDefinition,subdivisionsPerEdge=1)=>{
 const errors=polygonErrors(body.boundary.points,"water boundary");
 if(errors.length)throw new Error("Invalid water boundary: "+errors.join("; "));
 if(!Number.isInteger(subdivisionsPerEdge)||subdivisionsPerEdge<1||subdivisionsPerEdge>128)throw new Error("subdivisionsPerEdge must be an integer from 1 to 128");
 const source=body.boundary.points,pts:WaterPoint[]=[];
 for(let i=0;i<source.length;i++){const a=source[i]!,b=source[(i+1)%source.length]!;pts.push(a);for(let s=1;s<subdivisionsPerEdge;s++){const t=s/subdivisionsPerEdge;pts.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}}
 const ccw=polygonArea(pts)>0,remaining=pts.map((_,i)=>i),triangles:number[]=[];
 const inside=(p:WaterPoint,a:WaterPoint,b:WaterPoint,c:WaterPoint)=>{const v=[orient(a,b,p),orient(b,c,p),orient(c,a,p)];return ccw?v.every(x=>x>=-EPS):v.every(x=>x<=EPS);};
 let guard=remaining.length*remaining.length;
 while(remaining.length>3&&guard-->0){
  let clipped=false;
  for(let k=0;k<remaining.length;k++){
   const a=remaining[(k-1+remaining.length)%remaining.length]!,b=remaining[k]!,c=remaining[(k+1)%remaining.length]!,turn=orient(pts[a]!,pts[b]!,pts[c]!);
   if((ccw&&turn<=EPS)||(!ccw&&turn>=-EPS))continue;
   if(remaining.some(i=>i!==a&&i!==b&&i!==c&&inside(pts[i]!,pts[a]!,pts[b]!,pts[c]!)))continue;
   triangles.push(a,b,c);remaining.splice(k,1);clipped=true;break;
  }
  if(!clipped)throw new Error("Water boundary cannot be triangulated");
 }
 if(remaining.length===3)triangles.push(...remaining);
 const vertices:number[]=[];pts.forEach(p=>vertices.push(p.x,body.surfaceElevation,p.z));
 return{vertices,indices:triangles,center:pts.reduce((s,p)=>({x:s.x+p.x/pts.length,z:s.z+p.z/pts.length}),{x:0,z:0})};
};
