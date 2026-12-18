import {generateRiverGeometry,validateRiverDefinition,validateRiverGeometryConfig} from "./water-river-geometry.ts";
import {sampleRiverLongitudinalProfile} from "./water-river-terrain.ts";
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
 * River authoring data for Phase 1. The authored control-point polyline is the
 * authoritative centreline; profiles use exact authored segment lengths.
 */
export type RiverDefinition={
 id:string;kind:"river"|"stream";centerline:RiverControlPoint[];
 /** Horizontal bank shoulder width on each side of the wetted channel. */
 bankWidth:number;
 /** Horizontal transition from the outer bank to untouched terrain. */
 bankTransitionWidth:number;
 /** Maximum permitted horizontal terrain-gradient magnitude across the bank shoulder and outer bank transition (not the longitudinal channel-bed grade). */
 maxBankSlope:number;
};
/** Numerical controls for polyline tessellation and bounded corner joins. */
export type RiverGeometryConfig={
 /** Optional minimum bend radius used for warnings; final geometry validation remains authoritative. */
 minimumBendRadius?:number;
 /** Maximum spacing between generated stations along authored straight segments. */
 maxSampleSpacing?:number;
 /** Safety margin used by the non-authoritative bend-radius warning. */
 bendRadiusSafetyMargin?:number;
 /** Maximum inner-corner miter length as a multiple of local half-width. */
 maxMiterRatio?:number;
 /** Hard upper bound on generated centreline stations. */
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
const EPS=1e-8,finite=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n);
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
/** Deterministic Phase 4.1 output; geometry/rendering stages may consume this without re-solving topology. */
export type RiverLakeJunctionDescriptor={
 connectionId:string;riverId:string;lakeBodyId:string;riverEndpoint:"start"|"end";
 riverTerminalCenter:WaterPoint;riverTerminalCrossSection:[WaterPoint,WaterPoint];riverInteriorDirection:WaterPoint;
 shorelineIntersections:[WaterPoint,WaterPoint];shorelineBoundaryEdgeIndices:number[];shorelineAnchor:WaterPoint;
 waterSurfaceElevation:number;lakeSurfaceElevation:number;surfaceElevationError:number;
 riverBedElevation:number;lakeBedElevation:number;bedElevationDifference:number;
 approachGrade:number;positionTolerance:number;
};
export const RIVER_LAKE_SURFACE_ELEVATION_TOLERANCE=1e-4;
export const RIVER_LAKE_MAX_APPROACH_GRADE=0.01;
export const RIVER_LAKE_MAX_BED_TRANSITION_GRADE=0.25;
const JUNCTION_POINT_EPS=1e-7;
const cross2=(a:WaterPoint,b:WaterPoint)=>a.x*b.z-a.z*b.x;
const subtract2=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x-b.x,z:a.z-b.z});
const length2=(a:WaterPoint,b:WaterPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const terminalShoreIntersections=(a:WaterPoint,b:WaterPoint,polygon:readonly WaterPoint[])=>{
 const r=subtract2(b,a),lengthSquared=r.x*r.x+r.z*r.z;
 const overlaps:{lo:number;hi:number;edge:number}[]=[],crossings:{point:WaterPoint;t:number}[]=[];
 if(lengthSquared<=EPS*EPS)return{hits:[] as {point:WaterPoint;t:number}[],edgeIndices:[] as number[]};
 for(let i=0;i<polygon.length;i++){
  const c=polygon[i]!,d=polygon[(i+1)%polygon.length]!,edge=subtract2(d,c),den=cross2(r,edge),ca=subtract2(c,a);
  if(Math.abs(den)<=EPS){
   if(Math.abs(cross2(ca,r))<=EPS){
    const tc=(ca.x*r.x+ca.z*r.z)/lengthSquared,dc=subtract2(d,a),td=(dc.x*r.x+dc.z*r.z)/lengthSquared;
    const lo=Math.max(0,Math.min(tc,td)),hi=Math.min(1,Math.max(tc,td));
    if(hi-lo>JUNCTION_POINT_EPS)overlaps.push({lo,hi,edge:i});
   }
   continue;
  }
  const t=cross2(ca,edge)/den,u=cross2(ca,r)/den;
  if(t>=-JUNCTION_POINT_EPS&&t<=1+JUNCTION_POINT_EPS&&u>=-JUNCTION_POINT_EPS&&u<=1+JUNCTION_POINT_EPS){
   const clamped=Math.max(0,Math.min(1,t));
   crossings.push({t:clamped,point:{x:a.x+r.x*clamped,z:a.z+r.z*clamped}});
  }
 }
 overlaps.sort((x,y)=>x.lo-y.lo||x.hi-y.hi);
 const merged:{lo:number;hi:number}[]=[];
 for(const span of overlaps){
  const last=merged[merged.length-1];
  if(last&&span.lo<=last.hi+JUNCTION_POINT_EPS)last.hi=Math.max(last.hi,span.hi);
  else merged.push({lo:span.lo,hi:span.hi});
 }
 const hits:{point:WaterPoint;t:number}[]=[];
 const addHit=(t:number)=>{
  const clamped=Math.max(0,Math.min(1,t)),point={x:a.x+r.x*clamped,z:a.z+r.z*clamped};
  if(!hits.some(hit=>length2(hit.point,point)<=JUNCTION_POINT_EPS))hits.push({point,t:clamped});
 };
 for(const span of merged){addHit(span.lo);addHit(span.hi);}
 for(const hit of crossings)if(!merged.some(span=>hit.t>=span.lo-JUNCTION_POINT_EPS&&hit.t<=span.hi+JUNCTION_POINT_EPS))addHit(hit.t);
 hits.sort((x,y)=>x.t-y.t);
 return{hits,edgeIndices:[...new Set(overlaps.map(span=>span.edge))].sort((x,y)=>x-y)};
};
type ConnectionValidation={errors:string[];descriptors:RiverLakeJunctionDescriptor[]};
const validateRiverLakeConnections=(config:Partial<WaterSystemConfig>,bodies:WaterBodyDefinition[],rivers:RiverDefinition[]):ConnectionValidation=>{
 const errors:string[]=[],descriptors:RiverLakeJunctionDescriptor[]=[];
 if(config.riverLakeConnections===undefined)return{errors,descriptors};
 if(!Array.isArray(config.riverLakeConnections))return{errors:["water.riverLakeConnections must be an array"],descriptors};
 const connectionIds=new Set<string>(),usedEndpoints=new Set<string>(),usedLakes=new Set<string>();
 const bodyById=new Map(bodies.filter(b=>b&&typeof b.id==="string").map(b=>[b.id,b] as const));
 const riverById=new Map(rivers.filter(r=>r&&typeof r.id==="string").map(r=>[r.id,r] as const));
 const validRiverIds=new Set(rivers.filter(r=>r&&typeof r.id==="string"&&validateRiverDefinition(r).length===0).map(r=>r.id));
 for(let i=0;i<config.riverLakeConnections.length;i++){
  const c=config.riverLakeConnections[i] as RiverLakeConnection,p="water.riverLakeConnections["+i+"]";
  if(!c||typeof c!=="object"||Array.isArray(c)){errors.push(p+" must be an object");continue;}
  let canBuild=true;
  if(typeof c.id!=="string"||!c.id.trim()){errors.push(p+".id must be a non-empty string");canBuild=false;}
  else if(connectionIds.has(c.id)){errors.push(p+".id must be unique");canBuild=false;}else connectionIds.add(c.id);
  const river=typeof c.riverId==="string"?riverById.get(c.riverId):undefined;
  if(!river){errors.push(p+".riverId references missing river "+String(c.riverId));canBuild=false;}
  else if(!validRiverIds.has(river.id)){errors.push(p+".riverId references an invalid river definition");canBuild=false;}
  const lake=typeof c.lakeBodyId==="string"?bodyById.get(c.lakeBodyId):undefined;
  if(!lake){errors.push(p+".lakeBodyId references missing water body "+String(c.lakeBodyId));canBuild=false;}
  else if(lake.kind!=="lake"){errors.push(p+".lakeBodyId must reference a body whose kind is lake");canBuild=false;}
  if(c.riverEndpoint!=="start"&&c.riverEndpoint!=="end"){errors.push(p+".riverEndpoint must be start or end");canBuild=false;}
  if(!c.lakeBoundaryPoint||!finite(c.lakeBoundaryPoint.x)||!finite(c.lakeBoundaryPoint.z)){errors.push(p+".lakeBoundaryPoint must contain finite x and z");canBuild=false;}
  if(!finite(c.positionTolerance)||c.positionTolerance<=0){errors.push(p+".positionTolerance must be positive and finite");canBuild=false;}
  if(river&&(c.riverEndpoint==="start"||c.riverEndpoint==="end")){
   const endpointKey=river.id+":"+c.riverEndpoint;
   if(usedEndpoints.has(endpointKey)){errors.push(p+" reuses river endpoint "+endpointKey);canBuild=false;}else usedEndpoints.add(endpointKey);
  }
  if(lake){
   if(usedLakes.has(lake.id)){errors.push(p+" violates the one-river-inlet-per-lake topology restriction for "+lake.id);canBuild=false;}
   else usedLakes.add(lake.id);
  }
  if(!canBuild||!river||!lake)continue;
  if(lake.boundary?.kind!=="polygon"||!Array.isArray(lake.boundary.points)||polygonErrors(lake.boundary.points,p+".lake boundary").length){errors.push(p+" cannot resolve an invalid lake boundary");continue;}
  const anchorDistance=distanceToBoundary(c.lakeBoundaryPoint,lake.boundary.points);
  if(anchorDistance>c.positionTolerance+JUNCTION_POINT_EPS){errors.push(p+".lakeBoundaryPoint is "+anchorDistance.toFixed(6)+" units from lake boundary, beyond positionTolerance "+c.positionTolerance);continue;}
  if(!finite(lake.surfaceElevation)){errors.push(p+" cannot connect to a lake with non-finite surfaceElevation");continue;}
  if(!finite(lake.bedElevation)){errors.push(p+" requires an explicit finite lake bedElevation to prove a continuous bed transition");continue;}
  let geometry:ReturnType<typeof generateRiverGeometry>;
  try{geometry=generateRiverGeometry(river,config.riverGeometry);}
  catch(error){errors.push(p+" cannot generate terminal cross-section: "+(error instanceof Error?error.message:String(error)));continue;}
  const atStart=c.riverEndpoint==="start",index=atStart?0:geometry.centerline.length-1;
  const station=geometry.centerline[index]!,crossA=geometry.leftBoundary[index]!,crossB=geometry.rightBoundary[index]!;
  const center={x:station.x,z:station.z};
  const endpointBoundaryDistance=distanceToBoundary(center,lake.boundary.points);
  const anchorToEndpoint=length2(c.lakeBoundaryPoint,center);
  if(endpointBoundaryDistance>c.positionTolerance+JUNCTION_POINT_EPS||anchorToEndpoint>c.positionTolerance+JUNCTION_POINT_EPS){errors.push(p+" selected river endpoint and lakeBoundaryPoint must identify the same shoreline location within positionTolerance");continue;}
  const intersection=terminalShoreIntersections(crossA,crossB,lake.boundary.points);
  if(intersection.hits.length!==2){
   errors.push(p+" terminal cross-section must meet the lake shoreline at exactly two unique points (found "+intersection.hits.length+")");continue;
  }
  const tangent=station.tangent,shoreCenter={x:(intersection.hits[0]!.point.x+intersection.hits[1]!.point.x)/2,z:(intersection.hits[0]!.point.z+intersection.hits[1]!.point.z)/2};
  const probe=Math.min(0.01,Math.max(1e-6,c.positionTolerance*0.1));
  const intoRiver={x:shoreCenter.x+(atStart?tangent.x:-tangent.x)*probe,z:shoreCenter.z+(atStart?tangent.z:-tangent.z)*probe};
  const intoLake={x:shoreCenter.x+(atStart?-tangent.x:tangent.x)*probe,z:shoreCenter.z+(atStart?-tangent.z:tangent.z)*probe};
  if(pointInPolygon(intoRiver,lake.boundary.points)||!pointInPolygon(intoLake,lake.boundary.points)){
   errors.push(p+" has ambiguous shoreline orientation: river interior must be outside the lake and the opposite side must be inside");continue;
  }
  const profile=sampleRiverLongitudinalProfile(geometry,center.x,center.z);
  if(!profile||!finite(profile.waterSurfaceElevation)||!finite(profile.bedElevation)||!finite(profile.width)){
   errors.push(p+" has no finite authoritative river profile at its mouth");continue;
  }
  const surfaceError=Math.abs(profile.waterSurfaceElevation-lake.surfaceElevation);
  if(surfaceError>RIVER_LAKE_SURFACE_ELEVATION_TOLERANCE){
   errors.push(p+" river mouth water elevation differs from lake surfaceElevation by "+surfaceError.toFixed(6)+" (maximum "+RIVER_LAKE_SURFACE_ELEVATION_TOLERANCE+")");continue;
  }
  const controls=river.centerline,first=atStart?controls[0]!:controls[controls.length-1]!,adjacent=atStart?controls[1]!:controls[controls.length-2]!;
  const approachLength=length2(first,adjacent),approachGrade=Math.abs(first.waterSurfaceElevation-adjacent.waterSurfaceElevation)/approachLength;
  if(!finite(approachGrade)||approachGrade>RIVER_LAKE_MAX_APPROACH_GRADE+EPS){
   errors.push(p+" final river approach grade "+approachGrade.toFixed(6)+" exceeds "+RIVER_LAKE_MAX_APPROACH_GRADE+" (1% maximum)");continue;
  }
  const bedDifference=Math.abs(profile.bedElevation-lake.bedElevation),bedGrade=bedDifference/(profile.width/2);
  if(!finite(bedGrade)||bedGrade>RIVER_LAKE_MAX_BED_TRANSITION_GRADE+EPS){
   errors.push(p+" river-to-lake bed transition grade "+bedGrade.toFixed(6)+" exceeds "+RIVER_LAKE_MAX_BED_TRANSITION_GRADE+" (25% maximum across half the wetted width)");continue;
  }
  descriptors.push({
   connectionId:c.id,riverId:river.id,lakeBodyId:lake.id,riverEndpoint:c.riverEndpoint,
   riverTerminalCenter:center,riverTerminalCrossSection:[crossA,crossB],riverInteriorDirection:{x:atStart?tangent.x:-tangent.x,z:atStart?tangent.z:-tangent.z},
   shorelineIntersections:[intersection.hits[0]!.point,intersection.hits[1]!.point],shorelineBoundaryEdgeIndices:intersection.edgeIndices,shorelineAnchor:{x:c.lakeBoundaryPoint.x,z:c.lakeBoundaryPoint.z},
   waterSurfaceElevation:profile.waterSurfaceElevation,lakeSurfaceElevation:lake.surfaceElevation,surfaceElevationError:surfaceError,
   riverBedElevation:profile.bedElevation,lakeBedElevation:lake.bedElevation,bedElevationDifference:bedDifference,
   approachGrade,positionTolerance:c.positionTolerance
  });
 }
 descriptors.sort((a,b)=>a.connectionId.localeCompare(b.connectionId));
 return{errors,descriptors};
};
export const createRiverLakeJunctionDescriptors=(config:WaterSystemConfig):RiverLakeJunctionDescriptor[]=>{
 const errors=validateWaterSystemConfig(config);
 if(errors.length)throw new Error("Invalid water configuration:\n- "+errors.join("\n- "));
 return validateRiverLakeConnections(config,config.bodies,config.rivers??[]).descriptors;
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
 errors.push(...validateRiverLakeConnections(config,bodies,rivers).errors);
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
