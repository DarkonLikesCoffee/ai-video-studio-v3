import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {SpatialHash2D} from "../../shared/world/spatial-hash-2d.ts";
import type {DesertConfig} from "./desert-config.ts";

export type DesertPlacement={x:number;y:number;z:number;radius:number;layer:"surface"};
export type DesertWorld=EnvironmentWorldFields&{placements:DesertPlacement[]};

/** Samples desert stones using shared fields and spatial hashing, not forest placement rules. */
export const generateDesertWorld=(config:DesertConfig):DesertWorld=>{
  const fields=createEnvironmentWorldFields(config.world);
  const settings=config.placement.rocks;
  const random=createSeededRandom(settings.seed);
  const placements:DesertPlacement[]=[];
  const spatialHash=new SpatialHash2D<DesertPlacement>(settings.cellSize);
  for(let attempt=0;attempt<settings.attempts&&placements.length<settings.count;attempt++){
    const x=config.world.bounds.minX+random()*(config.world.bounds.maxX-config.world.bounds.minX);
    const z=config.world.bounds.minZ+random()*(config.world.bounds.maxZ-config.world.bounds.minZ);
    if(fields.isInsideCorridor(x,z,settings.corridorClearance))continue;
    if(random()>settings.acceptance)continue;
    if(spatialHash.nearby(x,z,settings.neighbourCells).some(point=>
      (x-point.x)**2+(z-point.z)**2<settings.minimumSpacing**2
    ))continue;
    const point:DesertPlacement={
      x,y:fields.heightAt(x,z)+settings.heightOffset,z,
      radius:settings.placementRadius,layer:"surface",
    };
    placements.push(point);
    spatialHash.insert(point);
  }
  return {...fields,placements};
};
