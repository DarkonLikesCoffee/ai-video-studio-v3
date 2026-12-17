import type {ForestConfig} from "./forest-config.ts";
import {validateEnvironmentConfig} from "../../shared/world/environment-config-validation.ts";
import {createEnvironmentWorldFields,type EnvironmentWorldFieldConfig} from "../../shared/world/environment-world.ts";
import {createWaterWorldFields,validateWaterSystemConfig,type WaterSystemConfig} from "../../shared/world/water-world.ts";
import {FOREST_WATER_SHORELINE_TRANSITION_WIDTH} from "./forest-config.ts";

export type ForestConfigValidationOptions={
  catalogueIds?:ReadonlySet<string>;
  compositionAssetIds?:ReadonlySet<string>;
};
type RecordValue=Record<string,unknown>;
const record=(value:unknown):value is RecordValue=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const number=(value:unknown,path:string,errors:string[],min?:number,max?:number)=>{
  if(!finite(value)){errors.push(path+" must be a finite number");return Number.NaN;}
  if(min!==undefined&&value<min)errors.push(path+" must be at least "+min);
  if(max!==undefined&&value>max)errors.push(path+" must be at most "+max);
  return value;
};
const integer=(value:unknown,path:string,errors:string[],max=0xffffffff)=>{
  const result=number(value,path,errors,0,max);
  if(Number.isFinite(result)&&!Number.isInteger(result))errors.push(path+" must be an integer");
  return result;
};
const tuple=(value:unknown,path:string,errors:string[],length:number,min?:number)=>{
  if(!Array.isArray(value)||value.length!==length){errors.push(path+" must contain exactly "+length+" values");return;}
  value.forEach((v,i)=>number(v,path+"["+i+"]",errors,min));
};
const color=(value:unknown,path:string,errors:string[])=>{
  if(typeof value!=="string"||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value))
    errors.push(path+" must be a hexadecimal CSS colour");
};
const range=(value:unknown,path:string,errors:string[],minimum=Number.EPSILON)=>{
  if(!Array.isArray(value)||value.length!==2){errors.push(path+" must be a [minimum, maximum] pair");return;}
  const low=number(value[0],path+"[0]",errors,minimum),high=number(value[1],path+"[1]",errors,minimum);
  if(Number.isFinite(low)&&Number.isFinite(high)&&low>high)errors.push(path+" minimum must not exceed maximum");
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
const ids=(value:unknown,path:string,errors:string[]):string[]=>{
  if(!Array.isArray(value)){errors.push(path+" must be an array");return [];}
  const values=value.map((entry,index)=>{
    if(typeof entry!=="string"||entry.trim().length===0){errors.push(path+"["+index+"] must be a non-empty string");return "";}
    return entry;
  });
  if(new Set(values).size!==values.length)errors.push(path+" must not contain duplicate asset IDs");
  return values.filter(Boolean);
};
const validateAssetMembership=(allIds:string[],options:ForestConfigValidationOptions,errors:string[])=>{
  for(const id of allIds){
    if(options.catalogueIds&&!options.catalogueIds.has(id))errors.push("asset ID is missing from the shared catalogue: "+id);
    if(options.compositionAssetIds&&!options.compositionAssetIds.has(id))
      errors.push("asset ID is missing from this composition's assets.json manifest: "+id);
  }
};

const validateForestWater=(waterValue:unknown,worldValue:unknown,errors:string[])=>{
  const waterErrors=validateWaterSystemConfig(waterValue);
  errors.push(...waterErrors);
  if(waterErrors.length)return;
  const waterConfig=waterValue as WaterSystemConfig;
  if(waterConfig.bodies.length===0){errors.push("water.bodies must contain at least one water body");return;}
  if(!record(worldValue)||!record(worldValue.bounds)||!record(worldValue.corridor))return;
  try{
    const worldConfig=worldValue as unknown as EnvironmentWorldFieldConfig;
    const fields=createEnvironmentWorldFields(worldConfig);
    const water=createWaterWorldFields(waterConfig);
    const bounds=worldConfig.bounds;
    for(const body of waterConfig.bodies)for(const point of body.boundary.points){
      if(point.x<bounds.minX+FOREST_WATER_SHORELINE_TRANSITION_WIDTH
        ||point.x>bounds.maxX-FOREST_WATER_SHORELINE_TRANSITION_WIDTH
        ||point.z<bounds.minZ+FOREST_WATER_SHORELINE_TRANSITION_WIDTH
        ||point.z>bounds.maxZ-FOREST_WATER_SHORELINE_TRANSITION_WIDTH){
        errors.push("water body "+body.id+" shoreline transition must remain inside forest world bounds");
        break;
      }
    }
    const corridor=worldConfig.corridor;
    const samples=Math.ceil((corridor.endZ-corridor.startZ)/0.25);
    for(let i=0;i<=samples;i++){
      const z=corridor.startZ+(corridor.endZ-corridor.startZ)*i/samples;
      const centerX=fields.corridorCenterAt(z)+fields.corridorEdgeOffsetAt(z);
      const pathReach=fields.corridorHalfWidthAt(z)+FOREST_WATER_SHORELINE_TRANSITION_WIDTH;
      if(water.signedShoreDistanceAt(centerX,z)>=-pathReach){
        errors.push("water shoreline transition overlaps the forest path corridor near z="+z.toFixed(2));
        break;
      }
    }
  }catch(error){
    errors.push("water configuration could not be integrated with forest terrain: "+(error instanceof Error?error.message:String(error)));
  }
};

export const validateForestConfig=(value:unknown,options:ForestConfigValidationOptions={}):string[]=>{
  const errors=validateEnvironmentConfig(value);
  if(!record(value))return errors;
  if(value.water!==undefined)validateForestWater(value.water,value.world,errors);
  const assets=record(value.assets)?value.assets:{};
  integer(assets.seed,"assets.seed",errors);
  const deciduous=ids(assets.deciduousModels,"assets.deciduousModels",errors);
  const conifers=ids(assets.coniferModels,"assets.coniferModels",errors);
  if(deciduous.length===0)errors.push("assets.deciduousModels must not be empty");
  if(conifers.length===0)errors.push("assets.coniferModels must not be empty");
  const density=record(value.world)&&record(value.world.density)?value.world.density:{};
  const densityMin=finite(density.min)?density.min:Number.NaN;
  const densityMax=finite(density.max)?density.max:Number.NaN;
  const pineBase=number(assets.pineChanceBase,"assets.pineChanceBase",errors);
  const pineFactor=number(assets.pineChanceDensityFactor,"assets.pineChanceDensityFactor",errors);
  if([pineBase,pineFactor,densityMin,densityMax].every(Number.isFinite)){
    const a=pineBase+densityMin*pineFactor,b=pineBase+densityMax*pineFactor;
    if(Math.min(a,b)<0||Math.max(a,b)>1)
      errors.push("assets pine probability must stay between 0 and 1 across the density range");
  }
  if(!Array.isArray(assets.foliageColors)||assets.foliageColors.length===0)
    errors.push("assets.foliageColors must not be empty");
  else assets.foliageColors.forEach((entry,index)=>color(entry,"assets.foliageColors["+index+"]",errors));
  number(assets.denseDensityThreshold,"assets.denseDensityThreshold",errors,0,1);

  const groundAssets=Array.isArray(assets.groundAssets)?assets.groundAssets:[];
  if(!Array.isArray(assets.groundAssets)||groundAssets.length===0)errors.push("assets.groundAssets must not be empty");
  const groundIds:string[]=[];
  let denseWeight=0,openWeight=0;
  groundAssets.forEach((entry,index)=>{
    const p="assets.groundAssets["+index+"]";
    if(!record(entry)){errors.push(p+" must be an object");return;}
    if(typeof entry.id!=="string"||entry.id.trim().length===0)errors.push(p+".id must be a non-empty string");
    else groundIds.push(entry.id);
    const dense=number(entry.denseWeight,p+".denseWeight",errors,0);
    const open=number(entry.openWeight,p+".openWeight",errors,0);
    if(Number.isFinite(dense))denseWeight+=dense;
    if(Number.isFinite(open))openWeight+=open;
    range(entry.denseScale,p+".denseScale",errors);
    range(entry.openScale,p+".openScale",errors);
  });
  if(new Set(groundIds).size!==groundIds.length)errors.push("assets.groundAssets must not contain duplicate IDs");
  if(denseWeight<=0)errors.push("assets dense ground weights must have a positive total");
  if(openWeight<=0)errors.push("assets open ground weights must have a positive total");
  validateAssetMembership([...deciduous,...conifers,...groundIds],options,errors);

  const layers=record(value.scatterLayers)?value.scatterLayers:{};
  const canopy=record(layers.canopy)?layers.canopy:{};
  number(canopy.youngProbability,"scatterLayers.canopy.youngProbability",errors,0,1);
  range(canopy.youngScale,"scatterLayers.canopy.youngScale",errors);
  range(canopy.matureScale,"scatterLayers.canopy.matureScale",errors);
  const count=finite(canopy.count)?canopy.count:Number.NaN;
  const spacing=record(canopy.minimumSpacing)?canopy.minimumSpacing:{};
  const minRadius=finite(spacing.base)&&finite(spacing.densityFactor)&&Number.isFinite(densityMax)
    ?spacing.base+(1-densityMax)*spacing.densityFactor:Number.NaN;
  const bounds=record(value.world)&&record(value.world.bounds)?value.world.bounds:{};
  const minX=finite(bounds.minX)?bounds.minX:Number.NaN;
  const maxX=finite(bounds.maxX)?bounds.maxX:Number.NaN;
  const minZ=finite(bounds.minZ)?bounds.minZ:Number.NaN;
  const maxZ=finite(bounds.maxZ)?bounds.maxZ:Number.NaN;
  if([minX,maxX,minZ,maxZ,minRadius,count].every(Number.isFinite)&&minRadius>0){
    const area=(maxX-minX)*(maxZ-minZ);
    const capacity=area*0.9069/(Math.PI*(minRadius/2)**2);
    if(count>capacity)errors.push("scatterLayers.canopy.count exceeds the approximate spacing capacity of the world bounds");
  }

  const presentation=record(value.presentation)?value.presentation:{};
  const ground=record(presentation.ground)?presentation.ground:{};
  tuple(ground.size,"presentation.ground.size",errors,2,Number.EPSILON);
  tuple(ground.segments,"presentation.ground.segments",errors,2,1);
  if(Array.isArray(ground.segments)){
    if(ground.segments.length===2&&ground.segments.every(finite)&&ground.segments[0]!*ground.segments[1]!>1000000)
      errors.push("presentation.ground.segments may create more than one million cells");
    ground.segments.forEach((entry,index)=>{if(finite(entry)&&!Number.isInteger(entry))errors.push("presentation.ground.segments["+index+"] must be an integer");});
  }
  for(const key of ["clearingColor","woodlandColor","deepWoodlandColor","soilColor"])
    color(ground[key],"presentation.ground."+key,errors);
  for(const key of ["woodlandBlendRange","deepBlendRange"]){
    const values=ground[key];
    range(values,"presentation.ground."+key,errors,0);
    if(Array.isArray(values)&&values.length===2&&values.every(finite)&&values[1]!>1)
      errors.push("presentation.ground."+key+" values must be between 0 and 1");
  }
  number(ground.deepBlendStrength,"presentation.ground.deepBlendStrength",errors,0,1);
  waves(ground.soilWaves,"presentation.ground.soilWaves",errors);
  number(ground.soilVariationScale,"presentation.ground.soilVariationScale",errors,0);
  number(ground.soilVariationOffset,"presentation.ground.soilVariationOffset",errors,0);
  number(ground.soilVariationMax,"presentation.ground.soilVariationMax",errors,0,1);
  const path=record(presentation.path)?presentation.path:{};
  color(path.color,"presentation.path.color",errors);

  const atmosphere=record(presentation.atmosphere)?presentation.atmosphere:{};
  color(atmosphere.background,"presentation.atmosphere.background",errors);
  color(atmosphere.fogColor,"presentation.atmosphere.fogColor",errors);
  const fogNear=number(atmosphere.fogNear,"presentation.atmosphere.fogNear",errors,0);
  const fogFar=number(atmosphere.fogFar,"presentation.atmosphere.fogFar",errors,0);
  if(Number.isFinite(fogNear)&&Number.isFinite(fogFar)&&fogFar<=fogNear)
    errors.push("presentation.atmosphere.fogFar must be greater than fogNear");

  const lighting=record(presentation.lighting)?presentation.lighting:{};
  for(const key of ["hemisphereSky","hemisphereGround","keyColor","fillColor"])
    color(lighting[key],"presentation.lighting."+key,errors);
  number(lighting.hemisphereIntensity,"presentation.lighting.hemisphereIntensity",errors,0);
  number(lighting.ambientIntensity,"presentation.lighting.ambientIntensity",errors,0);
  tuple(lighting.keyPosition,"presentation.lighting.keyPosition",errors,3);
  number(lighting.keyIntensity,"presentation.lighting.keyIntensity",errors,0);
  tuple(lighting.fillPosition,"presentation.lighting.fillPosition",errors,3);
  number(lighting.fillIntensity,"presentation.lighting.fillIntensity",errors,0);

  const camera=record(presentation.camera)?presentation.camera:{};
  const near=number(camera.near,"presentation.camera.near",errors,Number.EPSILON);
  const far=number(camera.far,"presentation.camera.far",errors,Number.EPSILON);
  if(Number.isFinite(near)&&Number.isFinite(far)&&far<=near)errors.push("presentation.camera.far must be greater than near");
  number(camera.initialFov,"presentation.camera.initialFov",errors,Number.EPSILON,179);
  tuple(camera.initialPosition,"presentation.camera.initialPosition",errors,3);
  if(!Array.isArray(camera.views)||camera.views.length===0)errors.push("presentation.camera.views must not be empty");
  else camera.views.forEach((entry,index)=>{
    const p="presentation.camera.views["+index+"]";
    if(!record(entry)){errors.push(p+" must be an object");return;}
    if(typeof entry.name!=="string"||entry.name.trim().length===0)errors.push(p+".name must be a non-empty string");
    tuple(entry.position,p+".position",errors,3);
    tuple(entry.target,p+".target",errors,3);
    number(entry.fov,p+".fov",errors,Number.EPSILON,179);
    if(entry.groundViewOffset!==undefined)tuple(entry.groundViewOffset,p+".groundViewOffset",errors,3);
    if(entry.top!==undefined&&typeof entry.top!=="boolean")errors.push(p+".top must be a boolean");
    if(entry.groundFocus!==undefined&&typeof entry.groundFocus!=="boolean")errors.push(p+".groundFocus must be a boolean");
  });
  return errors;
};

export const assertForestConfigValid=(config:ForestConfig,options:ForestConfigValidationOptions={}):void=>{
  const errors=validateForestConfig(config,options);
  if(errors.length)throw new Error("Invalid forest configuration:\n- "+errors.join("\n- "));
};
