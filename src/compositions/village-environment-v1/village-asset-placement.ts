import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import type {EnvironmentAssetBatchData,EnvironmentAssetInstance} from "../../shared/world/environment-asset-types.ts";
import type {VillageWorld,VillageLot} from "./village-world.ts";
import type {VillageConfig} from "./village-config.ts";

const ids={
  wall:"medieval-village/wall-plaster-straight",
  door:"medieval-village/wall-plaster-door-round",
  window:"medieval-village/wall-plaster-window-wide-flat",
  roof:"medieval-village/roof-round-tiles-4x4",
  wagon:"medieval-village/prop-wagon",
  crate:"medieval-village/prop-crate",
} as const;

/** Builds houses from catalogue modules; placement remains independent of model choice. */
export const buildVillageAssetPlacements=(world:VillageWorld,config:VillageConfig):EnvironmentAssetBatchData[]=>{
  const random=createSeededRandom(config.placement.assets.seed);
  const batches=new Map<string,EnvironmentAssetInstance[]>();
  const add=(id:string,position:[number,number,number],rotation:number,scale=1)=>{
    const entries=batches.get(id)??[];
    entries.push({position,rotation,scale});
    batches.set(id,entries);
  };
  const wall=(lot:VillageLot,dx:number,dz:number,rotation:number,id=ids.wall)=>{
    add(id,[lot.x+dx,lot.y,lot.z+dz],rotation);
  };
  for(const lot of world.lots){
    const frontRotation=lot.rotation;
    const backRotation=frontRotation+Math.PI;
    // Street-facing facade: one doorway module and one window module.
    wall(lot,lot.side*2, -1,frontRotation,ids.door);
    wall(lot,lot.side*2, 1,frontRotation,ids.window);
    // Rear wall and two side walls, each made from two 2m modules.
    wall(lot,-lot.side*2,-1,backRotation);
    wall(lot,-lot.side*2,1,backRotation);
    wall(lot,-1,-2,Math.PI);
    wall(lot,1,-2,Math.PI);
    wall(lot,-1,2,0);
    wall(lot,1,2,0);
    const roofScale=config.placement.assets.roofScale[0]+random()*(config.placement.assets.roofScale[1]-config.placement.assets.roofScale[0]);
    add(ids.roof,[lot.x,lot.y+2.75,lot.z],random()*Math.PI*2,roofScale);
    if(random()<config.placement.assets.crateProbability){
      const offset=lot.side*3.1;
      add(ids.crate,[lot.x+offset,lot.y,lot.z+2.8],random()*Math.PI*2,0.72+random()*0.22);
    }
  }
  // One wagon on the street; orient it along the local street tangent.
  const wagonZ=0;
  const wagonX=world.corridorCenterAt(wagonZ)+world.corridorEdgeOffsetAt(wagonZ);
  const tangentX=world.corridorCenterAt(wagonZ+1)-world.corridorCenterAt(wagonZ-1);
  add(ids.wagon,[wagonX,world.heightAt(wagonX,wagonZ)+0.04,wagonZ],Math.atan2(tangentX,2),0.88);
  return [...batches.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,instances])=>({id,instances}));
};
