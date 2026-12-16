import type {EnvironmentBounds} from "./environment-world.ts";

type RecordValue=Record<string,unknown>;
const record=(value:unknown):value is RecordValue=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);

const number=(value:unknown,path:string,errors:string[],minimum?:number,maximum?:number,integer=false):number=>{
  if(!finite(value)){errors.push(path+" must be a finite number");return Number.NaN;}
  if(minimum!==undefined&&value<minimum)errors.push(path+" must be at least "+minimum);
  if(maximum!==undefined&&value>maximum)errors.push(path+" must be at most "+maximum);
  if(integer&&!Number.isInteger(value))errors.push(path+" must be an integer");
  return value;
};
const object=(value:unknown,path:string,errors:string[]):RecordValue=>{
  if(!record(value)){errors.push(path+" must be an object");return {};}
  return value;
};
const array=(value:unknown,path:string,errors:string[]):unknown[]=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return [];}
  return value;
};
const probability=(value:unknown,path:string,errors:string[])=>
  number(value,path,errors,0,1);

const waves=(value:unknown,path:string,errors:string[])=>{
  array(value,path,errors).forEach((entry,index)=>{
    const p=path+"["+index+"]",wave=object(entry,p,errors);
    number(wave.amplitude,p+".amplitude",errors);
    if(wave.xFrequency!==undefined)number(wave.xFrequency,p+".xFrequency",errors);
    number(wave.zFrequency,p+".zFrequency",errors);
    if(wave.phase!==undefined)number(wave.phase,p+".phase",errors);
    if(wave.shape!=="sin"&&wave.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
};
const gaussians=(value:unknown,path:string,errors:string[])=>{
  array(value,path,errors).forEach((entry,index)=>{
    const p=path+"["+index+"]",feature=object(entry,p,errors);
    number(feature.strength,p+".strength",errors,0);
    number(feature.centerX,p+".centerX",errors);
    number(feature.centerZ,p+".centerZ",errors);
    number(feature.spreadX,p+".spreadX",errors,Number.EPSILON);
    number(feature.spreadZ,p+".spreadZ",errors,Number.EPSILON);
  });
};
const validateBounds=(value:unknown,path:string,errors:string[]):EnvironmentBounds|undefined=>{
  const bounds=object(value,path,errors);
  const minX=number(bounds.minX,path+".minX",errors);
  const maxX=number(bounds.maxX,path+".maxX",errors);
  const minZ=number(bounds.minZ,path+".minZ",errors);
  const maxZ=number(bounds.maxZ,path+".maxZ",errors);
  if(Number.isFinite(minX)&&Number.isFinite(maxX)&&minX>=maxX)errors.push(path+".minX must be less than maxX");
  if(Number.isFinite(minZ)&&Number.isFinite(maxZ)&&minZ>=maxZ)errors.push(path+".minZ must be less than maxZ");
  return [minX,maxX,minZ,maxZ].every(Number.isFinite)?{minX,maxX,minZ,maxZ}:undefined;
};

/** Validates shared world fields, named scatter-layer contracts, and the common config envelope. */
export const validateEnvironmentConfig=(value:unknown):string[]=>{
  const errors:string[]=[];
  const config=object(value,"config",errors);
  const world=object(config.world,"world",errors);
  const bounds=validateBounds(world.bounds,"world.bounds",errors);

  const terrain=object(world.terrain,"world.terrain",errors);
  array(terrain.ridges,"world.terrain.ridges",errors).forEach((entry,index)=>{
    const p="world.terrain.ridges["+index+"]",ridge=object(entry,p,errors);
    number(ridge.amplitude,p+".amplitude",errors);
    number(ridge.centerX,p+".centerX",errors);
    number(ridge.zSlope,p+".zSlope",errors);
    number(ridge.widthSquared,p+".widthSquared",errors,Number.EPSILON);
  });
  gaussians(terrain.hills,"world.terrain.hills",errors);
  gaussians(terrain.depressions,"world.terrain.depressions",errors);
  waves(terrain.rollingWaves,"world.terrain.rollingWaves",errors);
  waves(terrain.detailWaves,"world.terrain.detailWaves",errors);

  const density=object(world.density,"world.density",errors);
  const densityBase=number(density.base,"world.density.base",errors,0,1);
  waves(density.waves,"world.density.waves",errors);
  gaussians(density.clusters,"world.density.clusters",errors);
  gaussians(density.clearings,"world.density.clearings",errors);
  const densityMin=probability(density.min,"world.density.min",errors);
  const densityMax=probability(density.max,"world.density.max",errors);
  if(Number.isFinite(densityMin)&&Number.isFinite(densityMax)&&densityMin>densityMax)
    errors.push("world.density.min must not exceed max");
  if(Number.isFinite(densityBase)&&Number.isFinite(densityMin)&&Number.isFinite(densityMax)
    &&(densityBase<densityMin||densityBase>densityMax))
    errors.push("world.density.base should be within the configured density clamp");

  const corridor=object(world.corridor,"world.corridor",errors);
  const startZ=number(corridor.startZ,"world.corridor.startZ",errors);
  const endZ=number(corridor.endZ,"world.corridor.endZ",errors);
  if(Number.isFinite(startZ)&&Number.isFinite(endZ)&&startZ>=endZ)
    errors.push("world.corridor.startZ must be less than endZ");
  const segments=number(corridor.segments,"world.corridor.segments",errors,2,4096,true);
  const centerOffset=number(corridor.centerOffset,"world.corridor.centerOffset",errors);
  const halfWidth=number(corridor.halfWidthBase,"world.corridor.halfWidthBase",errors,Number.EPSILON);
  const centerWaves=array(corridor.centerWaves,"world.corridor.centerWaves",errors);
  const widthWaves=array(corridor.widthWaves,"world.corridor.widthWaves",errors);
  for(const [entries,name] of [[centerWaves,"centerWaves"],[widthWaves,"widthWaves"]] as const){
    entries.forEach((entry,index)=>{
      const p="world.corridor."+name+"["+index+"]",wave=object(entry,p,errors);
      number(wave.amplitude,p+".amplitude",errors);
      number(wave.frequency,p+".frequency",errors);
      number(wave.phase,p+".phase",errors);
    });
  }
  const edgeWaves=array(corridor.edgeWaves,"world.corridor.edgeWaves",errors);
  edgeWaves.forEach((entry,index)=>{
    const p="world.corridor.edgeWaves["+index+"]",wave=object(entry,p,errors);
    number(wave.amplitude,p+".amplitude",errors);
    number(wave.frequency,p+".frequency",errors);
    number(wave.phase,p+".phase",errors);
    if(wave.shape!=="sin"&&wave.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
  number(corridor.surfaceOffset,"world.corridor.surfaceOffset",errors);
  if([startZ,endZ,halfWidth,centerOffset].every(Number.isFinite)&&Number.isFinite(segments)
    &&Array.isArray(centerWaves)&&Array.isArray(widthWaves)&&Array.isArray(edgeWaves)){
    const ground=record(config.presentation)&&record(config.presentation.ground)?config.presentation.ground:undefined;
    const groundWidth=ground&&Array.isArray(ground.size)&&finite(ground.size[0])?ground.size[0]:undefined;
    const groundDepth=ground&&Array.isArray(ground.size)&&finite(ground.size[1])?ground.size[1]:undefined;
    if(groundDepth!==undefined&&(startZ< -groundDepth/2||endZ>groundDepth/2))
      errors.push("world.corridor startZ/endZ must fit inside the presentation ground depth");
    const steps=Math.min(segments,4096);
    for(let i=0;i<=steps;i++){
      const z=startZ+(endZ-startZ)*i/steps;
      const sumWaves=(entries:unknown[],shape:"sin"|"cos"="sin")=>entries.reduce<number>((sum,entry)=>{
        if(!record(entry)||![entry.amplitude,entry.frequency,entry.phase].every(finite))return sum;
        const angle=z*(entry.frequency as number)+(entry.phase as number);
        const value=shape==="sin"?Math.sin(angle):(entry.shape==="cos"?Math.cos(angle):Math.sin(angle));
        return sum+(entry.amplitude as number)*value;
      },0);
      const width=halfWidth+sumWaves(widthWaves);
      const center=centerOffset+sumWaves(centerWaves);
      const edge= sumWaves(edgeWaves,"cos");
      if(width<=0){errors.push("world.corridor width becomes zero or negative near z="+z.toFixed(2));break;}
      if(groundWidth!==undefined&&Math.abs(center+edge)+width>groundWidth/2){
        errors.push("world.corridor extends beyond the presentation ground width near z="+z.toFixed(2));break;
      }
    }
  }

  const layers=object(config.scatterLayers,"scatterLayers",errors);
  const layerNames=Object.keys(layers);
  if(layerNames.length===0)errors.push("scatterLayers must define at least one named layer");
  for(const name of layerNames){
    const path="scatterLayers."+name,layer=object(layers[name],path,errors);
    const count=number(layer.count,path+".count",errors,0,200000,true);
    const attempts=number(layer.attempts,path+".attempts",errors,1,4000000,true);
    if(Number.isFinite(count)&&Number.isFinite(attempts)&&attempts<count)
      errors.push(path+".attempts must be at least count");
    number(layer.seed,path+".seed",errors,0,0xffffffff,true);
    const cellSize=number(layer.cellSize,path+".cellSize",errors,Number.EPSILON);
    const neighbourCells=number(layer.neighbourCells,path+".neighbourCells",errors,0,100,true);
    const layerBounds=layer.bounds===undefined?bounds:validateBounds(layer.bounds,path+".bounds",errors);
    if(bounds&&layerBounds
      &&(layerBounds.minX<bounds.minX||layerBounds.maxX>bounds.maxX
        ||layerBounds.minZ<bounds.minZ||layerBounds.maxZ>bounds.maxZ))
      errors.push(path+".bounds must be contained within world.bounds");
    const spacing=layer.minimumSpacing;
    let maximumSpacing=Number.NaN;
    if(finite(spacing)){
      maximumSpacing=number(spacing,path+".minimumSpacing",errors,Number.EPSILON);
    }else{
      const rule=object(spacing,path+".minimumSpacing",errors);
      const base=number(rule.base,path+".minimumSpacing.base",errors,Number.EPSILON);
      const factor=number(rule.densityFactor,path+".minimumSpacing.densityFactor",errors,0);
      maximumSpacing=base+(1-(Number.isFinite(densityMin)?densityMin:0))*factor;
    }
    const acceptance=object(layer.densityAcceptance,path+".densityAcceptance",errors);
    if(acceptance.mode==="fixed"){
      probability(acceptance.probability,path+".densityAcceptance.probability",errors);
    }else if(acceptance.mode==="density-scaled"){
      probability(acceptance.multiplier,path+".densityAcceptance.multiplier",errors);
    }else if(acceptance.mode==="open-clustered"){
      probability(acceptance.openMaxDensity,path+".densityAcceptance.openMaxDensity",errors);
      probability(acceptance.openProbability,path+".densityAcceptance.openProbability",errors);
      const minimum=probability(acceptance.minimumDensity,path+".densityAcceptance.minimumDensity",errors);
      probability(acceptance.clusteredAcceptance,path+".densityAcceptance.clusteredAcceptance",errors);
      if(Number.isFinite(minimum)&&Number.isFinite(densityMax)&&minimum>densityMax)
        errors.push(path+".densityAcceptance.minimumDensity cannot exceed world.density.max");
    }else errors.push(path+".densityAcceptance.mode must be fixed, density-scaled, or open-clustered");
    number(layer.corridorClearance,path+".corridorClearance",errors,0);
    number(layer.heightOffset,path+".heightOffset",errors);
    if(layer.placementRadius!==undefined)number(layer.placementRadius,path+".placementRadius",errors,Number.EPSILON);
    else if(typeof spacing==="number")errors.push(path+".placementRadius is required when minimumSpacing is fixed");
    if(Number.isFinite(cellSize)&&cellSize>0&&Number.isFinite(maximumSpacing)
      &&Number.isFinite(neighbourCells)&&neighbourCells<Math.ceil(maximumSpacing/cellSize))
      errors.push(path+".neighbourCells is too small for minimumSpacing and cellSize");
    const cluster=layer.clusterAround;
    if(cluster!==undefined){
      const clusterConfig=object(cluster,path+".clusterAround",errors);
      if(typeof clusterConfig.layer!=="string"||clusterConfig.layer.trim().length===0)
        errors.push(path+".clusterAround.layer must name another scatter layer");
      probability(clusterConfig.probability,path+".clusterAround.probability",errors);
      const distance=object(clusterConfig.distance,path+".clusterAround.distance",errors);
      number(distance.radiusFactor,path+".clusterAround.distance.radiusFactor",errors,0);
      number(distance.jitter,path+".clusterAround.distance.jitter",errors,0);
      if(typeof clusterConfig.layer==="string"&&record(layers[clusterConfig.layer])){
        const source=layers[clusterConfig.layer] as RecordValue;
        if(finite(count)&&count>0&&finite(clusterConfig.probability)&&clusterConfig.probability>0
          &&finite(source.count)&&source.count===0)
          errors.push(path+".clusterAround requires a non-empty source layer");
      }else if(typeof clusterConfig.layer==="string"){
        errors.push(path+".clusterAround.layer does not exist: "+clusterConfig.layer);
      }
    }
  }

  const assets=object(config.assets,"assets",errors);
  if(Object.keys(assets).length===0)errors.push("assets must define an asset map");
  object(config.presentation,"presentation",errors);
  if(bounds&&record(config.presentation)&&record(config.presentation.ground)
    &&Array.isArray(config.presentation.ground.size)&&config.presentation.ground.size.length===2
    &&finite(config.presentation.ground.size[0])&&finite(config.presentation.ground.size[1])){
    const size=config.presentation.ground.size;
    if(bounds.minX<-(size[0] as number)/2||bounds.maxX>(size[0] as number)/2
      ||bounds.minZ<-(size[1] as number)/2||bounds.maxZ>(size[1] as number)/2)
      errors.push("world.bounds must fit inside the presentation ground size");
  }
  return errors;
};
