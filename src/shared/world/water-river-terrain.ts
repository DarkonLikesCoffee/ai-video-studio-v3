import type {RiverDefinition,RiverGeometryConfig,WaterPoint} from "./water-world.ts";
import {generateRiverGeometry,type RiverGeneratedGeometry} from "./water-river-geometry.ts";

const EPS=1e-8;
const PROFILE_BLEND_RADIUS=2;
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const smoothstep=(value:number)=>{const t=clamp(value,0,1);return t*t*(3-2*t);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const cross=(a:WaterPoint,b:WaterPoint)=>a.x*b.z-a.z*b.x;
const subtract=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x-b.x,z:a.z-b.z});
const distance=(a:WaterPoint,b:WaterPoint)=>Math.hypot(a.x-b.x,a.z-b.z);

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
export type RiverTerrainAdapterConfig={
  geometry?:RiverGeometryConfig;
  /**
   * Caller-certified global upper bound for |gradient terrainHeightAt| over
   * the complete required river bounds, in vertical units per horizontal unit.
   * A callback without this contract is not accepted for maxBankSlope validation.
   */
  terrainGradientBound:number;
  /** Grid spacing used to bound terrain-to-water elevation difference; smaller is tighter. */
  validationGridSpacing?:number;
  /** Hard cap on nodes in the terrain-bound validation grid. */
  maxValidationSamples?:number;
};
export type RiverTerrainSlopeBounds={
  profileSurfaceGradient:number;
  profileBedGradient:number;
  terrainGradient:number;
  maximumTerrainSurfaceDifference:number;
  bankShoulderGradient:number;
  outerTransitionGradient:number;
  validationCoverRadius:number;
  sampledTerrainGradient:number;
};
export type RiverTerrainMeshBounds={minX:number;maxX:number;minZ:number;maxZ:number};
export type RiverTerrainMeshConfig={bounds:RiverTerrainMeshBounds;segmentsX:number;segmentsZ:number};
export type RiverTerrainMeshRequirements={
  requiredBounds:RiverTerrainMeshBounds;
  /** Maximum permitted axis-aligned mesh-cell width/height. */
  maximumGridSpacing:number;
  minimumChannelWidth:number;
  maximumGeometryStationSpacing:number;
};
export type RiverTerrainMeshData={
  /** Interleaved world-space X/Y/Z positions, stored at Float32 mesh precision. */
  positions:Float32Array;indices:Uint32Array;segmentsX:number;segmentsZ:number;
  bounds:RiverTerrainMeshBounds;gridSpacing:{x:number;z:number};
};
export type RiverTerrainAdapter={
  river:RiverDefinition;geometry:RiverGeneratedGeometry;
  /** One source of truth for both mesh generation and spatial height queries. */
  heightAt:(x:number,z:number)=>number;
  sampleAt:(x:number,z:number)=>RiverTerrainSample|undefined;
  meshRequirements:RiverTerrainMeshRequirements;
  slopeBounds:RiverTerrainSlopeBounds;
};
type ProfileAtPoint=RiverTerrainProfile;
type ProfileCandidate={distanceSquared:number;profile:ProfileAtPoint};
type BoundarySample={point:WaterPoint;distance:number;inside:boolean};
type GridValidation={
  maximumTerrainSurfaceDifference:number;
  minimumBedClearance:number;
  sampledTerrainGradient:number;
  coverRadius:number;
};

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
  const nearestDistance=Math.sqrt(candidates[0]!.distanceSquared);
  let totalWeight=0,distanceAlongCenterline=0,waterSurfaceElevation=0,width=0,bedDepth=0;
  for(const candidate of candidates){
    const difference=Math.sqrt(candidate.distanceSquared)-nearestDistance;
    if(difference>=PROFILE_BLEND_RADIUS)break;
    const weight=smoothstep(1-difference/PROFILE_BLEND_RADIUS),profile=candidate.profile;
    totalWeight+=weight;
    distanceAlongCenterline+=profile.distanceAlongCenterline*weight;
    waterSurfaceElevation+=profile.waterSurfaceElevation*weight;
    width+=profile.width*weight;bedDepth+=profile.bedDepth*weight;
  }
  if(totalWeight<=EPS)return candidates[0]!.profile;
  waterSurfaceElevation/=totalWeight;bedDepth/=totalWeight;width/=totalWeight;distanceAlongCenterline/=totalWeight;
  return{distanceAlongCenterline,waterSurfaceElevation,bedDepth,width,bedElevation:waterSurfaceElevation-bedDepth};
};

/**
 * Evaluate the exact longitudinal profile used by Phase 2 terrain adaptation.
 * Water-surface geometry must call this instead of reimplementing segment
 * projection, distance semantics, or the two-world-unit corner blend.
 */
export const sampleRiverLongitudinalProfile=(
  geometry:RiverGeneratedGeometry,x:number,z:number,
):RiverTerrainProfile|undefined=>nearestProfile(geometry,x,z);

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
const nearestBoundaryPoint=(geometry:RiverGeneratedGeometry,x:number,z:number):BoundarySample|undefined=>{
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

const profileGradientBound=(river:RiverDefinition,read:(point:RiverDefinition["centerline"][number])=>number)=>{
  const values=river.centerline.map(read),minimum=Math.min(...values),maximum=Math.max(...values);
  let maximumSegmentGradient=0;
  for(let i=1;i<river.centerline.length;i++){
    const a=river.centerline[i-1]!,b=river.centerline[i]!;
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    maximumSegmentGradient=Math.max(maximumSegmentGradient,Math.abs(values[i]!-values[i-1]!)/length);
  }
  // nearestProfile groups tessellated subsegments by authored segmentIndex.
  // Those subsegments partition the authored straight segment; their minimum
  // distance and selected profile equal the distance/profile at projection
  // onto the whole closed authored segment. Thus there are C = N - 1
  // candidates, independent of tessellation density.
  //
  // Each closed-segment distance d_i is 1-Lipschitz, as is d_min = min(d_i).
  // Therefore delta_i = d_i - d_min is 2-Lipschitz. Cubic smoothstep has
  // maximum derivative 1.5, so every weight w_i = smoothstep(1-delta_i/R)
  // is 3/R-Lipschitz, including its continuous zero-weight cutoff.
  //
  // All C - 1 non-nearest candidates may be active simultaneously; this
  // bound does not assume blending only the nearest two. The nearest
  // candidate has delta=0 and w=1, so W=sum(w_i)>=1. At every point where
  // the weights are differentiable, each tied nearest candidate also has
  // zero weight derivative because smoothstep'(1)=0. Thus at most C - 1
  // weight gradients can be nonzero, and S=sum(|grad w_i|)<=3(C-1)/R.
  //
  // For alpha_i=w_i/W, the quotient rule and |grad W|<=S give
  // sum(|grad alpha_i|)<=S/W+|grad W|/W<=2S/W<=6(C-1)/R.
  // The weights and W are globally Lipschitz with W>=1; this a.e. gradient
  // bound therefore extends globally by absolute continuity along line
  // segments, including nearest-candidate ties/order changes and cutoffs.
  //
  // Each candidate profile is the authored linear profile composed with
  // projection onto its closed segment. That projection is non-expansive,
  // including when the closest point moves onto/off either endpoint, so its
  // gradient is bounded by maximumSegmentGradient. The normalized profile
  // is a convex blend; subtracting the minimum authored value and using
  // sum(grad alpha_i)=0 bounds its blend term by Delta*sum(|grad alpha_i|).
  // With C=N-1, C-1=N-2.
  const otherCandidateCount=Math.max(0,river.centerline.length-2);
  const blendBound=6*otherCandidateCount*(maximum-minimum)/PROFILE_BLEND_RADIUS;
  return maximumSegmentGradient+blendBound;
};
const requiredBoundsFor=(geometry:RiverGeneratedGeometry,margin:number):RiverTerrainMeshBounds=>{
  const xs=geometry.footprint.map(point=>point.x),zs=geometry.footprint.map(point=>point.z);
  return{
    minX:Math.min(...xs)-margin,maxX:Math.max(...xs)+margin,
    minZ:Math.min(...zs)-margin,maxZ:Math.max(...zs)+margin,
  };
};
const meshRequirementsFor=(river:RiverDefinition,geometry:RiverGeneratedGeometry):RiverTerrainMeshRequirements=>{
  let minimumChannelWidth=Infinity,maximumGeometryStationSpacing=0;
  for(let i=0;i<geometry.centerline.length;i++){
    minimumChannelWidth=Math.min(minimumChannelWidth,geometry.centerline[i]!.width);
    if(i>0)maximumGeometryStationSpacing=Math.max(maximumGeometryStationSpacing,distance(geometry.centerline[i-1]!,geometry.centerline[i]!));
  }
  const maximumGridSpacing=Math.min(
    minimumChannelWidth/4,river.bankWidth/4,river.bankTransitionWidth/4,
    maximumGeometryStationSpacing/2,
  );
  return{
    requiredBounds:requiredBoundsFor(geometry,river.bankWidth+river.bankTransitionWidth),
    maximumGridSpacing,minimumChannelWidth,maximumGeometryStationSpacing,
  };
};
const validateMeshConfig=(adapter:RiverTerrainAdapter,config:RiverTerrainMeshConfig)=>{
  const {bounds,segmentsX,segmentsZ}=config,required=adapter.meshRequirements.requiredBounds;
  if(!bounds||![bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].every(finite)||bounds.maxX<=bounds.minX||bounds.maxZ<=bounds.minZ)
    throw new Error("river terrain mesh bounds must be finite and have positive area");
  if(bounds.minX>required.minX+EPS||bounds.maxX<required.maxX-EPS||bounds.minZ>required.minZ+EPS||bounds.maxZ<required.maxZ-EPS)
    throw new Error("river terrain mesh bounds do not cover the complete channel/bank/transition envelope; required bounds are x=["+
      required.minX.toFixed(3)+", "+required.maxX.toFixed(3)+"] z=["+required.minZ.toFixed(3)+", "+required.maxZ.toFixed(3)+"]");
  if(!Number.isInteger(segmentsX)||segmentsX<1||!Number.isInteger(segmentsZ)||segmentsZ<1)
    throw new Error("river terrain mesh segmentsX and segmentsZ must be positive integers");
  const spacingX=(bounds.maxX-bounds.minX)/segmentsX,spacingZ=(bounds.maxZ-bounds.minZ)/segmentsZ;
  if(spacingX>adapter.meshRequirements.maximumGridSpacing+EPS||spacingZ>adapter.meshRequirements.maximumGridSpacing+EPS)
    throw new Error("river terrain mesh is under-resolved: grid spacing ("+spacingX.toFixed(3)+", "+spacingZ.toFixed(3)+") exceeds "+
      adapter.meshRequirements.maximumGridSpacing.toFixed(3)+"; provide at least four cells across the smallest channel/bank/transition feature and two across the largest geometry station interval");
  return{spacingX,spacingZ};
};
const validateTerrainGrid=(
  river:RiverDefinition,geometry:RiverGeneratedGeometry,terrainHeightAt:(x:number,z:number)=>number,
  bounds:RiverTerrainMeshBounds,spacing:number,maxSamples:number,terrainGradientBound:number,
  profileSurfaceGradient:number,profileBedGradient:number,
)=>{
  const width=bounds.maxX-bounds.minX,depth=bounds.maxZ-bounds.minZ;
  const segmentsX=Math.max(1,Math.ceil(width/spacing)),segmentsZ=Math.max(1,Math.ceil(depth/spacing));
  const count=(segmentsX+1)*(segmentsZ+1);
  if(count>maxSamples)throw new Error("river "+river.id+" slope validation needs "+count+" grid samples, above maxValidationSamples "+maxSamples+"; increase validationGridSpacing only when the resulting conservative bound remains acceptable, or raise maxValidationSamples");
  const dx=width/segmentsX,dz=depth/segmentsZ,coverRadius=Math.hypot(dx,dz)/2;
  const terrain=new Float64Array(count),surface=new Float64Array(count),bed=new Float64Array(count);
  let maximumTerrainSurfaceDifference=0,minimumBedClearance=Infinity;
  for(let iz=0;iz<=segmentsZ;iz++){
    const z=bounds.minZ+depth*iz/segmentsZ;
    for(let ix=0;ix<=segmentsX;ix++){
      const x=bounds.minX+width*ix/segmentsX,index=iz*(segmentsX+1)+ix;
      const original=terrainHeightAt(x,z),profile=nearestProfile(geometry,x,z);
      if(!finite(original))throw new Error("river "+river.id+" terrainHeightAt returned a non-finite value during global slope-bound sampling at ("+x+", "+z+")");
      if(!profile)throw new Error("river "+river.id+" has no profile at terrain validation point ("+x+", "+z+")");
      terrain[index]=original;surface[index]=profile.waterSurfaceElevation;bed[index]=profile.bedElevation;
      maximumTerrainSurfaceDifference=Math.max(maximumTerrainSurfaceDifference,Math.abs(original-profile.waterSurfaceElevation));
      const boundary=nearestBoundaryPoint(geometry,x,z);
      const signed=boundary?(boundary.inside?boundary.distance:-boundary.distance):-Infinity;
      if(signed>=-coverRadius-EPS)minimumBedClearance=Math.min(minimumBedClearance,original-profile.bedElevation);
    }
  }
  // Finite differences are diagnostic checks against the caller's declared
  // Lipschitz bound; the bound itself, not these samples, provides the guarantee.
  let sampledTerrainGradient=0;
  const sampleSlope=(a:number,b:number,length:number)=>length>EPS?Math.abs(a-b)/length:0;
  for(let iz=0;iz<=segmentsZ;iz++)for(let ix=0;ix<=segmentsX;ix++){
    const index=iz*(segmentsX+1)+ix;
    const left=iz*(segmentsX+1)+Math.max(0,ix-1),right=iz*(segmentsX+1)+Math.min(segmentsX,ix+1);
    const down=Math.max(0,iz-1)*(segmentsX+1)+ix,up=Math.min(segmentsZ,iz+1)*(segmentsX+1)+ix;
    const ddx=(ix===0||ix===segmentsX?1:2)*dx,ddz=(iz===0||iz===segmentsZ?1:2)*dz;
    const gx=(terrain[right]!-terrain[left]!)/ddx,gz=(terrain[up]!-terrain[down]!)/ddz;
    sampledTerrainGradient=Math.max(sampledTerrainGradient,Math.hypot(gx,gz));
    if(ix<segmentsX)sampledTerrainGradient=Math.max(sampledTerrainGradient,sampleSlope(terrain[index]!,terrain[index+1]!,dx));
    if(iz<segmentsZ)sampledTerrainGradient=Math.max(sampledTerrainGradient,sampleSlope(terrain[index]!,terrain[index+segmentsX+1]!,dz));
  }
  if(sampledTerrainGradient>terrainGradientBound+1e-4)
    throw new Error("river "+river.id+" terrainGradientBound "+terrainGradientBound.toFixed(3)+" is below a sampled terrain gradient "+sampledTerrainGradient.toFixed(3)+"; supply a truthful global bound or revise the terrain function");
  const bedClearanceBound=minimumBedClearance-(terrainGradientBound+profileBedGradient)*coverRadius;
  if(bedClearanceBound< -1e-5)
    throw new Error("river "+river.id+" cannot prove the configured bed remains below source terrain between validation samples (conservative clearance "+bedClearanceBound.toFixed(3)+"); reduce validationGridSpacing, increase source-terrain clearance, or revise the bed profile");
  const maximumDifferenceBound=maximumTerrainSurfaceDifference+(terrainGradientBound+profileSurfaceGradient)*coverRadius;
  return{
    maximumTerrainSurfaceDifference:maximumDifferenceBound,
    minimumBedClearance:bedClearanceBound,
    sampledTerrainGradient,coverRadius,
  } satisfies GridValidation;
};

const validateSampledBankSlopes=(river:RiverDefinition,geometry:RiverGeneratedGeometry,terrainHeightAt:(x:number,z:number)=>number)=>{
  const errors:string[]=[],steps=96,total=river.bankWidth+river.bankTransitionWidth;
  for(let i=0;i<geometry.centerline.length;i++){
    const station=geometry.centerline[i]!;
    for(const side of [-1,1]){
      let previous:number|undefined;
      for(let j=0;j<=steps;j++){
        const d=station.width/2+total*j/steps;
        const x=station.x+station.normal.x*side*d,z=station.z+station.normal.z*side*d;
        const sample=evaluateTerrain(river,geometry,terrainHeightAt,x,z);
        const height=sample?.terrainElevation??terrainHeightAt(x,z);
        if(!finite(height)){errors.push("river "+river.id+" has a non-finite sampled bank elevation at station "+i);break;}
        if(previous!==undefined&&Math.abs(height-previous)/(total/steps)>river.maxBankSlope+1e-4){
          errors.push("river "+river.id+" sampled bank cross-section at station "+i+" exceeds maxBankSlope "+river.maxBankSlope+"; increase bankWidth / bankTransitionWidth or reduce terrain/profile gradients");
          break;
        }
        previous=height;
      }
    }
  }
  return [...new Set(errors)];
};

/**
 * The channel closes at the authored first/last cross-section. Outside either
 * cap, the signed distance to the closed Phase 1 footprint starts a smooth
 * terminal bank apron: bed -> water level across bankWidth -> source terrain
 * across bankTransitionWidth. The clamped endpoint profile is used only for
 * that finite apron; it never classifies points beyond the cap as channel.
 */
export const createRiverTerrainAdapter=(
  river:RiverDefinition,terrainHeightAt:(x:number,z:number)=>number,config:RiverTerrainAdapterConfig,
):RiverTerrainAdapter=>{
  if(typeof terrainHeightAt!=="function")throw new Error("river terrain requires a terrainHeightAt function");
  if(!config||typeof config!=="object")throw new Error("river terrain adapter config is required");
  if(!finite(config.terrainGradientBound)||config.terrainGradientBound<0)
    throw new Error("river terrain requires a finite, non-negative terrainGradientBound certified for the complete affected bounds");
  const geometry=generateRiverGeometry(river,config.geometry??{});
  if(!finite(river.maxBankSlope)||river.maxBankSlope<=0)throw new Error("river "+river.id+" maxBankSlope must be positive and finite");
  if(!finite(river.bankWidth)||river.bankWidth<=0)throw new Error("river "+river.id+" bankWidth must be positive and finite");
  if(!finite(river.bankTransitionWidth)||river.bankTransitionWidth<=0)throw new Error("river "+river.id+" bankTransitionWidth must be positive and finite");
  const validationGridSpacing=config.validationGridSpacing??1;
  const maxValidationSamples=config.maxValidationSamples??250000;
  if(!finite(validationGridSpacing)||validationGridSpacing<=0)throw new Error("river terrain validationGridSpacing must be positive and finite");
  if(!Number.isInteger(maxValidationSamples)||maxValidationSamples<9)throw new Error("river terrain maxValidationSamples must be an integer of at least 9");

  const profileSurfaceGradient=profileGradientBound(river,p=>p.waterSurfaceElevation);
  const profileBedGradient=profileGradientBound(river,p=>p.waterSurfaceElevation-p.bedDepth);
  const maxBedDepth=Math.max(...river.centerline.map(point=>point.bedDepth));
  const maximumDepthShoulderGradient=1.5*maxBedDepth/river.bankWidth;
  const bankShoulderGradient=Math.max(profileSurfaceGradient,profileBedGradient)+maximumDepthShoulderGradient;
  const meshRequirements=meshRequirementsFor(river,geometry);
  const grid=validateTerrainGrid(
    river,geometry,terrainHeightAt,meshRequirements.requiredBounds,validationGridSpacing,maxValidationSamples,
    config.terrainGradientBound,profileSurfaceGradient,profileBedGradient,
  );
  const outerTransitionGradient=Math.max(config.terrainGradientBound,profileSurfaceGradient)+
    1.5*grid.maximumTerrainSurfaceDifference/river.bankTransitionWidth;
  const slopeBounds:RiverTerrainSlopeBounds={
    profileSurfaceGradient,profileBedGradient,terrainGradient:config.terrainGradientBound,
    maximumTerrainSurfaceDifference:grid.maximumTerrainSurfaceDifference,
    bankShoulderGradient,outerTransitionGradient,validationCoverRadius:grid.coverRadius,
    sampledTerrainGradient:grid.sampledTerrainGradient,
  };
  if(bankShoulderGradient>river.maxBankSlope+1e-5)
    throw new Error("river "+river.id+" analytic bank-shoulder gradient bound "+bankShoulderGradient.toFixed(3)+
      " exceeds maxBankSlope "+river.maxBankSlope+"; increase bankWidth or reduce bed/profile variation");
  if(outerTransitionGradient>river.maxBankSlope+1e-5)
    throw new Error("river "+river.id+" analytic outer-transition gradient bound "+outerTransitionGradient.toFixed(3)+
      " exceeds maxBankSlope "+river.maxBankSlope+"; increase bankTransitionWidth, lower source terrain, reduce terrain/profile gradients, or raise maxBankSlope");

  const sampleAt=(x:number,z:number):RiverTerrainSample|undefined=>{
    if(!finite(x)||!finite(z))throw new Error("river terrain query coordinates must be finite");
    return evaluateTerrain(river,geometry,terrainHeightAt,x,z);
  };
  const heightAt=(x:number,z:number)=>{
    const adapted=sampleAt(x,z)?.terrainElevation,height=adapted??terrainHeightAt(x,z);
    if(!finite(height))throw new Error("terrainHeightAt returned a non-finite elevation at ("+x+", "+z+")");
    return height;
  };
  const sampledSlopeErrors=validateSampledBankSlopes(river,geometry,terrainHeightAt);
  if(sampledSlopeErrors.length)throw new Error("Invalid sampled river bank terrain:\n- "+sampledSlopeErrors.join("\n- "));
  return{river,geometry,heightAt,sampleAt,meshRequirements,slopeBounds};
};

/**
 * Builds the actual regular mesh. Bounds must cover the complete expanded
 * footprint, and both grid spacings must satisfy the adapter's feature-based
 * resolution requirement. Every Y value calls the authoritative heightAt.
 */
export const createRiverTerrainMeshData=(adapter:RiverTerrainAdapter,config:RiverTerrainMeshConfig):RiverTerrainMeshData=>{
  const {spacingX,spacingZ}=validateMeshConfig(adapter,config);
  const {bounds,segmentsX,segmentsZ}=config,columns=segmentsX+1;
  const positions=new Float32Array(columns*(segmentsZ+1)*3),indices:number[]=[];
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
  return{positions,indices:new Uint32Array(indices),segmentsX,segmentsZ,bounds:{...bounds},gridSpacing:{x:spacingX,z:spacingZ}};
};
