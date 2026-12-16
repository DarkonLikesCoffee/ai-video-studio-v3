import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import type {EnvironmentAssetBatchData,EnvironmentAssetInstance} from "../../shared/world/environment-asset-types.ts";
import type {SwampWorld} from "./swamp-world.ts";
import {SWAMP_CONFIG} from "./swamp-config.ts";
export type ReedInstance={position:[number,number,number];rotation:number;scale:number};
export type LogInstance={position:[number,number,number];rotation:number;scale:number;branch:number};
export type KneeInstance={position:[number,number,number];rotation:number;scale:number};
export type TwistedTreeInstance={position:[number,number,number];rotation:number;scale:number};
export type SwampAssetBatches={catalogue:EnvironmentAssetBatchData[];reeds:ReedInstance[];logs:LogInstance[];knees:KneeInstance[];twistedTrees:TwistedTreeInstance[]};
const waterInfluence=(x:number,z:number)=>{
 const spots:[number,number,number,number][]=[[-19,-10,22,18],[20,9,24,20],[4,43,27,13],[-42,42,12,20]];
 let value=0;for(const [cx,cz,sx,sz] of spots)value=Math.max(value,Math.exp(-((((x-cx)/sx)**2+((z-cz)/sz)**2)*.5)));
 return value;
};
const choose=(random:()=>number,choices:{id:string;weight:number;scale:[number,number]}[])=>{
 const total=choices.reduce((sum,c)=>sum+c.weight,0);let roll=random()*total;
 for(const c of choices){roll-=c.weight;if(roll<=0)return c;}return choices[choices.length-1]!;
};
/** Separate deterministic asset mapping never changes model-independent placement coordinates. */
export const buildSwampAssetPlacements=(world:SwampWorld,config=SWAMP_CONFIG):SwampAssetBatches=>{
 const random=createSeededRandom(config.assets.seed),batches=new Map<string,EnvironmentAssetInstance[]>();
 const add=(id:string,item:EnvironmentAssetInstance)=>{const a=batches.get(id)??[];a.push(item);batches.set(id,a);};
 const canopy=world.placements.filter(p=>p.layer==="canopy"),understory=world.placements.filter(p=>p.layer==="understory");
 const treeIds=config.assets.deciduousModels,twistedTrees:TwistedTreeInstance[]=[];
 for(const p of canopy){
  const young=random()<config.scatterLayers.canopy.youngProbability;
  const range=young?config.scatterLayers.canopy.youngScale:config.scatterLayers.canopy.matureScale;
  const scale=range[0]+random()*(range[1]-range[0]),rotation=random()*Math.PI*2;
  // Reserve a minority of canopy slots for composition-local twisted cypress forms;
  // catalogue trees fill the remaining slots, avoiding two crowns at the same coordinate.
  if(random()<.32){
   twistedTrees.push({position:[p.x,p.y-.04,p.z],rotation,scale});
  }else{
   const id=treeIds[Math.floor(random()*treeIds.length)]!;
   add(id,{position:[p.x,p.y-.04,p.z],rotation,scale,foliageColor:config.assets.foliageColors[Math.floor(random()*config.assets.foliageColors.length)]!});
  }
 }
 for(const p of understory){
  const dense=world.densityAt(p.x,p.z)>config.assets.denseDensityThreshold;
  const c=choose(random,config.assets.groundAssets.map(entry=>({id:entry.id,weight:dense?entry.denseWeight:entry.openWeight,scale:dense?entry.denseScale:entry.openScale})));
  if(c&&c.weight>0)add(c.id,{position:[p.x,p.y,p.z],rotation:random()*Math.PI*2,scale:c.scale[0]+random()*(c.scale[1]-c.scale[0])});
 }
 const reeds:ReedInstance[]=[],logs:LogInstance[]=[],knees:KneeInstance[]=[];
 for(let i=0;i<620;i++){
  const x=-62+random()*124,z=-62+random()*124;
  if(waterInfluence(x,z)<.28||world.isInsideCorridor(x,z,1.2)||world.densityAt(x,z)<.28)continue;
  reeds.push({position:[x,world.heightAt(x,z)+.03,z],rotation:random()*Math.PI*2,scale:.68+random()*.78});
 }
 for(let i=0;i<26;i++){
  const x=-56+random()*112,z=-56+random()*112;if(world.isInsideCorridor(x,z,1.5))continue;
  logs.push({position:[x,world.heightAt(x,z)+.3,z],rotation:random()*Math.PI*2,scale:.72+random()*.95,branch:random()<.6?1:0});
 }
 for(let i=0;i<160;i++){
  const x=-61+random()*122,z=-61+random()*122;if(world.isInsideCorridor(x,z,.3)||world.densityAt(x,z)<.4)continue;
  knees.push({position:[x,world.heightAt(x,z)+.02,z],rotation:random()*Math.PI*2,scale:.5+random()*.8});
 }
 return {catalogue:[...batches.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,instances])=>({id,instances})),reeds,logs,knees,twistedTrees};
};
