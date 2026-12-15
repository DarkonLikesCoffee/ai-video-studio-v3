import type {ForestConfig} from "./forest-config";

export type ForestConfigValidationOptions = {
  /** All IDs present in the shared generated catalogue. */
  catalogueIds?: ReadonlySet<string>;
  /** IDs listed in this composition's assets.json download manifest. */
  compositionAssetIds?: ReadonlySet<string>;
};

type Dictionary = Record<string, unknown>;
const isDictionary=(value:unknown):value is Dictionary =>
  typeof value==="object" && value!==null && !Array.isArray(value);

const objectAt=(value:unknown,path:string,errors:string[]):Dictionary=>{
  if(!isDictionary(value)){errors.push(path+" must be an object");return {};}
  return value;
};
const arrayAt=(value:unknown,path:string,errors:string[]):unknown[]=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return [];}
  return value;
};
const numberAt=(value:unknown,path:string,errors:string[],options:{min?:number;max?:number;integer?:boolean}={}):number=>{
  if(typeof value!=="number"||!Number.isFinite(value)){
    errors.push(path+" must be a finite number");return Number.NaN;
  }
  if(options.integer&&!Number.isInteger(value))errors.push(path+" must be an integer");
  if(options.min!==undefined&&value<options.min)errors.push(path+" must be at least "+options.min);
  if(options.max!==undefined&&value>options.max)errors.push(path+" must be at most "+options.max);
  return value;
};
const stringAt=(value:unknown,path:string,errors:string[]):string=>{
  if(typeof value!=="string"||value.trim().length===0){errors.push(path+" must be a non-empty string");return "";}
  return value;
};
const colorAt=(value:unknown,path:string,errors:string[])=>{
  const color=stringAt(value,path,errors);
  if(color&&!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))errors.push(path+" must be a hexadecimal CSS colour");
};
const tupleAt=(value:unknown,path:string,errors:string[],length:number,minimum?:number)=>{
  const items=arrayAt(value,path,errors);
  if(items.length!==length)errors.push(path+" must contain exactly "+length+" values");
  items.forEach((item,index)=>numberAt(item,path+"["+index+"]",errors,minimum===undefined?{}:{min:minimum}));
};
const probabilityAt=(value:unknown,path:string,errors:string[])=>
  numberAt(value,path,errors,{min:0,max:1});
const integerAt=(value:unknown,path:string,errors:string[],min=0,max=1000000)=>
  numberAt(value,path,errors,{min,max,integer:true});

const validateWaves=(value:unknown,path:string,errors:string[])=>{
  arrayAt(value,path,errors).forEach((entry,index)=>{
    const p=path+"["+index+"]",wave=objectAt(entry,p,errors);
    numberAt(wave.amplitude,p+".amplitude",errors);
    if(wave.xFrequency!==undefined)numberAt(wave.xFrequency,p+".xFrequency",errors);
    numberAt(wave.zFrequency,p+".zFrequency",errors);
    if(wave.phase!==undefined)numberAt(wave.phase,p+".phase",errors);
    if(wave.shape!=="sin"&&wave.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
};
const validateGaussianFeatures=(value:unknown,path:string,errors:string[])=>{
  arrayAt(value,path,errors).forEach((entry,index)=>{
    const p=path+"["+index+"]",feature=objectAt(entry,p,errors);
    numberAt(feature.strength,p+".strength",errors,{min:0});
    numberAt(feature.centerX,p+".centerX",errors);
    numberAt(feature.centerZ,p+".centerZ",errors);
    numberAt(feature.spreadX,p+".spreadX",errors,{min:Number.EPSILON});
    numberAt(feature.spreadZ,p+".spreadZ",errors,{min:Number.EPSILON});
  });
};
const validateScaleRange=(value:unknown,path:string,errors:string[])=>{
  const items=arrayAt(value,path,errors);
  if(items.length!==2){errors.push(path+" must be a [minimum, maximum] pair");return;}
  const min=numberAt(items[0],path+"[0]",errors,{min:Number.EPSILON});
  const max=numberAt(items[1],path+"[1]",errors,{min:Number.EPSILON});
  if(Number.isFinite(min)&&Number.isFinite(max)&&min>max)errors.push(path+" minimum must not exceed maximum");
};
const validateUniqueIds=(ids:unknown,path:string,errors:string[]):string[]=>{
  const values=arrayAt(ids,path,errors).map((id,index)=>stringAt(id,path+"["+index+"]",errors));
  if(new Set(values).size!==values.length)errors.push(path+" must not contain duplicate asset IDs");
  return values;
};

/** Returns every configuration problem found, rather than stopping at the first one. */
export const validateForestConfig=(config:unknown,options:ForestConfigValidationOptions={}):string[]=>{
  const errors:string[]=[];
  const root=objectAt(config,"config",errors);
  const world=objectAt(root.world,"world",errors);
  const bounds=objectAt(world.bounds,"world.bounds",errors);
  const minX=numberAt(bounds.minX,"world.bounds.minX",errors);
  const maxX=numberAt(bounds.maxX,"world.bounds.maxX",errors);
  const minZ=numberAt(bounds.minZ,"world.bounds.minZ",errors);
  const maxZ=numberAt(bounds.maxZ,"world.bounds.maxZ",errors);
  if(Number.isFinite(minX)&&Number.isFinite(maxX)&&minX>=maxX)errors.push("world.bounds.minX must be less than maxX");
  if(Number.isFinite(minZ)&&Number.isFinite(maxZ)&&minZ>=maxZ)errors.push("world.bounds.minZ must be less than maxZ");

  const terrain=objectAt(world.terrain,"world.terrain",errors);
  arrayAt(terrain.ridges,"world.terrain.ridges",errors).forEach((entry,index)=>{
    const p="world.terrain.ridges["+index+"]",ridge=objectAt(entry,p,errors);
    numberAt(ridge.amplitude,p+".amplitude",errors);
    numberAt(ridge.centerX,p+".centerX",errors);
    numberAt(ridge.zSlope,p+".zSlope",errors);
    numberAt(ridge.widthSquared,p+".widthSquared",errors,{min:Number.EPSILON});
  });
  validateGaussianFeatures(terrain.hills,"world.terrain.hills",errors);
  validateGaussianFeatures(terrain.depressions,"world.terrain.depressions",errors);
  validateWaves(terrain.rollingWaves,"world.terrain.rollingWaves",errors);
  validateWaves(terrain.detailWaves,"world.terrain.detailWaves",errors);

  const density=objectAt(world.density,"world.density",errors);
  const densityBase=numberAt(density.base,"world.density.base",errors,{min:0,max:1});
  validateWaves(density.waves,"world.density.waves",errors);
  validateGaussianFeatures(density.clusters,"world.density.clusters",errors);
  validateGaussianFeatures(density.clearings,"world.density.clearings",errors);
  const densityMin=numberAt(density.min,"world.density.min",errors,{min:0,max:1});
  const densityMax=numberAt(density.max,"world.density.max",errors,{min:0,max:1});
  if(Number.isFinite(densityMin)&&Number.isFinite(densityMax)&&densityMin>densityMax)
    errors.push("world.density.min must not exceed max");
  if(Number.isFinite(densityBase)&&Number.isFinite(densityMin)&&Number.isFinite(densityMax)
    &&(densityBase<densityMin||densityBase>densityMax))
    errors.push("world.density.base should be within the configured density clamp");

  const path=objectAt(world.path,"world.path",errors);
  const pathStart=numberAt(path.startZ,"world.path.startZ",errors);
  const pathEnd=numberAt(path.endZ,"world.path.endZ",errors);
  if(Number.isFinite(pathStart)&&Number.isFinite(pathEnd)&&pathStart>=pathEnd)
    errors.push("world.path.startZ must be less than endZ");
  const pathSegments=integerAt(path.segments,"world.path.segments",errors,2,4096);
  const centerOffset=numberAt(path.centerOffset,"world.path.centerOffset",errors);
  const centerWaves=arrayAt(path.centerWaves,"world.path.centerWaves",errors);
  centerWaves.forEach((entry,index)=>{
    const p="world.path.centerWaves["+index+"]",wave=objectAt(entry,p,errors);
    numberAt(wave.amplitude,p+".amplitude",errors);
    numberAt(wave.frequency,p+".frequency",errors);
    numberAt(wave.phase,p+".phase",errors);
  });
  const halfWidthBase=numberAt(path.halfWidthBase,"world.path.halfWidthBase",errors,{min:Number.EPSILON});
  const widthWaves=arrayAt(path.widthWaves,"world.path.widthWaves",errors);
  widthWaves.forEach((entry,index)=>{
    const p="world.path.widthWaves["+index+"]",wave=objectAt(entry,p,errors);
    numberAt(wave.amplitude,p+".amplitude",errors);
    numberAt(wave.frequency,p+".frequency",errors);
    numberAt(wave.phase,p+".phase",errors);
  });
  const edgeWaves=arrayAt(path.edgeWaves,"world.path.edgeWaves",errors);
  edgeWaves.forEach((entry,index)=>{
    const p="world.path.edgeWaves["+index+"]",wave=objectAt(entry,p,errors);
    numberAt(wave.amplitude,p+".amplitude",errors);
    numberAt(wave.frequency,p+".frequency",errors);
    numberAt(wave.phase,p+".phase",errors);
    if(wave.shape!=="sin"&&wave.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
  const treeClearance=numberAt(path.treeClearance,"world.path.treeClearance",errors,{min:0});
  const understoryClearance=numberAt(path.understoryClearance,"world.path.understoryClearance",errors,{min:0});
  numberAt(path.surfaceOffset,"world.path.surfaceOffset",errors);

  const placement=objectAt(root.placement,"placement",errors);
  const trees=objectAt(placement.trees,"placement.trees",errors);
  const treeCount=integerAt(trees.count,"placement.trees.count",errors,0,50000);
  const treeAttempts=integerAt(trees.attempts,"placement.trees.attempts",errors,1,2000000);
  if(Number.isFinite(treeCount)&&Number.isFinite(treeAttempts)&&treeAttempts<treeCount)
    errors.push("placement.trees.attempts must be at least the requested tree count");
  integerAt(trees.seed,"placement.trees.seed",errors,0,0xffffffff);
  const treeCellSize=numberAt(trees.cellSize,"placement.trees.cellSize",errors,{min:Number.EPSILON});
  const treeNeighbours=integerAt(trees.neighbourCells,"placement.trees.neighbourCells",errors,0,100);
  const treeRadius=numberAt(trees.spacingRadiusBase,"placement.trees.spacingRadiusBase",errors,{min:Number.EPSILON});
  const treeDensityFactor=numberAt(trees.spacingDensityFactor,"placement.trees.spacingDensityFactor",errors,{min:0});
  const densityAcceptance=probabilityAt(trees.densityAcceptance,"placement.trees.densityAcceptance",errors);
  if(Number.isFinite(treeCount)&&treeCount>0&&Number.isFinite(densityAcceptance)&&densityAcceptance===0)
    errors.push("placement.trees.densityAcceptance must be greater than zero when trees are requested");
  if(Number.isFinite(treeCount)&&treeCount>0&&Number.isFinite(densityMax)&&densityMax<=0)
    errors.push("world.density.max must be greater than zero when trees are requested");
  probabilityAt(trees.youngProbability,"placement.trees.youngProbability",errors);
  validateScaleRange(trees.youngScale,"placement.trees.youngScale",errors);
  validateScaleRange(trees.matureScale,"placement.trees.matureScale",errors);
  const minTreeRadius=treeRadius+(Number.isFinite(densityMax)?(1-densityMax):0)*treeDensityFactor;
  const maxTreeRadius=treeRadius+(Number.isFinite(densityMin)?(1-densityMin):0)*treeDensityFactor;
  if(Number.isFinite(treeCellSize)&&treeCellSize>0&&Number.isFinite(maxTreeRadius)
    &&Number.isFinite(treeNeighbours)&&treeNeighbours<Math.ceil(maxTreeRadius/treeCellSize))
    errors.push("placement.trees.neighbourCells is too small for the maximum tree spacing radius and cellSize");
  if([minX,maxX,minZ,maxZ,minTreeRadius].every(Number.isFinite)&&minTreeRadius>0
    &&Number.isFinite(treeCount)){
    const area=(maxX-minX)*(maxZ-minZ);
    const packingLimit=area*0.9069/(Math.PI*(minTreeRadius/2)**2);
    if(treeCount>packingLimit)errors.push("placement.trees.count exceeds the approximate spacing capacity of the world bounds");
  }

  const understory=objectAt(placement.understory,"placement.understory",errors);
  const groundCount=integerAt(understory.count,"placement.understory.count",errors,0,200000);
  const groundAttempts=integerAt(understory.attempts,"placement.understory.attempts",errors,1,4000000);
  if(Number.isFinite(groundCount)&&Number.isFinite(groundAttempts)&&groundAttempts<groundCount)
    errors.push("placement.understory.attempts must be at least the requested ground-asset count");
  integerAt(understory.seed,"placement.understory.seed",errors,0,0xffffffff);
  const clusteredProbability=probabilityAt(understory.clusteredProbability,"placement.understory.clusteredProbability",errors);
  numberAt(understory.adjacentDistanceRadiusFactor,"placement.understory.adjacentDistanceRadiusFactor",errors,{min:0});
  numberAt(understory.adjacentDistanceJitter,"placement.understory.adjacentDistanceJitter",errors,{min:0});
  const openMaxDensity=probabilityAt(understory.openMaxDensity,"placement.understory.openMaxDensity",errors);
  probabilityAt(understory.openAcceptance,"placement.understory.openAcceptance",errors);
  const minimumUnderstoryDensity=probabilityAt(understory.minimumDensity,"placement.understory.minimumDensity",errors);
  if(Number.isFinite(groundCount)&&groundCount>0&&Number.isFinite(minimumUnderstoryDensity)&&Number.isFinite(densityMax)
    &&minimumUnderstoryDensity>densityMax)
    errors.push("placement.understory.minimumDensity cannot exceed world.density.max");
  probabilityAt(understory.clusteredRejectionProbability,"placement.understory.clusteredRejectionProbability",errors);
  const underCellSize=numberAt(understory.cellSize,"placement.understory.cellSize",errors,{min:Number.EPSILON});
  const underNeighbours=integerAt(understory.neighbourCells,"placement.understory.neighbourCells",errors,0,100);
  const underSpacing=numberAt(understory.minimumSpacing,"placement.understory.minimumSpacing",errors,{min:Number.EPSILON});
  numberAt(understory.heightOffset,"placement.understory.heightOffset",errors);
  numberAt(understory.placementRadius,"placement.understory.placementRadius",errors,{min:Number.EPSILON});
  if(Number.isFinite(underCellSize)&&underCellSize>0&&Number.isFinite(underSpacing)
    &&Number.isFinite(underNeighbours)&&underNeighbours<Math.ceil(underSpacing/underCellSize))
    errors.push("placement.understory.neighbourCells is too small for minimumSpacing and cellSize");
  if(Number.isFinite(groundCount)&&groundCount>0&&Number.isFinite(treeCount)&&treeCount===0
    &&Number.isFinite(clusteredProbability)&&clusteredProbability>0)
    errors.push("placement.understory requires trees when clusteredProbability is greater than zero");
  if(Number.isFinite(groundCount)&&groundCount>0&&Number.isFinite(clusteredProbability)&&clusteredProbability===0
    &&Number.isFinite(openMaxDensity)&&Number.isFinite(densityMin)&&openMaxDensity<densityMin)
    errors.push("placement.understory.openMaxDensity is below the minimum world density, so open-ground placement cannot succeed");

  const assets=objectAt(placement.assets,"placement.assets",errors);
  integerAt(assets.seed,"placement.assets.seed",errors,0,0xffffffff);
  const deciduous=validateUniqueIds(assets.deciduousModels,"placement.assets.deciduousModels",errors);
  const conifers=validateUniqueIds(assets.coniferModels,"placement.assets.coniferModels",errors);
  if(deciduous.length===0)errors.push("placement.assets.deciduousModels must not be empty");
  if(conifers.length===0)errors.push("placement.assets.coniferModels must not be empty");
  const pineBase=numberAt(assets.pineChanceBase,"placement.assets.pineChanceBase",errors);
  const pineFactor=numberAt(assets.pineChanceDensityFactor,"placement.assets.pineChanceDensityFactor",errors);
  if(Number.isFinite(pineBase)&&Number.isFinite(pineFactor)&&Number.isFinite(densityMin)&&Number.isFinite(densityMax)){
    const low=pineBase+densityMin*pineFactor,high=pineBase+densityMax*pineFactor;
    if(Math.min(low,high)<0||Math.max(low,high)>1)
      errors.push("placement.assets pine probability must stay between 0 and 1 across the density range");
  }
  const foliageColors=arrayAt(assets.foliageColors,"placement.assets.foliageColors",errors);
  if(foliageColors.length===0)errors.push("placement.assets.foliageColors must not be empty");
  foliageColors.forEach((value,index)=>colorAt(value,"placement.assets.foliageColors["+index+"]",errors));
  probabilityAt(assets.denseDensityThreshold,"placement.assets.denseDensityThreshold",errors);
  const groundAssets=arrayAt(assets.groundAssets,"placement.assets.groundAssets",errors);
  if(groundAssets.length===0)errors.push("placement.assets.groundAssets must not be empty");
  const groundIds:string[]=[];
  let denseWeightTotal=0,openWeightTotal=0;
  groundAssets.forEach((entry,index)=>{
    const p="placement.assets.groundAssets["+index+"]",asset=objectAt(entry,p,errors);
    groundIds.push(stringAt(asset.id,p+".id",errors));
    const denseWeight=numberAt(asset.denseWeight,p+".denseWeight",errors,{min:0});
    const openWeight=numberAt(asset.openWeight,p+".openWeight",errors,{min:0});
    if(Number.isFinite(denseWeight))denseWeightTotal+=denseWeight;
    if(Number.isFinite(openWeight))openWeightTotal+=openWeight;
    validateScaleRange(asset.denseScale,p+".denseScale",errors);
    validateScaleRange(asset.openScale,p+".openScale",errors);
  });
  if(new Set(groundIds).size!==groundIds.length)errors.push("placement.assets.groundAssets must not contain duplicate IDs");
  if(denseWeightTotal<=0)errors.push("placement.assets dense ground weights must have a positive total");
  if(openWeightTotal<=0)errors.push("placement.assets open ground weights must have a positive total");

  const allAssetIds=[...deciduous,...conifers,...groundIds];
  for(const id of allAssetIds){
    if(options.catalogueIds&&!options.catalogueIds.has(id))errors.push("asset ID is missing from the shared catalogue: "+id);
    if(options.compositionAssetIds&&!options.compositionAssetIds.has(id))errors.push("asset ID is missing from this composition's assets.json manifest: "+id);
  }

  const presentation=objectAt(root.presentation,"presentation",errors);
  const ground=objectAt(presentation.ground,"presentation.ground",errors);
  const groundSize=ground.size;
  tupleAt(groundSize,"presentation.ground.size",errors,2,Number.EPSILON);
  const groundSegments=ground.segments;
  tupleAt(groundSegments,"presentation.ground.segments",errors,2,1);
  if(Array.isArray(groundSegments)){
    const sx=groundSegments[0],sz=groundSegments[1];
    if(typeof sx==="number"&&typeof sz==="number"&&sx*sz>1000000)
      errors.push("presentation.ground.segments may create more than one million cells");
    for(const [index,value] of [sx,sz].entries())if(typeof value==="number"&&!Number.isInteger(value))
      errors.push("presentation.ground.segments["+index+"] must be an integer");
  }
  for(const key of ["clearingColor","woodlandColor","deepWoodlandColor","soilColor"])
    colorAt(ground[key],"presentation.ground."+key,errors);
  const woodlandRange=arrayAt(ground.woodlandBlendRange,"presentation.ground.woodlandBlendRange",errors);
  const deepRange=arrayAt(ground.deepBlendRange,"presentation.ground.deepBlendRange",errors);
  for(const [values,pathName] of [[woodlandRange,"presentation.ground.woodlandBlendRange"],[deepRange,"presentation.ground.deepBlendRange"]] as const){
    if(values.length!==2)errors.push(pathName+" must be a two-value range");
    values.forEach((value,index)=>numberAt(value,pathName+"["+index+"]",errors,{min:0,max:1}));
    if(values.length===2&&typeof values[0]==="number"&&typeof values[1]==="number"&&values[0]>values[1])
      errors.push(pathName+" minimum must not exceed maximum");
  }
  numberAt(ground.deepBlendStrength,"presentation.ground.deepBlendStrength",errors,{min:0,max:1});
  validateWaves(ground.soilWaves,"presentation.ground.soilWaves",errors);
  numberAt(ground.soilVariationScale,"presentation.ground.soilVariationScale",errors,{min:0});
  numberAt(ground.soilVariationOffset,"presentation.ground.soilVariationOffset",errors,{min:0});
  numberAt(ground.soilVariationMax,"presentation.ground.soilVariationMax",errors,{min:0,max:1});

  const pathPresentation=objectAt(presentation.path,"presentation.path",errors);
  colorAt(pathPresentation.color,"presentation.path.color",errors);
  const atmosphere=objectAt(presentation.atmosphere,"presentation.atmosphere",errors);
  colorAt(atmosphere.background,"presentation.atmosphere.background",errors);
  colorAt(atmosphere.fogColor,"presentation.atmosphere.fogColor",errors);
  const fogNear=numberAt(atmosphere.fogNear,"presentation.atmosphere.fogNear",errors,{min:0});
  const fogFar=numberAt(atmosphere.fogFar,"presentation.atmosphere.fogFar",errors,{min:0});
  if(Number.isFinite(fogNear)&&Number.isFinite(fogFar)&&fogFar<=fogNear)
    errors.push("presentation.atmosphere.fogFar must be greater than fogNear");

  const lighting=objectAt(presentation.lighting,"presentation.lighting",errors);
  colorAt(lighting.hemisphereSky,"presentation.lighting.hemisphereSky",errors);
  colorAt(lighting.hemisphereGround,"presentation.lighting.hemisphereGround",errors);
  numberAt(lighting.hemisphereIntensity,"presentation.lighting.hemisphereIntensity",errors,{min:0});
  numberAt(lighting.ambientIntensity,"presentation.lighting.ambientIntensity",errors,{min:0});
  tupleAt(lighting.keyPosition,"presentation.lighting.keyPosition",errors,3);
  numberAt(lighting.keyIntensity,"presentation.lighting.keyIntensity",errors,{min:0});
  colorAt(lighting.keyColor,"presentation.lighting.keyColor",errors);
  tupleAt(lighting.fillPosition,"presentation.lighting.fillPosition",errors,3);
  numberAt(lighting.fillIntensity,"presentation.lighting.fillIntensity",errors,{min:0});
  colorAt(lighting.fillColor,"presentation.lighting.fillColor",errors);

  const camera=objectAt(presentation.camera,"presentation.camera",errors);
  const cameraNear=numberAt(camera.near,"presentation.camera.near",errors,{min:Number.EPSILON});
  const cameraFar=numberAt(camera.far,"presentation.camera.far",errors,{min:Number.EPSILON});
  if(Number.isFinite(cameraNear)&&Number.isFinite(cameraFar)&&cameraFar<=cameraNear)
    errors.push("presentation.camera.far must be greater than near");
  numberAt(camera.initialFov,"presentation.camera.initialFov",errors,{min:Number.EPSILON,max:179});
  tupleAt(camera.initialPosition,"presentation.camera.initialPosition",errors,3);
  const views=arrayAt(camera.views,"presentation.camera.views",errors);
  if(views.length===0)errors.push("presentation.camera.views must not be empty");
  views.forEach((entry,index)=>{
    const p="presentation.camera.views["+index+"]",view=objectAt(entry,p,errors);
    stringAt(view.name,p+".name",errors);
    tupleAt(view.position,p+".position",errors,3);
    tupleAt(view.target,p+".target",errors,3);
    numberAt(view.fov,p+".fov",errors,{min:Number.EPSILON,max:179});
    if(view.groundViewOffset!==undefined)tupleAt(view.groundViewOffset,p+".groundViewOffset",errors,3);
    if(view.top!==undefined&&typeof view.top!=="boolean")errors.push(p+".top must be a boolean");
    if(view.groundFocus!==undefined&&typeof view.groundFocus!=="boolean")errors.push(p+".groundFocus must be a boolean");
  });

  // Check that the generated path remains positive-width and fits on the configured ground plane.
  if([pathStart,pathEnd,halfWidthBase,centerOffset].every(Number.isFinite)
    &&Number.isFinite(pathSegments)&&pathSegments>0
    &&Array.isArray(groundSize)&&typeof groundSize[0]==="number"&&typeof groundSize[1]==="number"){
    const halfGroundWidth=groundSize[0]/2,halfGroundDepth=groundSize[1]/2;
    if(pathStart< -halfGroundDepth||pathEnd>halfGroundDepth)
      errors.push("world.path startZ/endZ must fit inside the presentation ground depth");
    const steps=Math.min(pathSegments,4096);
    for(let i=0;i<=steps;i++){
      const z=pathStart+(pathEnd-pathStart)*i/steps;
      const center=centerOffset+centerWaves.reduce<number>((sum,entry)=>{
        const wave=entry as Dictionary;
        const amplitude=typeof wave.amplitude==="number"?wave.amplitude:0;
        const frequency=typeof wave.frequency==="number"?wave.frequency:0;
        const phase=typeof wave.phase==="number"?wave.phase:0;
        return sum+amplitude*Math.sin(z*frequency+phase);
      },0);
      const half=halfWidthBase+widthWaves.reduce<number>((sum,entry)=>{
        const wave=entry as Dictionary;
        const amplitude=typeof wave.amplitude==="number"?wave.amplitude:0;
        const frequency=typeof wave.frequency==="number"?wave.frequency:0;
        const phase=typeof wave.phase==="number"?wave.phase:0;
        return sum+amplitude*Math.sin(z*frequency+phase);
      },0);
      const edge=edgeWaves.reduce<number>((sum,entry)=>{
        const wave=entry as Dictionary;
        const amplitude=typeof wave.amplitude==="number"?wave.amplitude:0;
        const frequency=typeof wave.frequency==="number"?wave.frequency:0;
        const phase=typeof wave.phase==="number"?wave.phase:0;
        const shape=wave.shape==="cos"?Math.cos(z*frequency+phase):Math.sin(z*frequency+phase);
        return sum+amplitude*shape;
      },0);
      if(half<=0){errors.push("world.path width becomes zero or negative near z="+z.toFixed(2));break;}
      if(Math.abs(center+edge)+half>halfGroundWidth){
        errors.push("world.path extends beyond the presentation ground width near z="+z.toFixed(2));break;
      }
    }
  }
  if([minX,maxX,minZ,maxZ].every(Number.isFinite)&&Array.isArray(groundSize)
    &&typeof groundSize[0]==="number"&&typeof groundSize[1]==="number"
    &&(minX< -groundSize[0]/2||maxX>groundSize[0]/2||minZ< -groundSize[1]/2||maxZ>groundSize[1]/2))
    errors.push("world.bounds must fit inside the presentation ground size");

  // Clearances are owned by the path configuration and must be usable by placement.
  if(Number.isFinite(treeClearance)&&treeClearance<0)errors.push("world.path.treeClearance must not be negative");
  if(Number.isFinite(understoryClearance)&&understoryClearance<0)errors.push("world.path.understoryClearance must not be negative");

  return errors;
};

export const assertForestConfigValid=(config:ForestConfig,options:ForestConfigValidationOptions={}):void=>{
  const errors=validateForestConfig(config,options);
  if(errors.length>0)throw new Error("Invalid forest configuration:\n- "+errors.join("\n- "));
};
