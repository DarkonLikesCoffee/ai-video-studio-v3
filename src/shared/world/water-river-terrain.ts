import type {RiverDefinition,RiverGeometryConfig,WaterPoint} from "./water-world.ts";
import {generateRiverGeometry,type RiverGeneratedGeometry} from "./water-river-geometry.ts";

const EPS=1e-8;
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const smoothstep=(value:number)=>{const t=clamp(value,0,1);return t*t*(3-2*t);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const dot=(a:WaterPoint,b:WaterPoint)=>a.x*b.x+a.z*b.z;

export type RiverTerrainProfile={
  distanceAlongCenterline:number;waterSurfaceElevation:number;bedElevation:number;width:number;bedDepth:number;
};
export type RiverTerrainSample=RiverTerrainProfile&{
  riverId:string;zone:"channel"|"bank"|"transition";
  originalTerrainElevation:number;terrainElevation:number;
  signedChannelDistance:number;signedTransitionDistance:number;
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
type ProfileAtPoint=RiverTerrainProfile&{center:WaterPoint;normal:WaterPoint;lateralDistance:number};

const nearestProfile=(geometry:RiverGeneratedGeometry,x:number,z:number):ProfileAtPoint|undefined=>{
  const samples=geometry.centerline;
  let best:{distanceSquared:number;profile:ProfileAtPoint}|undefined;
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i]!,b=samples[i+1]!;
    const dx=b.x-a.x,dz=b.z-a.z,lengthSquared=dx*dx+dz*dz;
    if(lengthSquared<=EPS*EPS)continue;
    const length=Math.sqrt(lengthSquared),rawT=((x-a.x)*dx+(z-a.z)*dz)/lengthSquared,t=clamp(rawT,0,1);
    const center={x:a.x+dx*t,z:a.z+dz*t},offset={x:x-center.x,z:z-center.z};
    const endpointDistance=rawT<0?-rawT*length:rawT>1?(rawT-1)*length:0;
    const lateralDistance=Math.hypot(dot(offset,a.normal),endpointDistance);
    const distanceSquared=offset.x*offset.x+offset.z*offset.z;
    if(!best||distanceSquared<best.distanceSquared-EPS){
      best={distanceSquared,profile:{
        center,normal:a.normal,lateralDistance,
        distanceAlongCenterline:lerp(a.distanceAlongCenterline,b.distanceAlongCenterline,t),
        waterSurfaceElevation:lerp(a.waterSurfaceElevation,b.waterSurfaceElevation,t),
        width:lerp(a.width,b.width,t),bedDepth:lerp(a.bedDepth,b.bedDepth,t),
        bedElevation:lerp(a.waterSurfaceElevation-a.bedDepth,b.waterSurfaceElevation-b.bedDepth,t),
      }};
    }
  }
  return best?.profile;
};

const crossSectionHeight=(profile:ProfileAtPoint,distanceFromCenter:number,originalTerrain:number,river:RiverDefinition)=>{
  const halfWidth=profile.width/2,bed=profile.waterSurfaceElevation-profile.bedDepth;
  if(distanceFromCenter<=halfWidth)return bed;
  const bankEnd=halfWidth+river.bankWidth;
  if(distanceFromCenter<=bankEnd)return lerp(bed,profile.waterSurfaceElevation,smoothstep((distanceFromCenter-halfWidth)/river.bankWidth));
  const transitionEnd=bankEnd+river.bankTransitionWidth;
  if(distanceFromCenter<=transitionEnd)return lerp(profile.waterSurfaceElevation,originalTerrain,smoothstep((distanceFromCenter-bankEnd)/river.bankTransitionWidth));
  return originalTerrain;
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
  const steps=64;
  for(let i=0;i<geometry.centerline.length;i++){
    const station=geometry.centerline[i]!;
    const profile:ProfileAtPoint={
      center:{x:station.x,z:station.z},normal:station.normal,lateralDistance:0,
      distanceAlongCenterline:station.distanceAlongCenterline,
      waterSurfaceElevation:station.waterSurfaceElevation,bedElevation:station.waterSurfaceElevation-station.bedDepth,
      width:station.width,bedDepth:station.bedDepth,
    };
    for(const side of [-1,1]){
      const heights:number[]=[],terrainHeights:number[]=[];
      for(let j=0;j<=steps;j++){
        const d=profile.width/2+river.bankWidth+river.bankTransitionWidth*j/steps;
        const x=profile.center.x+profile.normal.x*side*d,z=profile.center.z+profile.normal.z*side*d;
        const original=terrainHeightAt(x,z);
        if(!finite(original)){errors.push("river "+river.id+" terrainHeightAt returned a non-finite value while validating bank station "+i);break;}
        terrainHeights.push(original);heights.push(crossSectionHeight(profile,d,original,river));
      }
      if(heights.length!==steps+1)continue;
      let sampledTerrainSlope=0,sampledAdaptedSlope=0;
      const spacing=river.bankTransitionWidth/steps;
      for(let j=0;j<steps;j++){
        sampledTerrainSlope=Math.max(sampledTerrainSlope,Math.abs(terrainHeights[j+1]!-terrainHeights[j]!)/spacing);
        sampledAdaptedSlope=Math.max(sampledAdaptedSlope,Math.abs(heights[j+1]!-heights[j]!)/spacing);
      }
      const maxSurfaceDelta=Math.max(...terrainHeights.map(height=>Math.abs(height-profile.waterSurfaceElevation)));
      const conservativeTransitionBound=1.5*maxSurfaceDelta/river.bankTransitionWidth+sampledTerrainSlope;
      const shoulderSlopeBound=1.5*profile.bedDepth/river.bankWidth;
      if(shoulderSlopeBound>river.maxBankSlope+1e-6)
        errors.push("river "+river.id+" bank shoulder at station "+i+" requires slope "+shoulderSlopeBound.toFixed(3)+" above maxBankSlope "+river.maxBankSlope+"; increase bankWidth or reduce bedDepth");
      if(sampledAdaptedSlope>river.maxBankSlope+1e-4||conservativeTransitionBound>river.maxBankSlope+1e-4)
        errors.push("river "+river.id+" outer bank transition at station "+i+" cannot satisfy maxBankSlope "+river.maxBankSlope+" (sampled "+sampledAdaptedSlope.toFixed(3)+", conservative bound "+conservativeTransitionBound.toFixed(3)+"); increase bankTransitionWidth, lower the surrounding terrain gradient, or raise maxBankSlope");
    }
  }
  return [...new Set(errors)];
};

/**
 * The bed is below the water surface by bedDepth. A smoothstep bank face rises
 * to water level across bankWidth; a second smoothstep blends to original terrain
 * across bankTransitionWidth. Invalid or too-steep transitions are rejected.
 */
export const createRiverTerrainAdapter=(
  river:RiverDefinition,terrainHeightAt:(x:number,z:number)=>number,geometryConfig:RiverGeometryConfig={},
):RiverTerrainAdapter=>{
  if(typeof terrainHeightAt!=="function")throw new Error("river terrain requires a terrainHeightAt function");
  const geometry=generateRiverGeometry(river,geometryConfig),errors=validateTransition(river,geometry,terrainHeightAt);
  if(errors.length)throw new Error("Invalid river terrain configuration:\n- "+errors.join("\n- "));
  const sampleAt=(x:number,z:number):RiverTerrainSample|undefined=>{
    if(!finite(x)||!finite(z))throw new Error("river terrain query coordinates must be finite");
    const profile=nearestProfile(geometry,x,z);
    if(!profile)return undefined;
    const halfWidth=profile.width/2,bankEnd=halfWidth+river.bankWidth,transitionEnd=bankEnd+river.bankTransitionWidth;
    if(profile.lateralDistance>transitionEnd)return undefined;
    const original=terrainHeightAt(x,z);
    if(!finite(original))throw new Error("terrainHeightAt returned a non-finite elevation at ("+x+", "+z+")");
    const terrainElevation=crossSectionHeight(profile,profile.lateralDistance,original,river);
    const zone=profile.lateralDistance<=halfWidth?"channel":profile.lateralDistance<=bankEnd?"bank":"transition";
    return{
      riverId:river.id,zone,distanceAlongCenterline:profile.distanceAlongCenterline,
      waterSurfaceElevation:profile.waterSurfaceElevation,bedElevation:profile.bedElevation,
      width:profile.width,bedDepth:profile.bedDepth,originalTerrainElevation:original,terrainElevation,
      signedChannelDistance:halfWidth-profile.lateralDistance,signedTransitionDistance:transitionEnd-profile.lateralDistance,
    };
  };
  const heightAt=(x:number,z:number)=>{
    const adapted=sampleAt(x,z)?.terrainElevation;
    const height=adapted??terrainHeightAt(x,z);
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
  const columns=segmentsX+1,rows=segmentsZ+1,positions=new Float32Array(columns*rows*3),indices:number[]=[];
  for(let iz=0;iz<=segmentsZ;iz++){
    const z=lerp(bounds.minZ,bounds.maxZ,iz/segmentsZ);
    for(let ix=0;ix<=segmentsX;ix++){
      const x=Math.fround(lerp(bounds.minX,bounds.maxX,ix/segmentsX));
      const meshZ=Math.fround(z),index=(iz*columns+ix)*3;
      positions[index]=x;positions[index+1]=adapter.heightAt(x,meshZ);positions[index+2]=meshZ;
      if(ix<segmentsX&&iz<segmentsZ){
        const a=iz*columns+ix,b=a+1,c=a+columns,d=c+1;
        indices.push(a,c,b,b,c,d);
      }
    }
  }
  return{positions,indices:new Uint32Array(indices),segmentsX,segmentsZ,bounds:{...bounds}};
};
