import type {VillageConfig} from "./village-config.ts";

export type VillageConfigValidationOptions={catalogueIds?:ReadonlySet<string>;compositionAssetIds?:ReadonlySet<string>};
const record=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const number=(value:unknown,path:string,errors:string[],minimum?:number)=>{
  if(!finite(value)){errors.push(path+" must be a finite number");return Number.NaN;}
  if(minimum!==undefined&&value<minimum)errors.push(path+" must be at least "+minimum);
  return value;
};
const integer=(value:unknown,path:string,errors:string[],minimum=0)=>{
  const result=number(value,path,errors,minimum);
  if(Number.isFinite(result)&&!Number.isInteger(result))errors.push(path+" must be an integer");
  return result;
};
const tuple=(value:unknown,path:string,errors:string[],length:number,minimum?:number)=>{
  if(!Array.isArray(value)||value.length!==length){errors.push(path+" must contain exactly "+length+" values");return;}
  value.forEach((entry,index)=>number(entry,path+"["+index+"]",errors,minimum));
};
const waves=(value:unknown,path:string,errors:string[])=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return;}
  value.forEach((entry,index)=>{
    const p=path+"["+index+"]";
    if(!record(entry)){errors.push(p+" must be an object");return;}
    number(entry.amplitude,p+".amplitude",errors);
    if(entry.xFrequency!==undefined)number(entry.xFrequency,p+".xFrequency",errors);
    number(entry.zFrequency,p+".zFrequency",errors);
    if(entry.phase!==undefined)number(entry.phase,p+".phase",errors);
    if(entry.shape!=="sin"&&entry.shape!=="cos")errors.push(p+".shape must be sin or cos");
  });
};
const gaussians=(value:unknown,path:string,errors:string[])=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return;}
  value.forEach((entry,index)=>{
    const p=path+"["+index+"]";
    if(!record(entry)){errors.push(p+" must be an object");return;}
    number(entry.strength,p+".strength",errors,0);
    number(entry.centerX,p+".centerX",errors);
    number(entry.centerZ,p+".centerZ",errors);
    number(entry.spreadX,p+".spreadX",errors,Number.EPSILON);
    number(entry.spreadZ,p+".spreadZ",errors,Number.EPSILON);
  });
};

/** Validate placement-critical values before generating the village or loading its assets. */
export const validateVillageConfig=(value:unknown,options:VillageConfigValidationOptions={}):string[]=>{
  const errors:string[]=[];
  if(!record(value))return ["config must be an object"];
  const world=value.world;
  if(!record(world))return ["world must be an object"];
  const bounds=world.bounds;
  if(!record(bounds))return ["world.bounds must be an object"];
  const minX=number(bounds.minX,"world.bounds.minX",errors);
  const maxX=number(bounds.maxX,"world.bounds.maxX",errors);
  const minZ=number(bounds.minZ,"world.bounds.minZ",errors);
  const maxZ=number(bounds.maxZ,"world.bounds.maxZ",errors);
  if(minX>=maxX)errors.push("world.bounds.minX must be less than maxX");
  if(minZ>=maxZ)errors.push("world.bounds.minZ must be less than maxZ");

  const terrain=world.terrain;
  if(!record(terrain))errors.push("world.terrain must be an object");
  else{
    if(!Array.isArray(terrain.ridges))errors.push("world.terrain.ridges must be an array");
    else terrain.ridges.forEach((entry,index)=>{
      const p="world.terrain.ridges["+index+"]";
      if(!record(entry)){errors.push(p+" must be an object");return;}
      number(entry.amplitude,p+".amplitude",errors);
      number(entry.centerX,p+".centerX",errors);
      number(entry.zSlope,p+".zSlope",errors);
      number(entry.widthSquared,p+".widthSquared",errors,Number.EPSILON);
    });
    gaussians(terrain.hills,"world.terrain.hills",errors);
    gaussians(terrain.depressions,"world.terrain.depressions",errors);
    waves(terrain.rollingWaves,"world.terrain.rollingWaves",errors);
    waves(terrain.detailWaves,"world.terrain.detailWaves",errors);
  }
  const density=world.density;
  let densityMin=Number.NaN,densityMax=Number.NaN;
  if(!record(density))errors.push("world.density must be an object");
  else{
    number(density.base,"world.density.base",errors,0);
    waves(density.waves,"world.density.waves",errors);
    gaussians(density.clusters,"world.density.clusters",errors);
    gaussians(density.clearings,"world.density.clearings",errors);
    densityMin=number(density.min,"world.density.min",errors,0);
    densityMax=number(density.max,"world.density.max",errors,0);
    if(densityMin>1||densityMax>1)errors.push("world.density clamps must not exceed 1");
    if(densityMin>densityMax)errors.push("world.density.min must not exceed max");
  }
  const corridor=world.corridor;
  let startZ=Number.NaN,endZ=Number.NaN;
  if(!record(corridor))errors.push("world.corridor must be an object");
  else{
    startZ=number(corridor.startZ,"world.corridor.startZ",errors);
    endZ=number(corridor.endZ,"world.corridor.endZ",errors);
    if(startZ>=endZ)errors.push("world.corridor.startZ must be less than endZ");
    integer(corridor.segments,"world.corridor.segments",errors,1);
    number(corridor.centerOffset,"world.corridor.centerOffset",errors);
    number(corridor.halfWidthBase,"world.corridor.halfWidthBase",errors,Number.EPSILON);
    number(corridor.surfaceOffset,"world.corridor.surfaceOffset",errors);
    const centerWaves=corridor.centerWaves,widthWaves=corridor.widthWaves,edgeWaves=corridor.edgeWaves;
    for(const [entries,path] of [[centerWaves,"centerWaves"],[widthWaves,"widthWaves"]] as const){
      if(!Array.isArray(entries))errors.push("world.corridor."+path+" must be an array");
      else entries.forEach((entry,index)=>{
        const p="world.corridor."+path+"["+index+"]";
        if(!record(entry)){errors.push(p+" must be an object");return;}
        number(entry.amplitude,p+".amplitude",errors);
        number(entry.frequency,p+".frequency",errors);
        number(entry.phase,p+".phase",errors);
      });
    }
    if(!Array.isArray(edgeWaves))errors.push("world.corridor.edgeWaves must be an array");
    else edgeWaves.forEach((entry,index)=>{
      const p="world.corridor.edgeWaves["+index+"]";
      if(!record(entry)){errors.push(p+" must be an object");return;}
      number(entry.amplitude,p+".amplitude",errors);
      number(entry.frequency,p+".frequency",errors);
      number(entry.phase,p+".phase",errors);
      if(entry.shape!=="sin"&&entry.shape!=="cos")errors.push(p+".shape must be sin or cos");
    });
    if(Number.isFinite(startZ)&&Number.isFinite(endZ)&&record(bounds)){
      for(let index=0;index<=32;index++){
        const z=startZ+(endZ-startZ)*index/32;
        const half=corridor.halfWidthBase as number;
        const width=half+(Array.isArray(widthWaves)?widthWaves.reduce((sum,entry)=>{
          if(!record(entry)||!finite(entry.amplitude)||!finite(entry.frequency)||!finite(entry.phase))return sum;
          return sum+entry.amplitude*Math.sin(z*entry.frequency+entry.phase);
        },0):0);
        if(width<=0)errors.push("world.corridor width becomes zero or negative");
        if(z<minZ||z>maxZ)errors.push("world.corridor extends beyond world bounds");
      }
    }
  }

  const placement=value.placement;
  if(!record(placement))errors.push("placement must be an object");
  else{
    const lots=placement.lots;
    if(!record(lots))errors.push("placement.lots must be an object");
    else{
      const count=integer(lots.count,"placement.lots.count",errors,1);
      const attempts=integer(lots.attempts,"placement.lots.attempts",errors,1);
      integer(lots.seed,"placement.lots.seed",errors,0);
      const cellSize=number(lots.cellSize,"placement.lots.cellSize",errors,Number.EPSILON);
      const neighbours=integer(lots.neighbourCells,"placement.lots.neighbourCells",errors,0);
      const spacing=number(lots.minimumSpacing,"placement.lots.minimumSpacing",errors,Number.EPSILON);
      number(lots.roadClearance,"placement.lots.roadClearance",errors,0);
      number(lots.setback,"placement.lots.setback",errors,0);
      number(lots.placementRadius,"placement.lots.placementRadius",errors,Number.EPSILON);
      if(Number.isFinite(cellSize)&&Number.isFinite(spacing)&&Number.isFinite(neighbours)&&neighbours<Math.ceil(spacing/cellSize))
        errors.push("placement.lots.neighbourCells is too small for minimumSpacing and cellSize");
      if(Number.isFinite(count)&&Number.isFinite(attempts)&&attempts<count)errors.push("placement.lots.attempts must be at least count");
    }
    const assets=placement.assets;
    if(!record(assets))errors.push("placement.assets must be an object");
    else{
      integer(assets.seed,"placement.assets.seed",errors,0);
      tuple(assets.roofScale,"placement.assets.roofScale",errors,2,Number.EPSILON);
      if(Array.isArray(assets.roofScale)&&assets.roofScale.length===2&&finite(assets.roofScale[0])&&finite(assets.roofScale[1])&&assets.roofScale[1]<assets.roofScale[0])
        errors.push("placement.assets.roofScale maximum must not be less than minimum");
      const probability=number(assets.crateProbability,"placement.assets.crateProbability",errors,0);
      if(probability>1)errors.push("placement.assets.crateProbability must not exceed 1");
    }
  }

  const requiredIds=[
    "medieval-village/wall-plaster-straight","medieval-village/wall-plaster-door-round",
    "medieval-village/wall-plaster-window-wide-flat","medieval-village/roof-round-tiles-4x4",
    "medieval-village/prop-wagon","medieval-village/prop-crate",
    "medieval-village/wall-uneven-brick-straight",
    "medieval-village/stairs-exterior-straight","medieval-village/prop-wooden-fence-single",
  ];
  for(const id of requiredIds){
    if(options.catalogueIds&&!options.catalogueIds.has(id))errors.push("asset missing from shared catalogue: "+id);
    if(options.compositionAssetIds&&!options.compositionAssetIds.has(id))errors.push("asset missing from composition manifest: "+id);
  }

  const presentation=value.presentation;
  if(!record(presentation))errors.push("presentation must be an object");
  else{
    const ground=presentation.ground;
    if(!record(ground))errors.push("presentation.ground must be an object");
    else{
      tuple(ground.size,"presentation.ground.size",errors,2,Number.EPSILON);
      tuple(ground.segments,"presentation.ground.segments",errors,2,1);
      if(Array.isArray(ground.segments)&&ground.segments.reduce((a,b)=>a*(typeof b==="number"?b:Infinity),1)>1000000)
        errors.push("presentation.ground.segments must not exceed one million cells");
      for(const key of ["fieldColor","lowlandColor","plazaColor"]){
        if(typeof ground[key]!=="string"||!/^#[0-9a-f]{6}$/i.test(ground[key] as string))
          errors.push("presentation.ground."+key+" must be a six-digit hex colour");
      }
    }
    const atmosphere=presentation.atmosphere;
    if(!record(atmosphere))errors.push("presentation.atmosphere must be an object");
    else{
      for(const key of ["background","fogColor"])if(typeof atmosphere[key]!=="string")errors.push("presentation.atmosphere."+key+" must be a string");
      const near=number(atmosphere.fogNear,"presentation.atmosphere.fogNear",errors,0);
      const far=number(atmosphere.fogFar,"presentation.atmosphere.fogFar",errors,0);
      if(far<=near)errors.push("presentation.atmosphere.fogFar must be greater than fogNear");
    }
    const camera=presentation.camera;
    if(!record(camera))errors.push("presentation.camera must be an object");
    else{
      const near=number(camera.near,"presentation.camera.near",errors,Number.EPSILON);
      const far=number(camera.far,"presentation.camera.far",errors,Number.EPSILON);
      number(camera.initialFov,"presentation.camera.initialFov",errors,1);
      tuple(camera.initialPosition,"presentation.camera.initialPosition",errors,3);
      tuple(camera.position,"presentation.camera.position",errors,3);
      tuple(camera.target,"presentation.camera.target",errors,3);
      number(camera.fov,"presentation.camera.fov",errors,1);
      if(far<=near)errors.push("presentation.camera.far must be greater than near");
    }
  }
  return errors;
};

export const assertVillageConfigValid=(config:VillageConfig,options:VillageConfigValidationOptions={}):void=>{
  const errors=validateVillageConfig(config,options);
  if(errors.length)throw new Error("Invalid village configuration:\n- "+errors.join("\n- "));
};
