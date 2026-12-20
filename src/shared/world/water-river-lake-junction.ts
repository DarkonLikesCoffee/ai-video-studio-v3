import type {RiverGeneratedGeometry} from "./water-river-geometry.ts";
import {validateGeneratedRiverGeometry} from "./water-river-geometry.ts";
import type {RiverLakeJunctionDescriptor,WaterBodyDefinition,WaterPoint} from "./water-world.ts";

const EPS=1e-8;
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const distance=(a:WaterPoint,b:WaterPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const cross=(a:WaterPoint,b:WaterPoint,c:WaterPoint)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const dot=(a:WaterPoint,b:WaterPoint,c:WaterPoint)=>(b.x-a.x)*(c.x-a.x)+(b.z-a.z)*(c.z-a.z);
const same=(a:WaterPoint,b:WaterPoint)=>a.x===b.x&&a.z===b.z;
const onSegment=(p:WaterPoint,a:WaterPoint,b:WaterPoint,eps=EPS)=>{
 const length=distance(a,b);
 const projection=dot(a,p,b),lengthSquared=length*length;
 return length>EPS&&Math.abs(cross(a,b,p))<=eps*length&&projection>=-eps*length&&projection<=lengthSquared+eps*length;
};
const segmentsIntersect=(a:WaterPoint,b:WaterPoint,c:WaterPoint,d:WaterPoint)=>{
 const ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);
 if(((ab1>EPS&&ab2< -EPS)||(ab1< -EPS&&ab2>EPS))&&((cd1>EPS&&cd2< -EPS)||(cd1< -EPS&&cd2>EPS)))return true;
 return (Math.abs(ab1)<=EPS&&onSegment(c,a,b))||(Math.abs(ab2)<=EPS&&onSegment(d,a,b))||(Math.abs(cd1)<=EPS&&onSegment(a,c,d))||(Math.abs(cd2)<=EPS&&onSegment(b,c,d));
};
const polygonArea=(points:readonly WaterPoint[])=>points.reduce((sum,p,i)=>{const n=points[(i+1)%points.length]!;return sum+p.x*n.z-n.x*p.z;},0)/2;

/** Ear-clip a validated simple polygon into non-overlapping triangles. */
const triangulatePolygon=(points:readonly WaterPoint[]):WaterPoint[][]=>{
 const vertices=points.slice();
 let changed=true;
 while(changed&&vertices.length>3){
  changed=false;
  for(let i=0;i<vertices.length;i++){
   const prev=vertices[(i+vertices.length-1)%vertices.length]!,current=vertices[i]!,next=vertices[(i+1)%vertices.length]!;
   if(Math.abs(cross(prev,current,next))<=EPS&&onSegment(current,prev,next)){
    vertices.splice(i,1);changed=true;break;
   }
  }
 }
 const orientation=Math.sign(polygonArea(vertices));
 if(vertices.length<3||orientation===0)throw new Error("cannot triangulate a degenerate polygon");
 const insideTriangle=(p:WaterPoint,a:WaterPoint,b:WaterPoint,c:WaterPoint)=>{
  return orientation*cross(a,b,p)>=-EPS&&orientation*cross(b,c,p)>=-EPS&&orientation*cross(c,a,p)>=-EPS;
 };
 const indices=vertices.map((_,i)=>i),triangles:WaterPoint[][]=[];
 let guard=indices.length*indices.length;
 while(indices.length>3&&guard-->0){
  let clipped=false;
  for(let i=0;i<indices.length;i++){
   const ia=indices[(i+indices.length-1)%indices.length]!,ib=indices[i]!,ic=indices[(i+1)%indices.length]!;
   const a=vertices[ia]!,b=vertices[ib]!,c=vertices[ic]!;
   if(orientation*cross(a,b,c)<=EPS)continue;
   let containsVertex=false;
   for(const candidate of indices){
    if(candidate===ia||candidate===ib||candidate===ic)continue;
    if(insideTriangle(vertices[candidate]!,a,b,c)){containsVertex=true;break;}
   }
   if(containsVertex)continue;
   triangles.push([a,b,c]);indices.splice(i,1);clipped=true;break;
  }
  if(!clipped)throw new Error("could not triangulate a simple polygon for overlap validation");
 }
 if(indices.length===3)triangles.push(indices.map(i=>vertices[i]!));
 return triangles;
};
const clipAgainstTriangle=(subject:WaterPoint[],triangle:WaterPoint[]):WaterPoint[]=>{
 let output=subject;
 const orientation=Math.sign(cross(triangle[0]!,triangle[1]!,triangle[2]!));
 for(let edge=0;edge<3&&output.length;edge++){
  const a=triangle[edge]!,b=triangle[(edge+1)%3]!,input=output;output=[];
  const side=(p:WaterPoint)=>orientation*cross(a,b,p);
  for(let i=0;i<input.length;i++){
   const current=input[i]!,previous=input[(i+input.length-1)%input.length]!;
   const currentSide=side(current),previousSide=side(previous);
   const currentInside=currentSide>=-EPS,previousInside=previousSide>=-EPS;
   if(currentInside!==previousInside){
    const denominator=previousSide-currentSide;
    if(Math.abs(denominator)>EPS){
     const t=previousSide/denominator;
     output.push({x:previous.x+(current.x-previous.x)*t,z:previous.z+(current.z-previous.z)*t});
    }
   }
   if(currentInside)output.push(current);
  }
 }
 return output;
};
const polygonIntersectionArea=(a:readonly WaterPoint[],b:readonly WaterPoint[])=>{
 const trianglesA=triangulatePolygon(a),trianglesB=triangulatePolygon(b);
 let area=0;
 for(const ta of trianglesA)for(const tb of trianglesB){
  const clipped=clipAgainstTriangle(ta,tb);
  if(clipped.length>=3)area+=Math.abs(polygonArea(clipped));
 }
 return area;
};
const boundaryDistance=(p:WaterPoint,points:readonly WaterPoint[])=>{
 let best=Infinity;
 for(let i=0;i<points.length;i++){
  const a=points[i]!,b=points[(i+1)%points.length]!,dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l));
  best=Math.min(best,Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t));
 }
 return best;
};
export type RiverLakeJunctionVertex={x:number;y:number;z:number;seamT:number};
export type RiverLakeJunctionBoundaryConstraint={
 owner:"river"|"lake";edge:"river-terminal-cap"|"lake-shoreline";
 /** This is the same array object as sharedSeam.vertices; do not copy or re-tessellate it. */
 vertices:RiverLakeJunctionVertex[];
 interiorDirection:WaterPoint;
};
export type RiverLakeJunctionGeometry={
 connectionId:string;riverId:string;lakeBodyId:string;riverEndpoint:"start"|"end";
 /** One authoritative ordered seam, from the Phase 1 left boundary to right boundary. */
 sharedSeam:{vertices:RiverLakeJunctionVertex[];elevation:number;length:number;maxSegmentLength:number};
 riverSide:RiverLakeJunctionBoundaryConstraint;
 lakeSide:RiverLakeJunctionBoundaryConstraint;
 /** The river footprint ends at this seam; the lake polygon owns the region on its inward side. No patch faces are generated. */
 surfacePartition:{riverOwner:"river";lakeOwner:"lake";sharedEdgeOwner:"neither";overlappingFacesGenerated:false};
 validation:RiverLakeJunctionGeometryValidation;
};
export type RiverLakeJunctionGeometryValidation={valid:boolean;errors:string[];vertexCount:number;segmentCount:number;maxObservedSegmentLength:number;};
export type CreateRiverLakeJunctionGeometryInput={
 descriptor:RiverLakeJunctionDescriptor;riverGeometry:RiverGeneratedGeometry;lakeBody:WaterBodyDefinition;
 /** Maximum X/Z length of a seam segment. Existing shoreline vertices are always retained. */
 maxSeamSegmentLength?:number;
};
const descriptorErrors=(d:RiverLakeJunctionDescriptor):string[]=>{
 const errors:string[]=[];
 if(!d||typeof d!=="object")return["descriptor must be an object"];
 for(const k of ["connectionId","riverId","lakeBodyId"] as const)if(typeof d[k]!=="string"||!d[k].trim())errors.push("descriptor."+k+" must be a non-empty string");
 if(d.riverEndpoint!=="start"&&d.riverEndpoint!=="end")errors.push("descriptor.riverEndpoint must be start or end");
 const point=(p:unknown):p is WaterPoint=>Boolean(p&&typeof p==="object"&&finite((p as WaterPoint).x)&&finite((p as WaterPoint).z));
 for(const [name,p] of [["riverTerminalCenter",d.riverTerminalCenter],["riverInteriorDirection",d.riverInteriorDirection],["shorelineAnchor",d.shorelineAnchor]] as const)if(!point(p))errors.push("descriptor."+name+" must contain finite x and z");
 for(const [name,arr] of [["riverTerminalCrossSection",d.riverTerminalCrossSection],["shorelineIntersections",d.shorelineIntersections]] as const){
  if(!Array.isArray(arr)||arr.length!==2||!arr.every(point))errors.push("descriptor."+name+" must contain exactly two finite points");
 }
 if(!Array.isArray(d.shorelineBoundaryEdgeIndices)||!d.shorelineBoundaryEdgeIndices.length||d.shorelineBoundaryEdgeIndices.some(i=>!Number.isInteger(i)||i<0))errors.push("descriptor.shorelineBoundaryEdgeIndices must contain non-negative integer edge indices");
 for(const k of ["waterSurfaceElevation","lakeSurfaceElevation","surfaceElevationError","riverBedElevation","lakeBedElevation","bedElevationDifference","approachGrade","positionTolerance"] as const)if(!finite(d[k]))errors.push("descriptor."+k+" must be finite");
 if(finite(d.waterSurfaceElevation)&&finite(d.lakeSurfaceElevation)&&d.waterSurfaceElevation!==d.lakeSurfaceElevation)errors.push("descriptor river and lake surface elevations must be exactly equal before junction generation");
 if(finite(d.positionTolerance)&&d.positionTolerance<=0)errors.push("descriptor.positionTolerance must be positive");
 if(point(d.riverInteriorDirection)&&Math.abs(Math.hypot(d.riverInteriorDirection.x,d.riverInteriorDirection.z)-1)>1e-6)errors.push("descriptor.riverInteriorDirection must be a unit vector");
 return errors;
};
const edgeIntervals=(a:WaterPoint,b:WaterPoint,poly:readonly WaterPoint[])=>{
 const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz,intervals:{edge:number;lo:number;hi:number}[]=[];
 if(len2<=EPS*EPS)return intervals;
 for(let i=0;i<poly.length;i++){
  const c=poly[i]!,d=poly[(i+1)%poly.length]!;
  if(Math.abs(cross(a,b,c))>EPS*Math.sqrt(len2)||Math.abs(cross(a,b,d))>EPS*Math.sqrt(len2))continue;
  const tc=((c.x-a.x)*dx+(c.z-a.z)*dz)/len2,td=((d.x-a.x)*dx+(d.z-a.z)*dz)/len2;
  const lo=Math.max(0,Math.min(tc,td)),hi=Math.min(1,Math.max(tc,td));
  if(hi-lo>EPS)intervals.push({edge:i,lo,hi});
 }
 return intervals;
};
const seamBoundaryChain=(a:WaterPoint,b:WaterPoint,poly:readonly WaterPoint[],declaredEdges:readonly number[])=>{
 const intervals=edgeIntervals(a,b,poly);
 if(!intervals.length)throw new Error("lake shoreline does not contain the complete river terminal seam as a collinear boundary span");
 const covered=[...intervals].sort((x,y)=>x.lo-y.lo||x.hi-y.hi);
 let end=0;
 for(const span of covered){
  if(span.lo>end+1e-7)throw new Error("lake shoreline has a gap along the proposed shared seam");
  end=Math.max(end,span.hi);
 }
 if(end<1-1e-7)throw new Error("lake shoreline does not cover the complete proposed shared seam");
 const actual=[...new Set(intervals.map(x=>x.edge))].sort((x,y)=>x-y);
 const declared=[...new Set(declaredEdges)].sort((x,y)=>x-y);
 if(actual.length!==declared.length||actual.some((v,i)=>v!==declared[i]))throw new Error("descriptor shoreline edge indices do not match the actual seam boundary span");
 const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
 const candidates=[{point:a,t:0},{point:b,t:1}];
 for(const p of poly){
  if(onSegment(p,a,b,1e-7)){
   const t=((p.x-a.x)*dx+(p.z-a.z)*dz)/len2;
   if(t>EPS&&t<1-EPS)candidates.push({point:p,t});
  }
 }
 candidates.sort((x,y)=>x.t-y.t);
 const unique:{point:WaterPoint;t:number}[]=[];
 for(const c of candidates)if(!unique.length||distance(unique[unique.length-1]!.point,c.point)>EPS)unique.push(c);
 if(unique.length<2||!same(unique[0]!.point,a)||!same(unique[unique.length-1]!.point,b))throw new Error("shoreline chain endpoints do not exactly match the descriptor seam endpoints");
 return unique;
};
const validateNoSurfaceOverlap=(river:readonly WaterPoint[],lake:readonly WaterPoint[],seamA:WaterPoint,seamB:WaterPoint)=>{
 const errors:string[]=[];
 for(let i=0;i<river.length;i++){
  const a=river[i]!,b=river[(i+1)%river.length]!;
  for(let j=0;j<lake.length;j++){
   const c=lake[j]!,d=lake[(j+1)%lake.length]!;
   if(!segmentsIntersect(a,b,c,d))continue;
   const sharedSeamEdge=onSegment(a,seamA,seamB)&&onSegment(b,seamA,seamB)&&onSegment(c,seamA,seamB)&&onSegment(d,seamA,seamB);
   const endpointTouch=[seamA,seamB].some(p=>(same(a,p)||same(b,p))&&(same(c,p)||same(d,p)));
   const o1=cross(a,b,c),o2=cross(a,b,d),o3=cross(c,d,a),o4=cross(c,d,b);
   const proper=((o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS))&&((o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS));
   if(!sharedSeamEdge&&(!endpointTouch||proper))errors.push("river and lake boundaries intersect away from the authoritative shared seam");
  }
 }
 // Vertex probes and polygon vertex averages are not reliable for concave shapes.
 // Compare actual interiors by triangulating each polygon and summing pairwise
 // convex-triangle intersection areas. The intended shared seam has zero area.
 const overlapArea=polygonIntersectionArea(river,lake);
 const areaTolerance=Math.max(1,Math.min(Math.abs(polygonArea(river)),Math.abs(polygonArea(lake))))*1e-10;
 if(overlapArea>areaTolerance)errors.push("river and lake polygon interiors overlap (intersection area "+overlapArea+")");
 return errors;
};
const validateResult=(input:CreateRiverLakeJunctionGeometryInput,result:RiverLakeJunctionGeometry):RiverLakeJunctionGeometryValidation=>{
 const errors:string[]=[],d=input.descriptor,g=input.riverGeometry,poly=input.lakeBody.boundary.points,seam=result.sharedSeam.vertices;
 if(seam.length<2)errors.push("shared seam requires at least two distinct vertices");
 if(!finite(result.sharedSeam.length)||result.sharedSeam.length<=EPS)errors.push("shared seam length must be positive and finite");
 if(!finite(result.sharedSeam.maxSegmentLength)||result.sharedSeam.maxSegmentLength<=0)errors.push("shared seam maximum segment length must be positive and finite");
 if(seam.length>=2&&result.sharedSeam.length!==distance(d.riverTerminalCrossSection[0],d.riverTerminalCrossSection[1]))errors.push("shared seam length differs from its authoritative terminal cross-section");
 for(let i=0;i<seam.length;i++){
  const v=seam[i]!;
  if(![v.x,v.y,v.z,v.seamT].every(finite))errors.push("shared seam vertex "+i+" contains non-finite coordinates");
  if(v.y!==d.waterSurfaceElevation)errors.push("shared seam vertex "+i+" does not use the exact validated shared elevation");
  if(i&&distance(seam[i-1]!,v)<=EPS)errors.push("shared seam contains duplicate consecutive vertices");
  if(i&&!(v.seamT>seam[i-1]!.seamT))errors.push("shared seam ordering is not strictly increasing");
  if(i&&distance(seam[i-1]!,v)>result.sharedSeam.maxSegmentLength+1e-7)errors.push("shared seam segment "+(i-1)+" exceeds the configured subdivision length");
  if(i&&finite(v.seamT)){
   const a=d.riverTerminalCrossSection[0],b=d.riverTerminalCrossSection[1],expectedX=a.x+(b.x-a.x)*v.seamT,expectedZ=a.z+(b.z-a.z)*v.seamT;
   if(v.x!==expectedX||v.z!==expectedZ)errors.push("shared seam vertex "+i+" is not the exact deterministic interpolation at seamT");
  }
 }
 if(seam.length>=2){
  if(seam[0]!.seamT!==0||seam[seam.length-1]!.seamT!==1)errors.push("shared seam parameter must start at 0 and end at 1");
  if(!same(seam[0]!,d.shorelineIntersections[0])||!same(seam[seam.length-1]!,d.shorelineIntersections[1]))errors.push("shared seam endpoints do not exactly match Phase 4.1 shoreline intersections");
  if(!same(seam[0]!,d.riverTerminalCrossSection[0])||!same(seam[seam.length-1]!,d.riverTerminalCrossSection[1]))errors.push("shared seam endpoints do not exactly match the Phase 1 terminal cross-section");
 }
 if(result.riverSide?.vertices!==seam||result.lakeSide?.vertices!==seam)errors.push("river-side and lake-side constraints must reference the exact same shared vertex array");
 if(result.sharedSeam.elevation!==d.waterSurfaceElevation)errors.push("shared seam elevation differs from the Phase 4.1 descriptor");
 if(result.riverSide?.owner!=="river"||result.riverSide?.edge!=="river-terminal-cap")errors.push("river-side boundary ownership metadata is invalid");
 if(result.lakeSide?.owner!=="lake"||result.lakeSide?.edge!=="lake-shoreline")errors.push("lake-side boundary ownership metadata is invalid");
 if(result.riverSide.interiorDirection.x!==d.riverInteriorDirection.x||result.riverSide.interiorDirection.z!==d.riverInteriorDirection.z)errors.push("river-side orientation differs from the Phase 4.1 descriptor");
 if(result.lakeSide.interiorDirection.x!==-d.riverInteriorDirection.x||result.lakeSide.interiorDirection.z!==-d.riverInteriorDirection.z)errors.push("lake-side orientation must oppose river-side orientation");
 if(result.surfacePartition?.riverOwner!=="river"||result.surfacePartition?.lakeOwner!=="lake"||result.surfacePartition?.sharedEdgeOwner!=="neither"||result.surfacePartition?.overlappingFacesGenerated!==false)errors.push("surface partition ownership metadata is invalid");
 return{valid:errors.length===0,errors:[...new Set(errors)],vertexCount:seam.length,segmentCount:Math.max(0,seam.length-1),maxObservedSegmentLength:seam.slice(1).reduce((m,v,i)=>Math.max(m,distance(seam[i]!,v)),0)};
};

/**
 * Build a single authoritative seam from the Phase 4.1 descriptor and the existing
 * Phase 1 river geometry / lake polygon. It only returns constraints; it does not
 * triangulate water, create a junction patch, modify terrain or change renderers.
 */
export const createRiverLakeJunctionGeometry=(input:CreateRiverLakeJunctionGeometryInput):RiverLakeJunctionGeometry=>{
 if(!input||typeof input!=="object")throw new Error("junction geometry input must be an object");
 const {descriptor:d,riverGeometry:g,lakeBody,maxSeamSegmentLength=1}=input;
 const de=descriptorErrors(d);
 if(de.length)throw new Error("Invalid Phase 4.1 junction descriptor: "+de.join("; "));
 if(!g||typeof g!=="object")throw new Error("riverGeometry must be supplied");
 const gv=validateGeneratedRiverGeometry(g);
 if(!gv.valid)throw new Error("Invalid Phase 1 river geometry: "+gv.errors.join("; "));
 if(g.riverId!==d.riverId)throw new Error("Phase 4.1 descriptor riverId does not match supplied Phase 1 geometry");
 if(!lakeBody||lakeBody.id!==d.lakeBodyId||lakeBody.kind!=="lake")throw new Error("supplied lake body must match descriptor lakeBodyId and have kind lake");
 if(!lakeBody.boundary||lakeBody.boundary.kind!=="polygon"||!Array.isArray(lakeBody.boundary.points)||lakeBody.boundary.points.length<3)throw new Error("lake body requires a valid polygon boundary");
 const polygon=lakeBody.boundary.points;
 if(polygon.some(p=>!p||!finite(p.x)||!finite(p.z))||Math.abs(polygonArea(polygon))<=EPS)throw new Error("lake boundary contains invalid or degenerate polygon coordinates");
 if(new Set(polygon.map(p=>p.x+","+p.z)).size!==polygon.length)throw new Error("lake boundary repeats polygon vertices");
 for(let i=0;i<polygon.length;i++){
  const previous=polygon[(i+polygon.length-1)%polygon.length]!,current=polygon[i]!,next=polygon[(i+1)%polygon.length]!;
  const incomingX=current.x-previous.x,incomingZ=current.z-previous.z,outgoingX=next.x-current.x,outgoingZ=next.z-current.z;
  const turn=incomingX*outgoingZ-incomingZ*outgoingX,directionDot=incomingX*outgoingX+incomingZ*outgoingZ;
  if(Math.abs(turn)<=EPS&&directionDot<0)throw new Error("lake boundary contains overlapping adjacent edges at vertex "+i);
 }
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i]!,b=polygon[(i+1)%polygon.length]!;
  if(distance(a,b)<=EPS)throw new Error("lake boundary contains a zero-length edge");
  for(let j=i+1;j<polygon.length;j++){
   if(j===i||(j+1)%polygon.length===i||(i+1)%polygon.length===j)continue;
   if(segmentsIntersect(a,b,polygon[j]!,polygon[(j+1)%polygon.length]!))throw new Error("lake boundary self-intersects");
  }
 }
 if(!finite(maxSeamSegmentLength)||maxSeamSegmentLength<=0)throw new Error("maxSeamSegmentLength must be positive and finite");
 if(lakeBody.surfaceElevation!==d.lakeSurfaceElevation)throw new Error("lake surfaceElevation differs from the validated Phase 4.1 descriptor");
 const atStart=d.riverEndpoint==="start",index=atStart?0:g.centerline.length-1;
 const actualA=g.leftBoundary[index]!,actualB=g.rightBoundary[index]!;
 if(!same(actualA,d.riverTerminalCrossSection[0])||!same(actualB,d.riverTerminalCrossSection[1]))throw new Error("Phase 4.1 terminal cross-section does not exactly match the supplied Phase 1 river geometry");
 if(!same(d.shorelineIntersections[0],actualA)||!same(d.shorelineIntersections[1],actualB))throw new Error("Phase 4.1 shoreline intersections must exactly equal the two Phase 1 terminal cross-section endpoints");
 const direction=atStart?g.centerline[0]!.tangent:{x:-g.centerline[index]!.tangent.x,z:-g.centerline[index]!.tangent.z};
 if(direction.x!==d.riverInteriorDirection.x||direction.z!==d.riverInteriorDirection.z)throw new Error("Phase 4.1 river interior direction does not match the selected Phase 1 endpoint");
 const chain=seamBoundaryChain(actualA,actualB,polygon,d.shorelineBoundaryEdgeIndices);
 const dx=actualB.x-actualA.x,dz=actualB.z-actualA.z,length=Math.hypot(dx,dz);
 if(!finite(length)||length<=EPS)throw new Error("shared seam is degenerate or too short");
 const count=Math.ceil(length/maxSeamSegmentLength);
 if(count>100000)throw new Error("shared seam subdivision exceeds 100000 segments");
 const candidates:{t:number;sourcePoint?:WaterPoint}[]=[...chain.map(p=>({t:p.t,sourcePoint:p.point}))];
 for(let i=1;i<count;i++)candidates.push({t:i/count});
 candidates.sort((a,b)=>a.t-b.t);
 const unique:{t:number;sourcePoint?:WaterPoint}[]=[];
 for(const candidate of candidates){
  const previous=unique[unique.length-1];
  if(previous&&Math.abs(candidate.t-previous.t)<=1e-10){
   if(candidate.sourcePoint)previous.sourcePoint=candidate.sourcePoint;
  }else unique.push(candidate);
 }
 const vertices=unique.map(({t,sourcePoint})=>({
  x:sourcePoint?.x??actualA.x+dx*t,y:d.waterSurfaceElevation,z:sourcePoint?.z??actualA.z+dz*t,seamT:t
 }));
 const seam={vertices,elevation:d.waterSurfaceElevation,length,maxSegmentLength:maxSeamSegmentLength};
 const provisional={
  connectionId:d.connectionId,riverId:d.riverId,lakeBodyId:d.lakeBodyId,riverEndpoint:d.riverEndpoint,
  sharedSeam:seam,
  riverSide:{owner:"river" as const,edge:"river-terminal-cap" as const,vertices,interiorDirection:{...d.riverInteriorDirection}},
  lakeSide:{owner:"lake" as const,edge:"lake-shoreline" as const,vertices,interiorDirection:{x:-d.riverInteriorDirection.x,z:-d.riverInteriorDirection.z}},
  surfacePartition:{riverOwner:"river" as const,lakeOwner:"lake" as const,sharedEdgeOwner:"neither" as const,overlappingFacesGenerated:false as const}
 };
 const overlapErrors=validateNoSurfaceOverlap(g.footprint,polygon,actualA,actualB);
 if(overlapErrors.length)throw new Error("Invalid river/lake surface partition: "+overlapErrors.join("; "));
 const validation=validateResult(input,{...provisional,validation:{valid:true,errors:[],vertexCount:0,segmentCount:0,maxObservedSegmentLength:0}});
 if(!validation.valid)throw new Error("Invalid shared river-lake junction geometry: "+validation.errors.join("; "));
 return{...provisional,validation};
};

/** Re-run all descriptor, source-boundary, ownership and subdivision checks on an existing result. */
export const validateRiverLakeJunctionGeometry=(input:CreateRiverLakeJunctionGeometryInput,result:RiverLakeJunctionGeometry):RiverLakeJunctionGeometryValidation=>{
 try{
  const rebuilt=createRiverLakeJunctionGeometry(input);
  const errors:string[]=[];
  if(JSON.stringify(rebuilt.sharedSeam.vertices)!==JSON.stringify(result.sharedSeam.vertices))errors.push("shared seam differs from deterministic regeneration");
  if(result.sharedSeam.length!==rebuilt.sharedSeam.length)errors.push("shared seam length differs from deterministic regeneration");
  if(result.sharedSeam.maxSegmentLength!==rebuilt.sharedSeam.maxSegmentLength)errors.push("shared seam subdivision limit differs from the requested configuration");
  if(result.sharedSeam.elevation!==rebuilt.sharedSeam.elevation)errors.push("shared seam elevation differs from deterministic regeneration");
  if(result.riverSide.vertices!==result.sharedSeam.vertices||result.lakeSide.vertices!==result.sharedSeam.vertices)errors.push("surface constraints do not share the result seam array");
  if(result.connectionId!==rebuilt.connectionId||result.riverId!==rebuilt.riverId||result.lakeBodyId!==rebuilt.lakeBodyId)errors.push("junction IDs do not match their source descriptor");
  if(result.riverEndpoint!==rebuilt.riverEndpoint)errors.push("junction riverEndpoint does not match its source descriptor");
  const base=validateResult(input,result);
  errors.push(...base.errors);
  const reported=result.validation;
  if(!reported||typeof reported!=="object"||Array.isArray(reported)){
   errors.push("junction validation metadata must be an object");
  }else{
   if(reported.valid!==true)errors.push("junction validation metadata must report valid=true");
   if(!Array.isArray(reported.errors)||reported.errors.length!==0)errors.push("junction validation metadata must contain an empty errors array");
   if(reported.vertexCount!==base.vertexCount)errors.push("junction validation vertexCount does not match the seam");
   if(reported.segmentCount!==base.segmentCount)errors.push("junction validation segmentCount does not match the seam");
   if(reported.maxObservedSegmentLength!==base.maxObservedSegmentLength)errors.push("junction validation maxObservedSegmentLength does not match the seam");
  }
  return{...base,valid:errors.length===0,errors:[...new Set(errors)]};
 }catch(error){return{valid:false,errors:[error instanceof Error?error.message:String(error)],vertexCount:result?.sharedSeam?.vertices?.length??0,segmentCount:Math.max(0,(result?.sharedSeam?.vertices?.length??0)-1),maxObservedSegmentLength:0};}
};
