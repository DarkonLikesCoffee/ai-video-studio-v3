import type {RiverDefinition,RiverGeometryConfig,WaterPoint} from "./water-world.ts";
import {generateRiverGeometry,type RiverGeneratedGeometry} from "./water-river-geometry.ts";

const EPS=1e-8;
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const smoothstep=(value:number)=>{const t=clamp(value,0,1);return t*t*(3-2*t);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const dot=(a:WaterPoint,b:WaterPoint)=>a.x*b.x+a.z*b.z;
const cross=(a:WaterPoint,b:WaterPoint)=>a.x*b.z-a.z*b.x;
const subtract=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x-b.x,z:a.z-b.z});

export type RiverTerrainProfile={
  distanceAlongCenterline:number;waterSurfaceElevation:number;bedElevation:number;width:number;bedDepth:number;
};
export type RiverTerrainSample=RiverTerrainProfile&{
  riverId:string;zone:"channel"|"bank"|"transition";
  originalTerrainElevation:number;terrainElevation:number;
  /** Positive inside the Phase 1 channel footprint, negative outside. */
  signedChannelDistance:number;
  /** Positive inside the complete bank/transition envelope, negative beyond it. */
  signedTransitionDistance:number;
};
export type RiverTerrainAdapter={
  river:RiverDefinition;geometry:RiverGeneratedGeometry;
  /** The sole authoritative terrain model for both mesh generation and spatial queries. */
  heightAt:(x:number,z:number)=>number;
  sampleAt:(x:number,z:number)=>RiverTerrainSample|undefined;
};
export type RiverTerrainMeshBounds={minX:number;maxX:number;minZ:number;maxZ:number};
export type RiverTerrainMeshConfig={bounds:RiverTerrainMeshBounds;segmentsX:number;segmentsZ:number};
export type RiverTerrainMeshData={
  /** Interleaved world-space X/Y/Z positions, stored at Float32 mesh precision. */
  positions:Float32Array;indices:Uint32Array;segmentsX:number;segmentsZ:number;bounds:RiverTerrainMeshBounds;
};
type ProfileAtPoint=RiverTerrainProfile;
type ProfileCandidate={distanceSquared:number;profile:ProfileAtPoint};

const nearestProfile=(geometry:RiverGeneratedGeometry,x:number,z:number):ProfileAtPoint|undefined=>{
  const bestBySegment=new Map<number,ProfileCandidate>();
  for(let i=0;i<geometry.centerline.length-1;i++){
    const a=geometry.centerline[i]!,b=geometry.centerline[i+1]!;
    const dx=b.x-a.x,dz=b.z-a.z,lengthSquared=dx*dx+dz*dz;
    if(lengthSquared<=EPS*EPS)continue;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/lengthSquared,0,1);
    const px=a.x+dx*t,pz=a.z+dz*t,distanceSquared=(x-px)**2+(z-pz)**2;
    const segmentIndex=a.segmentIndex===b.segmentIndex?a.segmentIndex:b.segmentIndex;
    const profile:ProfileAtPoint={
      distanceAlongCenterline:lerp(a.distanceAlongCenterline,b.distanceAlongCenterline,t),
      waterSurfaceElevation:lerp(a.waterSurfaceElevation,b.waterSurfaceElevation,t),
      width:lerp(a.width,b.width,t),bedDepth:lerp(a.bedDepth,b.bedDepth,t),
      bedElevation:lerp(a.waterSurfaceElevation-a.bedDepth,b.waterSurfaceElevation-b.bedDepth,t),
    };
    const previous=bestBySegment.get(segmentIndex);
    if(!previous||distanceSquared<previous.distanceSquared)bestBySegment.set(segmentIndex,{distanceSquared,profile});
  }
  const candidates=[...bestBySegment.values()].sort((a,b)=>a.distanceSquared-b.distanceSquared);
  if(!candidates.length)return undefined;
  const nearestDistance=Math.sqrt(candidates[0]!.distanceSquared),blendRadius=2;
  let totalWeight=0,distanceAlongCenterline=0,waterSurfaceElevation=0,width=0,bedDepth=0;
  for(const candidate of candidates){
    const distance=Math.sqrt(candidate.distanceSquared),difference=distance-nearestDistance;
    if(difference>=blendRadius)break;
    const weight=smoothstep(1-difference/blendRadius),profile=candidate.profile;
    totalWeight+=weight;
    distanceAlongCenterline+=profile.distanceAlongCenterline*weight;
    waterSurfaceElevation+=profile.waterSurfaceElevation*weight;
    width+=profile.width*weight;bedDepth+=profile.bedDepth*weight;
  }
  if(totalWeight<=EPS)return candidates[0]!.profile;
  waterSurfaceElevation/=totalWeight;bedDepth/=totalWeight;width/=totalWeight;distanceAlongCenterline/=totalWeight;
  return{distanceAlongCenterline,waterSurfaceElevation,bedDepth,width,bedElevation:waterSurfaceElevation-bedDepth};
};
const pointOnSegment=(point:WaterPoint,a:WaterPoint,b:WaterPoint)=>{
  const ab=subtract(b,a),ap=subtract(point,a);
  return Math.abs(cross(ab,ap))<=EPS&&point.x>=Math.min(a.x,b.x)-EPS&&point.x<=Math.max(a.x,b.x)+EPS&&point.z>=Math.min(a.z,b.z)-EPS&&point.z<=Math.max(a.z,b.z)+EPS;
};
const pointInPolygon=(point:WaterPoint,polygon:readonly WaterPoint[])=>{
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i]!,b=polygon[j]!;
    if(pointOnSegment(point,a,b))return true;
    if((a.z>point.z)!==(b.z>point.z)&&point.x<(b.x-a.x)*(point.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
};
const nearestBoundaryPoint=(geometry:RiverGeneratedGeometry,x:number,z:number)=>{
  const point={x,z},polygon=geometry.footprint;
  let best:{point:WaterPoint;distanceSquared:number}|undefined;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i]!,b=polygon[(i+1)%polygon.length]!,dx=b.x-a.x,dz=b.z-a.z;
    const lengthSquared=dx*dx+dz*dz;
    const t=lengthSquared<=EPS*EPS?0:clamp(((x-a.x)*dx+(z-a.z)*dz)/lengthSquared,0,1);
    const candidate={x:a.x+dx*t,z:a.z+dz*t};
    const distanceSquared=(x-candidate.x)**2+(z-candidate.z)**2;
    if(!best||distanceSquared<best.distanceSquared-EPS)best={point:candidate,distanceSquared};
  }
  if(!best)return undefined;
  return{point:best.point,distance:Math.sqrt(best.distanceSquared),inside:pointInPolygon(point,polygon)};
};

const crossSectionHeight=(profile:ProfileAtPoint,bankDistance:number,originalTerrain:number,river:RiverDefinition)=>{
  const bed=profile.waterSurfaceElevation-profile.bedDepth;
  if(bankDistance<=0)return bed;
  if(bankDistance<=river.bankWidth)return lerp(bed,profile.waterSurfaceElevation,smoothstep(bankDistance/river.bankWidth));
  if(bankDistance<=river.bankWidth+river.bankTransitionWidth)
    return lerp(profile.waterSurfaceElevation,originalTerrain,smoothstep((bankDistance-river.bankWidth)/river.bankTransitionWidth));
  return originalTerrain;
};

const evaluateTerrain=(river:RiverDefinition,geometry:RiverGeneratedGeometry,terrainHeightAt:(x:number,z:number)=>number,x:number,z:number)=>{
  const boundary=nearestBoundaryPoint(geometry,x,z);
  if(!boundary)return undefined;
  const signedDistance=boundary.inside?boundary.distance:-boundary.distance;
  const profile=nearestProfile(geometry,x,z);
  if(!profile)return undefined;
  const bankDistance=Math.max(0,-signedDistance),transitionEnd=river.bankWidth+river.bankTransitionWidth;
  if(bankDistance>transitionEnd)return undefined;
  const original=terrainHeightAt(x,z);
  if(!finite(original))throw new Error("terrainHeightAt returned a non-finite elevation at ("+x+", "+z+")");
  if(signedDistance>=0&&original+EPS<profile.bedElevation)
    throw new Error("river "+river.id+" bed elevation "+profile.bedElevation.toFixed(3)+" is above original terrain "+original.toFixed(3)+" at ("+x+", "+z+"); lower the bed elevation or revise the source terrain");
  const terrainElevation=crossSectionHeight(profile,bankDistance,original,river);
  const zone=signedDistance>=0?"channel":bankDistance<=river.bankWidth?"bank":"transition";
  return{
    riverId:river.id,zone,distanceAlongCenterline:profile.distanceAlongCenterline,
    waterSurfaceElevation:profile.waterSurfaceElevation,bedElevation:profile.bedElevation,
    width:profile.width,bedDepth:profile.bedDepth,originalTerrainElevation:original,terrainElevation,
    signedChannelDistance:signedDistance,signedTransitionDistance:transitionEnd-bankDistance,
  } satisfies RiverTerrainSample;
};

const validateTransition=(river:RiverDefinition,geometry:RiverGeneratedGeometry,terrainHeightAt:(x:number,z:number)=>number)=>{
  const errors:string[]=[];
  if(!finite(river.maxBankSlope)||river.maxBankSlope<=0)errors.push("river "+river.id+" maxBankSlope must be positive and finite");
  if(!finite(river.bankWidth)||river.bankWidth<=0)errors.push("river "+river.id+" bankWidth must be positive and finite");
  if(!finite(river.bankTransitionWidth)||river.bankTransitionWidth<=0)errors.push("river "+river.id+" bankTransitionWidth must be positive and finite for a continuous terrain transition");
  if(errors.length)return errors;
  let maximumDepth=0;
  for(const sample of geometry.centerline)maximumDepth=Math.max(maximumDepth,sample.bedDepth);
  const requiredBankWidth=1.5*maximumDepth/river.maxBankSlope;
  if(river.bankWidth+EPS<requiredBankWidth)
    errors.push("river "+river.id+" bankWidth is too narrow for maxBankSlope: smooth bank face needs at least "+requiredBankWidth.toFixed(3)+" world units; increase bankWidth or reduce bedDepth / relax maxBankSlope");
  for(let i=0;i<geometry.centerline.length;i++){
    const station=geometry.centerline[i]!,bed=station.waterSurfaceElevation-station.bedDepth;
    for(let j=0;j<=8;j++){
      const lateral=(j/8-.5)*station.width;
      const x=station.x+station.normal.x*lateral,z=station.z+station.normal.z*lateral;
      const boundary=nearestBoundaryPoint(geometry,x,z);
      if(!boundary?.inside)continue;
      const original=terrainHeightAt(x,z);
      if(!finite(original))errors.push("river "+river.id+" terrainHeightAt returned a non-finite value inside the channel at station "+i);
      else if(original+EPS<bed)errors.push("river "+river.id+" configured bed elevation "+bed.toFixed(3)+" is above original terrain "+original.toFixed(3)+" at channel station "+i+"; lower the bed elevation or revise the source terrain");
    }
  }
  if(errors.length)return [...new Set(errors)];
  const steps=96,totalBankWidth=river.bankWidth+river.bankTransitionWidth;
  for(let i=0;i<geometry.centerline.length;i++){
    const station=geometry.centerline[i]!;
    for(const side of [-1,1]){
      const samples:{j:number;bankDistance:number;original:number;height:number;surface:number}[]=[];
      for(let j=0;j<=steps;j++){
        const d=station.width/2+totalBankWidth*j/steps;
        const x=station.x+station.normal.x*side*d,z=station.z+station.normal.z*side*d;
        const evaluated=evaluateTerrain(river,geometry,terrainHeightAt,x,z);
        if(!evaluated)continue;
        samples.push({
          j,bankDistance:Math.max(0,-evaluated.signedChannelDistance),
          original:evaluated.originalTerrainElevation,height:evaluated.terrainElevation,
          surface:evaluated.waterSurfaceElevation,
        });
      }
      let sampledTerrainSlope=0,sampledSurfaceSlope=0,sampledAdaptedSlope=0;
      const spatialStep=totalBankWidth/steps;
      for(let j=1;j<samples.length;j++){
        const previous=samples[j-1]!,current=samples[j]!;
        const delta=(current.j-previous.j)*spatialStep;
        if(delta<=EPS)continue;
        sampledAdaptedSlope=Math.max(sampledAdaptedSlope,Math.abs(current.height-previous.height)/delta);
        if(Math.max(previous.bankDistance,current.bankDistance)<river.bankWidth-EPS)continue;
        sampledTerrainSlope=Math.max(sampledTerrainSlope,Math.abs(current.original-previous.original)/delta);
        sampledSurfaceSlope=Math.max(sampledSurfaceSlope,Math.abs(current.surface-previous.surface)/delta);
      }
      const transition=samples.filter(sample=>sample.bankDistance>=river.bankWidth-EPS);
      if(transition.length){
        const maxSurfaceDelta=Math.max(...transition.map(sample=>Math.abs(sample.original-sample.surface)));
        const conservativeTransitionBound=1.5*maxSurfaceDelta/river.bankTransitionWidth+Math.max(sampledTerrainSlope,sampledSurfaceSlope);
        if(sampledAdaptedSlope>river.maxBankSlope+1e-4)
          errors.push("river "+river.id+" bank cross-section at station "+i+" exceeds maxBankSlope "+river.maxBankSlope+" (sampled "+sampledAdaptedSlope.toFixed(3)+"); increase bankWidth / bankTransitionWidth or reduce the profile variation");
        if(conservativeTransitionBound>river.maxBankSlope+1e-4)
          errors.push("river "+river.id+" outer bank transition at station "+i+" cannot satisfy maxBankSlope "+river.maxBankSlope+" (conservative bound "+conservativeTransitionBound.toFixed(3)+"); increase bankTransitionWidth, lower the surrounding terrain gradient, or raise maxBankSlope");
      }
    }
    const shoulderSlopeBound=1.5*station.bedDepth/river.bankWidth;
    if(shoulderSlopeBound>river.maxBankSlope+1e-6)
      errors.push("river "+river.id+" bank shoulder at station "+i+" requires slope "+shoulderSlopeBound.toFixed(3)+" above maxBankSlope "+river.maxBankSlope+"; increase bankWidth or reduce bedDepth");
  }
  return [...new Set(errors)];
};
/**
 * Uses the exact Phase 1 footprint for channel membership. The bed is below
 * water level by bedDepth; a smoothstep shoulder rises across bankWidth, then
 * a second smoothstep returns to original terrain across bankTransitionWidth.
 */
export const createRiverTerrainAdapter=(
  river:RiverDefinition,terrainHeightAt:(x:number,z:number)=>number,geometryConfig:RiverGeometryConfig={},
):RiverTerrainAdapter=>{
  if(typeof terrainHeightAt!=="function")throw new Error("river terrain requires a terrainHeightAt function");
  const geometry=generateRiverGeometry(river,geometryConfig),errors=validateTransition(river,geometry,terrainHeightAt);
  if(errors.length)throw new Error("Invalid river terrain configuration:\n- "+errors.join("\n- "));
  const sampleAt=(x:number,z:number):RiverTerrainSample|undefined=>{
    if(!finite(x)||!finite(z))throw new Error("river terrain query coordinates must be finite");
    return evaluateTerrain(river,geometry,terrainHeightAt,x,z);
  };
  const heightAt=(x:number,z:number)=>{
    const adapted=sampleAt(x,z)?.terrainElevation,height=adapted??terrainHeightAt(x,z);
    if(!finite(height))throw new Error("terrainHeightAt returned a non-finite elevation at ("+x+", "+z+")");
    return height;
  };
  return{river,geometry,heightAt,sampleAt};
};

/** Builds renderable grid vertices by calling the exact same heightAt used by spatial queries. */
export const createRiverTerrainMeshData=(adapter:RiverTerrainAdapter,config:RiverTerrainMeshConfig):RiverTerrainMeshData=>{
  const {bounds,segmentsX,segmentsZ}=config;
  if(!bounds||![bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].every(finite)||bounds.maxX<=bounds.minX||bounds.maxZ<=bounds.minZ)
    throw new Error("river terrain mesh bounds must be finite and have positive area");
  if(!Number.isInteger(segmentsX)||segmentsX<1||!Number.isInteger(segmentsZ)||segmentsZ<1)
    throw new Error("river terrain mesh segmentsX and segmentsZ must be positive integers");
  const columns=segmentsX+1,positions=new Float32Array(columns*(segmentsZ+1)*3),indices:number[]=[];
  for(let iz=0;iz<=segmentsZ;iz++){
    const meshZ=Math.fround(lerp(bounds.minZ,bounds.maxZ,iz/segmentsZ));
    for(let ix=0;ix<=segmentsX;ix++){
      const x=Math.fround(lerp(bounds.minX,bounds.maxX,ix/segmentsX)),index=(iz*columns+ix)*3;
      positions[index]=x;positions[index+1]=adapter.heightAt(x,meshZ);positions[index+2]=meshZ;
      if(ix<segmentsX&&iz<segmentsZ){
        const a=iz*columns+ix,b=a+1,c=a+columns,d=c+1;
        indices.push(a,c,b,b,c,d);
      }
    }
  }
  return{positions,indices:new Uint32Array(indices),segmentsX,segmentsZ,bounds:{...bounds}};
};
