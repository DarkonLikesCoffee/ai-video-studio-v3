import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {SpatialHash2D} from "../../shared/world/spatial-hash-2d.ts";
import type {VillageConfig} from "./village-config.ts";
import {VILLAGE_BUILDING_HALF_EXTENT} from "./village-building-geometry.ts";

export type VillageLot={x:number;y:number;z:number;radius:number;side:-1|1;rotation:number};
export type VillageWorld=EnvironmentWorldFields&{lots:VillageLot[]};

/** Places house lots on both sides of the shared curved street field. */
export const generateVillageWorld=(config:VillageConfig):VillageWorld=>{
  const fields=createEnvironmentWorldFields(config.world);
  const settings=config.placement.lots;
  const random=createSeededRandom(settings.seed);
  const lots:VillageLot[]=[];
  const cells=new SpatialHash2D<VillageLot>(settings.cellSize);
  for(let attempt=0;attempt<settings.attempts&&lots.length<settings.count;attempt++){
    const z=config.world.bounds.minZ+random()*(config.world.bounds.maxZ-config.world.bounds.minZ);
    const side: -1|1=random()<0.5?-1:1;
    const center=fields.corridorCenterAt(z)+fields.corridorEdgeOffsetAt(z);
    const x=center+side*(fields.corridorHalfWidthAt(z)+settings.roadClearance+settings.setback);
    if(x<config.world.bounds.minX+settings.placementRadius||x>config.world.bounds.maxX-settings.placementRadius)continue;
    if(z<config.world.bounds.minZ+settings.placementRadius||z>config.world.bounds.maxZ-settings.placementRadius)continue;
    if(cells.hasWithinDistance(x,z,settings.minimumSpacing,settings.neighbourCells))continue;
    const roadCenterAt=(sampleZ:number)=>fields.corridorCenterAt(sampleZ)+fields.corridorEdgeOffsetAt(sampleZ);
    const streetSlope=roadCenterAt(z+0.5)-roadCenterAt(z-0.5);
    const normalLength=Math.hypot(1,streetSlope);
    const facingX=-side/normalLength;
    const facingZ=side*streetSlope/normalLength;
    const rotation=Math.atan2(facingX,facingZ);
    const lot:VillageLot={x,y:fields.heightAt(x,z),z,radius:settings.placementRadius,side,rotation};
    lots.push(lot);
    cells.insert(lot);
  }
  if(lots.length!==settings.count)throw new Error("Village lot placement could not satisfy the requested count: "+lots.length+"/"+settings.count);
  // Give each modular house a level footprint while smoothly blending back into the
  // shared terrain outside the walls. This prevents wall modules from floating or
  // being buried by the underlying rolling terrain.
  const rawHeightAt=fields.heightAt;
  const heightAt=(x:number,z:number)=>{
    let result=rawHeightAt(x,z);
    for(const lot of lots){
      const dx=x-lot.x,dz=z-lot.z;
      const localX=Math.cos(lot.rotation)*dx-Math.sin(lot.rotation)*dz;
      const localZ=Math.sin(lot.rotation)*dx+Math.cos(lot.rotation)*dz;
      const distance=Math.max(Math.abs(localX),Math.abs(localZ));
      if(distance>=VILLAGE_BUILDING_HALF_EXTENT+1)continue;
      if(distance<=VILLAGE_BUILDING_HALF_EXTENT)return lot.y;
      const t=distance-VILLAGE_BUILDING_HALF_EXTENT;
      const blend=t*t*(3-2*t);
      result=lot.y+(result-lot.y)*blend;
    }
    return result;
  };
  return {...fields,heightAt,lots};
};
