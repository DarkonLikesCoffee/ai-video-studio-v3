import type {DesertConfig} from "./desert-config.ts";
import {validateEnvironmentConfig} from "../../shared/world/environment-config-validation.ts";

export type DesertConfigValidationOptions={
  catalogueIds?:ReadonlySet<string>;
  compositionAssetIds?:ReadonlySet<string>;
};
type RecordValue=Record<string,unknown>;
const record=(value:unknown):value is RecordValue=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const finite=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);
const number=(value:unknown,path:string,errors:string[],min?:number,max?:number)=>{
  if(!finite(value)){errors.push(path+" must be a finite number");return Number.NaN;}
  if(min!==undefined&&value<min)errors.push(path+" must be at least "+min);
  if(max!==undefined&&value>max)errors.push(path+" must not exceed "+max);
  return value;
};
const tuple=(value:unknown,path:string,errors:string[],length:number,min?:number)=>{
  if(!Array.isArray(value)||value.length!==length){errors.push(path+" must contain exactly "+length+" values");return;}
  value.forEach((entry,index)=>number(entry,path+"["+index+"]",errors,min));
};
const color=(value:unknown,path:string,errors:string[])=>{
  if(typeof value!=="string"||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value))
    errors.push(path+" must be a hexadecimal CSS colour");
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
const scale=(value:unknown,path:string,errors:string[])=>{
  if(!Array.isArray(value)||value.length!==2){errors.push(path+" must be a [minimum, maximum] pair");return;}
  const min=number(value[0],path+"[0]",errors,Number.EPSILON);
  const max=number(value[1],path+"[1]",errors,Number.EPSILON);
  if(Number.isFinite(min)&&Number.isFinite(max)&&min>max)errors.push(path+" minimum must not exceed maximum");
};

export const validateDesertConfig=(value:unknown,options:DesertConfigValidationOptions={}):string[]=>{
  const errors=validateEnvironmentConfig(value);
  if(!record(value))return errors;
  const assets=record(value.assets)?value.assets:{};
  const assetSeed=number(assets.seed,"assets.seed",errors,0,0xffffffff);
  if(Number.isFinite(assetSeed)&&!Number.isInteger(assetSeed))errors.push("assets.seed must be an integer");
  if(!Array.isArray(assets.choices)||assets.choices.length===0){
    errors.push("assets.choices must not be empty");
  }else{
    const ids:string[]=[];
    let totalWeight=0;
    assets.choices.forEach((entry,index)=>{
      const p="assets.choices["+index+"]";
      if(!record(entry)){errors.push(p+" must be an object");return;}
      if(typeof entry.id!=="string"||entry.id.trim().length===0)errors.push(p+".id must be a non-empty string");
      else ids.push(entry.id);
      const weight=number(entry.weight,p+".weight",errors,0);
      if(Number.isFinite(weight))totalWeight+=weight;
      scale(entry.scale,p+".scale",errors);
    });
    if(new Set(ids).size!==ids.length)errors.push("assets.choices must not contain duplicate IDs");
    if(totalWeight<=0)errors.push("assets.choices must have a positive total weight");
    for(const id of ids){
      if(options.catalogueIds&&!options.catalogueIds.has(id))
        errors.push("asset ID is missing from the shared catalogue: "+id);
      if(options.compositionAssetIds&&!options.compositionAssetIds.has(id))
        errors.push("asset ID is missing from this composition's assets.json manifest: "+id);
    }
  }

  const presentation=record(value.presentation)?value.presentation:{};
  const ground=record(presentation.ground)?presentation.ground:{};
  tuple(ground.size,"presentation.ground.size",errors,2,Number.EPSILON);
  tuple(ground.segments,"presentation.ground.segments",errors,2,1);
  if(Array.isArray(ground.segments)&&ground.segments.length===2&&ground.segments.every(finite)){
    ground.segments.forEach((entry,index)=>{if(!Number.isInteger(entry))errors.push("presentation.ground.segments["+index+"] must be an integer");});
    if(ground.segments[0]!*ground.segments[1]!>1000000)
      errors.push("presentation.ground.segments may create more than one million cells");
  }
  for(const key of ["sandColor","rockyColor","darkRockColor","soilColor"])
    color(ground[key],"presentation.ground."+key,errors);
  for(const key of ["rockyBlendRange","darkBlendRange"]){
    const range=ground[key];
    tuple(range,"presentation.ground."+key,errors,2,0);
    if(Array.isArray(range)&&range.length===2&&range.every(finite)){
      if(range[0]!>range[1]!)errors.push("presentation.ground."+key+" minimum must not exceed maximum");
      if(range[1]!>1)errors.push("presentation.ground."+key+" values must be between 0 and 1");
    }
  }
  number(ground.darkBlendStrength,"presentation.ground.darkBlendStrength",errors,0,1);
  waves(ground.soilWaves,"presentation.ground.soilWaves",errors);
  number(ground.soilVariationScale,"presentation.ground.soilVariationScale",errors,0);
  number(ground.soilVariationOffset,"presentation.ground.soilVariationOffset",errors,0);
  number(ground.soilVariationMax,"presentation.ground.soilVariationMax",errors,0,1);

  const corridor=record(presentation.corridor)?presentation.corridor:{};
  color(corridor.color,"presentation.corridor.color",errors);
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
  number(camera.fov,"presentation.camera.fov",errors,Number.EPSILON,179);
  tuple(camera.initialPosition,"presentation.camera.initialPosition",errors,3);
  tuple(camera.position,"presentation.camera.position",errors,3);
  tuple(camera.target,"presentation.camera.target",errors,3);
  return errors;
};

export const assertDesertConfigValid=(config:DesertConfig,options:DesertConfigValidationOptions={}):void=>{
  const errors=validateDesertConfig(config,options);
  if(errors.length)throw new Error("Invalid desert configuration:\n- "+errors.join("\n- "));
};
