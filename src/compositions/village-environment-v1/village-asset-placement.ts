import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import type {EnvironmentAssetBatchData,EnvironmentAssetInstance} from "../../shared/world/environment-asset-types.ts";
import type {VillageWorld,VillageLot} from "./village-world.ts";
import type {VillageConfig} from "./village-config.ts";
import {VILLAGE_BUILDING_GEOMETRY as building} from "./village-building-geometry.ts";

const ids={
  wall:"medieval-village/wall-plaster-straight",
  brickWall:"medieval-village/wall-uneven-brick-straight",
  door:"medieval-village/wall-plaster-door-round",
  window:"medieval-village/wall-plaster-window-wide-flat",
  roof:"medieval-village/roof-round-tiles-4x4",
  wagon:"medieval-village/prop-wagon",
  crate:"medieval-village/prop-crate",
  stairs:"medieval-village/stairs-exterior-straight",
  fence:"medieval-village/prop-wooden-fence-single",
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
  for(const [lotIndex,lot] of world.lots.entries()){
    const theta=lot.rotation;
    const forwardX=Math.sin(theta),forwardZ=Math.cos(theta);
    const rightX=Math.cos(theta),rightZ=-Math.sin(theta);
    const place=(id:string,localX:number,localZ:number,rotation:number,scale=1,yOffset=0)=>{
      add(id,[
        lot.x+rightX*localX+forwardX*localZ,
        lot.y+yOffset,
        lot.z+rightZ*localX+forwardZ*localZ,
      ],rotation,scale);
    };
    // Street-facing facade: doorway and window modules share the same local house basis.
    const moduleWidth=building.wallModuleWidth;
    const halfExtent=building.wallModuleWidth;
    place(ids.door,-moduleWidth/2,halfExtent,theta);
    place(ids.window,moduleWidth/2,halfExtent,theta);
    // A small subset uses the catalogue-compatible brick module on rear and side walls.
    const useBrickWall=lotIndex%4===1;
    const structuralWallId=useBrickWall?ids.brickWall:ids.wall;
    const structuralWallYOffset=useBrickWall?building.brickWallYOffset:0;
    // Rear wall, opposite the street-facing facade.
    place(structuralWallId,-moduleWidth/2,-halfExtent,theta+Math.PI,1,structuralWallYOffset);
    place(structuralWallId,moduleWidth/2,-halfExtent,theta+Math.PI,1,structuralWallYOffset);
    // Side walls are perpendicular to the facade and consist of two 2m modules each.
    place(structuralWallId,halfExtent,-moduleWidth/2,theta+Math.PI/2,1,structuralWallYOffset);
    place(structuralWallId,halfExtent,moduleWidth/2,theta+Math.PI/2,1,structuralWallYOffset);
    place(structuralWallId,-halfExtent,-moduleWidth/2,theta-Math.PI/2,1,structuralWallYOffset);
    place(structuralWallId,-halfExtent,moduleWidth/2,theta-Math.PI/2,1,structuralWallYOffset);
    const roofScale=config.placement.assets.roofScale[0]+random()*(config.placement.assets.roofScale[1]-config.placement.assets.roofScale[0]);
    const roofY=lot.y+building.wallHeight-building.roofBaseOffset*roofScale-building.roofSeatOverlap;
    add(ids.roof,[lot.x,roofY,lot.z],0,roofScale);
    if(random()<config.placement.assets.crateProbability){
      place(ids.crate,halfExtent+0.8,-(halfExtent+1.1),random()*Math.PI*2,0.72+random()*0.22);
    }
    // Alternate small architectural additions so the street is not a row of identical silhouettes.
    if(lotIndex%2===0)place(ids.stairs,-moduleWidth/2,halfExtent+1.05,theta,0.9);
    if(lotIndex%3===0){
      // Two frontage panels leave a doorway-width opening aligned with the off-centre door.
      const gateCenter=-moduleWidth/2;
      const panelOffset=(building.fenceWidth+building.yardFenceGateWidth)/2;
      const fenceFront=halfExtent+building.yardFenceFrontOffset;
      place(ids.fence,gateCenter-panelOffset,fenceFront,theta,1);
      place(ids.fence,gateCenter+panelOffset,fenceFront,theta,1);
    }
  }
  // One wagon on the street; orient it along the local street tangent.
  const wagonZ=0;
  const wagonX=world.corridorCenterAt(wagonZ)+world.corridorEdgeOffsetAt(wagonZ);
  const tangentX=world.corridorCenterAt(wagonZ+1)-world.corridorCenterAt(wagonZ-1);
  add(ids.wagon,[wagonX,world.heightAt(wagonX,wagonZ)+0.04,wagonZ],Math.atan2(tangentX,2),0.88);
  return [...batches.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,instances])=>({id,instances}));
};
