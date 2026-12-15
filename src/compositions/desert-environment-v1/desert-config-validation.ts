import type {DesertConfig} from "./desert-config";

export type DesertConfigValidationOptions={
  catalogueIds?:ReadonlySet<string>;
  compositionAssetIds?:ReadonlySet<string>;
};

const isRecord=(value:unknown):value is Record<string,unknown> =>
  typeof value==="object"&&value!==null&&!Array.isArray(value);
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const number=(value:unknown,path:string,errors:string[],minimum?:number)=>{
  if(!finite(value)){errors.push(path+" must be a finite number");return Number.NaN;}
  if(minimum!==undefined&&value<minimum)errors.push(path+" must be at least "+minimum);
  return value;
};
const integer=(value:unknown,path:string,errors:string[],minimum=0,maximum=1000000)=>{
  const result=number(value,path,errors,minimum);
  if(Number.isFinite(result)&&(!Number.isInteger(result)||result>maximum))
    errors.push(path+" must be an integer between "+minimum+" and "+maximum);
  return result;
};
const probability=(value:unknown,path:string,errors:string[])=>{
  const result=number(value,path,errors,0);
  if(Number.isFinite(result)&&result>1)errors.push(path+" must be between 0 and 1");
  return result;
};
const tuple=(value:unknown,path:string,errors:string[],length:number,minimum?:number)=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return;}
  if(value.length!==length)errors.push(path+" must contain exactly "+length+" values");
  value.forEach((entry,index)=>number(entry,path+"["+index+"]",errors,minimum));
};
const color=(value:unknown,path:string,errors:string[])=>{
  if(typeof value!=="string"||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value))
    errors.push(path+" must be a hexadecimal CSS colour");
};
const validateWaves=(value:unknown,path:string,errors:string[])=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return;}
  value.forEach((entry,index)=>{
    const p=path+"["+index+"]";
    if(!isRecord(entry)){errors.push(p+" must be an object");return;}
    number(entry.amplitude,p+".amplitude",errors);
    if(entry.xFrequency!==undefined)number(entry.xFrequency,p+".xFrequency",errors);
    number(entry.zFrequency,p+".zFrequency",errors);
    if(entry.phase!==undefined)number(entry.phase,p+".phase",errors);
    if(entry.shape!=="sin"&&entry.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
};
const validateGaussians=(value:unknown,path:string,errors:string[])=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return;}
  value.forEach((entry,index)=>{
    const p=path+"["+index+"]";
    if(!isRecord(entry)){errors.push(p+" must be an object");return;}
    number(entry.strength,p+".strength",errors,0);
    number(entry.centerX,p+".centerX",errors);
    number(entry.centerZ,p+".centerZ",errors);
    number(entry.spreadX,p+".spreadX",errors,Number.EPSILON);
    number(entry.spreadZ,p+".spreadZ",errors,Number.EPSILON);
  });
};

/** Validate runtime-critical desert settings before generating geometry or placements. */
export const validateDesertConfig=(value:unknown,options:DesertConfigValidationOptions={}):string[]=>{
  const errors:string[]=[];
  if(!isRecord(value)){return ["config must be an object"];}
  const world=value.world;
  if(!isRecord(world)){errors.push("world must be an object");return errors;}
  const bounds=world.bounds;
  if(!isRecord(bounds)){errors.push("world.bounds must be an object");return errors;}
  const minX=number(bounds.minX,"world.bounds.minX",errors);
  const maxX=number(bounds.maxX,"world.bounds.maxX",errors);
  const minZ=number(bounds.minZ,"world.bounds.minZ",errors);
  const maxZ=number(bounds.maxZ,"world.bounds.maxZ",errors);
  if(minX>=maxX)errors.push("world.bounds.minX must be less than maxX");
  if(minZ>=maxZ)errors.push("world.bounds.minZ must be less than maxZ");

  const terrain=world.terrain;
  if(!isRecord(terrain))errors.push("world.terrain must be an object");
  else{
    if(!Array.isArray(terrain.ridges))errors.push("world.terrain.ridges must be an array");
    else terrain.ridges.forEach((entry,index)=>{
      const p="world.terrain.ridges["+index+"]";
      if(!isRecord(entry)){errors.push(p+" must be an object");return;}
      number(entry.amplitude,p+".amplitude",errors);
      number(entry.centerX,p+".centerX",errors);
      number(entry.zSlope,p+".zSlope",errors);
      number(entry.widthSquared,p+".widthSquared",errors,Number.EPSILON);
    });
    validateGaussians(terrain.hills,"world.terrain.hills",errors);
    validateGaussians(terrain.depressions,"world.terrain.depressions",errors);
    validateWaves(terrain.rollingWaves,"world.terrain.rollingWaves",errors);
    validateWaves(terrain.detailWaves,"world.terrain.detailWaves",errors);
  }

  const density=world.density;
  let densityMin=Number.NaN,densityMax=Number.NaN;
  if(!isRecord(density))errors.push("world.density must be an object");
  else{
    const base=probability(density.base,"world.density.base",errors);
    validateWaves(density.waves,"world.density.waves",errors);
    validateGaussians(density.clusters,"world.density.clusters",errors);
    validateGaussians(density.clearings,"world.density.clearings",errors);
    densityMin=probability(density.min,"world.density.min",errors);
    densityMax=probability(density.max,"world.density.max",errors);
    if(densityMin>densityMax)errors.push("world.density.min must not exceed max");
    if(Number.isFinite(base)&&Number.isFinite(densityMin)&&Number.isFinite(densityMax)
      &&(base<densityMin||base>densityMax))
      errors.push("world.density.base should be within the configured density clamp");
  }

  const corridor=world.corridor;
  let startZ=Number.NaN,endZ=Number.NaN,segments=Number.NaN,halfWidth=Number.NaN;
  if(!isRecord(corridor))errors.push("world.corridor must be an object");
  else{
    startZ=number(corridor.startZ,"world.corridor.startZ",errors);
    endZ=number(corridor.endZ,"world.corridor.endZ",errors);
    if(startZ>=endZ)errors.push("world.corridor.startZ must be less than endZ");
    segments=integer(corridor.segments,"world.corridor.segments",errors,2,4096);
    number(corridor.centerOffset,"world.corridor.centerOffset",errors);
    halfWidth=number(corridor.halfWidthBase,"world.corridor.halfWidthBase",errors,Number.EPSILON);
    for(const key of ["centerWaves","widthWaves"]){
      const waves=corridor[key];
      if(!Array.isArray(waves)){errors.push("world.corridor."+key+" must be an array");continue;}
      waves.forEach((entry,index)=>{
        const p="world.corridor."+key+"["+index+"]";
        if(!isRecord(entry)){errors.push(p+" must be an object");return;}
        number(entry.amplitude,p+".amplitude",errors);
        number(entry.frequency,p+".frequency",errors);
        number(entry.phase,p+".phase",errors);
      });
    }
    const edgeWaves=corridor.edgeWaves;
    if(!Array.isArray(edgeWaves))errors.push("world.corridor.edgeWaves must be an array");
    else edgeWaves.forEach((entry,index)=>{
      const p="world.corridor.edgeWaves["+index+"]";
      if(!isRecord(entry)){errors.push(p+" must be an object");return;}
      number(entry.amplitude,p+".amplitude",errors);
      number(entry.frequency,p+".frequency",errors);
      number(entry.phase,p+".phase",errors);
      if(entry.shape!=="sin"&&entry.shape!=="cos")errors.push(p+".shape must be sin or cos");
    });
    number(corridor.surfaceOffset,"world.corridor.surfaceOffset",errors);
  }

  const placement=value.placement;
  let count=Number.NaN,cellSize=Number.NaN,neighbours=Number.NaN,minimumSpacing=Number.NaN;
  if(!isRecord(placement)||!isRecord(placement.rocks))errors.push("placement.rocks must be an object");
  else{
    const rocks=placement.rocks;
    count=integer(rocks.count,"placement.rocks.count",errors,0,200000);
    const attempts=integer(rocks.attempts,"placement.rocks.attempts",errors,1,4000000);
    if(Number.isFinite(count)&&Number.isFinite(attempts)&&attempts<count)
      errors.push("placement.rocks.attempts must be at least the requested rock count");
    integer(rocks.seed,"placement.rocks.seed",errors,0,0xffffffff);
    cellSize=number(rocks.cellSize,"placement.rocks.cellSize",errors,Number.EPSILON);
    neighbours=integer(rocks.neighbourCells,"placement.rocks.neighbourCells",errors,0,100);
    minimumSpacing=number(rocks.minimumSpacing,"placement.rocks.minimumSpacing",errors,Number.EPSILON);
    number(rocks.corridorClearance,"placement.rocks.corridorClearance",errors,0);
    probability(rocks.acceptance,"placement.rocks.acceptance",errors);
    number(rocks.heightOffset,"placement.rocks.heightOffset",errors);
    number(rocks.placementRadius,"placement.rocks.placementRadius",errors,Number.EPSILON);
    if(Number.isFinite(cellSize)&&cellSize>0&&Number.isFinite(minimumSpacing)
      &&Number.isFinite(neighbours)&&neighbours<Math.ceil(minimumSpacing/cellSize))
      errors.push("placement.rocks.neighbourCells is too small for minimumSpacing and cellSize");
    if(Number.isFinite(count)&&count>0&&Number.isFinite(rocks.acceptance)&&rocks.acceptance===0)
      errors.push("placement.rocks.acceptance must be greater than zero when rocks are requested");
  }

  const assets=value.assets;
  if(!isRecord(assets))errors.push("assets must be an object");
  else{
    integer(assets.seed,"assets.seed",errors,0,0xffffffff);
    if(!Array.isArray(assets.choices)||assets.choices.length===0)errors.push("assets.choices must not be empty");
    else{
      const ids:string[]=[];
      let totalWeight=0;
      assets.choices.forEach((entry,index)=>{
        const p="assets.choices["+index+"]";
        if(!isRecord(entry)){errors.push(p+" must be an object");return;}
        if(typeof entry.id!=="string"||entry.id.trim().length===0)errors.push(p+".id must be a non-empty string");
        else ids.push(entry.id);
        const weight=number(entry.weight,p+".weight",errors,0);
        if(Number.isFinite(weight))totalWeight+=weight;
        if(!Array.isArray(entry.scale)||entry.scale.length!==2){
          errors.push(p+".scale must be a [minimum, maximum] pair");
        }else{
          const minimum=number(entry.scale[0],p+".scale[0]",errors,Number.EPSILON);
          const maximum=number(entry.scale[1],p+".scale[1]",errors,Number.EPSILON);
          if(minimum>maximum)errors.push(p+".scale minimum must not exceed maximum");
        }
      });
      if(new Set(ids).size!==ids.length)errors.push("assets.choices must not contain duplicate IDs");
      if(totalWeight<=0)errors.push("assets.choices must have a positive total weight");
      for(const id of ids){
        if(options.catalogueIds&&!options.catalogueIds.has(id))errors.push("asset ID is missing from the shared catalogue: "+id);
        if(options.compositionAssetIds&&!options.compositionAssetIds.has(id))errors.push("asset ID is missing from this composition's assets.json manifest: "+id);
      }
    }
  }

  const presentation=value.presentation;
  if(!isRecord(presentation))errors.push("presentation must be an object");
  else{
    const ground=presentation.ground;
    if(!isRecord(ground))errors.push("presentation.ground must be an object");
    else{
      tuple(ground.size,"presentation.ground.size",errors,2,Number.EPSILON);
      tuple(ground.segments,"presentation.ground.segments",errors,2,1);
      if(Array.isArray(ground.segments)){
        ground.segments.forEach((segment,index)=>{
          if(finite(segment)&&!Number.isInteger(segment))errors.push("presentation.ground.segments["+index+"] must be an integer");
        });
        if(finite(ground.segments[0])&&finite(ground.segments[1])&&ground.segments[0]*ground.segments[1]>1000000)
          errors.push("presentation.ground.segments may create more than one million cells");
      }
      for(const key of ["sandColor","rockyColor","darkRockColor","soilColor"])color(ground[key],"presentation.ground."+key,errors);
      for(const key of ["rockyBlendRange","darkBlendRange"]){
        const range=ground[key];
        tuple(range,"presentation.ground."+key,errors,2,0);
        if(Array.isArray(range)&&range.length===2&&finite(range[0])&&finite(range[1])){
          if(range[0]>range[1])errors.push("presentation.ground."+key+" minimum must not exceed maximum");
          if(range[1]>1)errors.push("presentation.ground."+key+" values must be between 0 and 1");
        }
      }
      number(ground.darkBlendStrength,"presentation.ground.darkBlendStrength",errors,0);
      if(finite(ground.darkBlendStrength)&&ground.darkBlendStrength>1)errors.push("presentation.ground.darkBlendStrength must not exceed 1");
      validateWaves(ground.soilWaves,"presentation.ground.soilWaves",errors);
      number(ground.soilVariationScale,"presentation.ground.soilVariationScale",errors,0);
      number(ground.soilVariationOffset,"presentation.ground.soilVariationOffset",errors,0);
      number(ground.soilVariationMax,"presentation.ground.soilVariationMax",errors,0);
      if(finite(ground.soilVariationMax)&&ground.soilVariationMax>1)errors.push("presentation.ground.soilVariationMax must not exceed 1");
    }
    const corridorPresentation=presentation.corridor;
    if(!isRecord(corridorPresentation))errors.push("presentation.corridor must be an object");
    else color(corridorPresentation.color,"presentation.corridor.color",errors);
    const atmosphere=presentation.atmosphere;
    if(!isRecord(atmosphere))errors.push("presentation.atmosphere must be an object");
    else{
      color(atmosphere.background,"presentation.atmosphere.background",errors);
      color(atmosphere.fogColor,"presentation.atmosphere.fogColor",errors);
      const near=number(atmosphere.fogNear,"presentation.atmosphere.fogNear",errors,0);
      const far=number(atmosphere.fogFar,"presentation.atmosphere.fogFar",errors,0);
      if(Number.isFinite(near)&&Number.isFinite(far)&&far<=near)errors.push("presentation.atmosphere.fogFar must be greater than fogNear");
    }
    const lighting=presentation.lighting;
    if(!isRecord(lighting))errors.push("presentation.lighting must be an object");
    else{
      for(const key of ["hemisphereSky","hemisphereGround","keyColor","fillColor"])color(lighting[key],"presentation.lighting."+key,errors);
      number(lighting.hemisphereIntensity,"presentation.lighting.hemisphereIntensity",errors,0);
      number(lighting.ambientIntensity,"presentation.lighting.ambientIntensity",errors,0);
      tuple(lighting.keyPosition,"presentation.lighting.keyPosition",errors,3);
      number(lighting.keyIntensity,"presentation.lighting.keyIntensity",errors,0);
      tuple(lighting.fillPosition,"presentation.lighting.fillPosition",errors,3);
      number(lighting.fillIntensity,"presentation.lighting.fillIntensity",errors,0);
    }
    const camera=presentation.camera;
    if(!isRecord(camera))errors.push("presentation.camera must be an object");
    else{
      const near=number(camera.near,"presentation.camera.near",errors,Number.EPSILON);
      const far=number(camera.far,"presentation.camera.far",errors,Number.EPSILON);
      if(Number.isFinite(near)&&Number.isFinite(far)&&far<=near)errors.push("presentation.camera.far must be greater than near");
      for(const key of ["initialFov","fov"]){
        const fov=number(camera[key],"presentation.camera."+key,errors,Number.EPSILON);
        if(Number.isFinite(fov)&&fov>=180)errors.push("presentation.camera."+key+" must be less than 180");
      }
      tuple(camera.initialPosition,"presentation.camera.initialPosition",errors,3);
      tuple(camera.position,"presentation.camera.position",errors,3);
      tuple(camera.target,"presentation.camera.target",errors,3);
    }
  }

  // Check that the generated corridor has positive width and stays within the ground plane.
  if(isRecord(corridor)&&isRecord(presentation)&&isRecord(presentation.ground)
    &&Array.isArray(presentation.ground.size)&&presentation.ground.size.length===2
    &&[startZ,endZ,segments,halfWidth].every(Number.isFinite)){
    const groundWidth=presentation.ground.size[0],groundDepth=presentation.ground.size[1];
    if(finite(groundWidth)&&finite(groundDepth)){
      if(startZ< -groundDepth/2||endZ>groundDepth/2)
        errors.push("world.corridor startZ/endZ must fit inside the presentation ground depth");
      const sampleCount=Math.min(segments,4096);
      for(let i=0;i<=sampleCount;i++){
        const z=startZ+(endZ-startZ)*i/sampleCount;
        const center=number(corridor.centerOffset,"world.corridor.centerOffset",[],0)
          +(Array.isArray(corridor.centerWaves)?corridor.centerWaves:[]).reduce((sum,entry)=>{
            if(!isRecord(entry)||![entry.amplitude,entry.frequency,entry.phase].every(finite))return sum;
            return sum+(entry.amplitude as number)*Math.sin(z*(entry.frequency as number)+(entry.phase as number));
          },0);
        const width=halfWidth+(Array.isArray(corridor.widthWaves)?corridor.widthWaves:[]).reduce((sum,entry)=>{
          if(!isRecord(entry)||![entry.amplitude,entry.frequency,entry.phase].every(finite))return sum;
          return sum+(entry.amplitude as number)*Math.sin(z*(entry.frequency as number)+(entry.phase as number));
        },0);
        const edge=(Array.isArray(corridor.edgeWaves)?corridor.edgeWaves:[]).reduce((sum,entry)=>{
          if(!isRecord(entry)||![entry.amplitude,entry.frequency,entry.phase].every(finite))return sum;
          const angle=z*(entry.frequency as number)+(entry.phase as number);
          return sum+(entry.amplitude as number)*(entry.shape==="cos"?Math.cos(angle):Math.sin(angle));
        },0);
        if(width<=0){errors.push("world.corridor width becomes zero or negative near z="+z.toFixed(2));break;}
        if(Math.abs(center+edge)+width>groundWidth/2){
          errors.push("world.corridor extends beyond the presentation ground width near z="+z.toFixed(2));break;
        }
      }
    }
  }
  if(isRecord(presentation)&&isRecord(presentation.ground)&&Array.isArray(presentation.ground.size)
    &&presentation.ground.size.length===2&&[minX,maxX,minZ,maxZ].every(Number.isFinite)
    &&finite(presentation.ground.size[0])&&finite(presentation.ground.size[1])
    &&(minX< -presentation.ground.size[0]/2||maxX>presentation.ground.size[0]/2
      ||minZ< -presentation.ground.size[1]/2||maxZ>presentation.ground.size[1]/2))
    errors.push("world.bounds must fit inside the presentation ground size");

  return errors;
};

export const assertDesertConfigValid=(config:DesertConfig,options:DesertConfigValidationOptions={}):void=>{
  const errors=validateDesertConfig(config,options);
  if(errors.length)throw new Error("Invalid desert configuration:\n- "+errors.join("\n- "));
};
