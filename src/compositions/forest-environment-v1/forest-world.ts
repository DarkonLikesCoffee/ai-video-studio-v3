import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {SpatialHash2D} from "../../shared/world/spatial-hash-2d.ts";
import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "./forest-config.ts";

export type WorldPlacement={x:number;y:number;z:number;radius:number;layer:"canopy"|"understory"};
export type ForestWorld=EnvironmentWorldFields&{
  placements:WorldPlacement[];
  /** Forest-facing aliases retained for the path renderer and existing compositions. */
  pathCenterAt:(z:number)=>number;
  pathHalfWidthAt:(z:number)=>number;
  pathEdgeOffsetAt:(z:number)=>number;
};

/**
 * Forest-specific sampling on top of shared terrain, density, and corridor fields.
 * Tree canopy and understory rules stay here; the common engine has no tree concepts.
 */
export const generateForestWorld=(config:ForestConfig=DEFAULT_FOREST_CONFIG):ForestWorld=>{
  const {bounds,density,path}=config.world;
  const fields=createEnvironmentWorldFields({
    bounds,
    terrain:config.world.terrain,
    density,
    corridor:path,
  });
  const placements:WorldPlacement[]=[];
  const canopy:WorldPlacement[]=[];
  const treeSettings=config.placement.trees;
  const treeRandom=createSeededRandom(treeSettings.seed);
  const treeCells=new SpatialHash2D<WorldPlacement>(treeSettings.cellSize);

  for(let attempt=0;attempt<treeSettings.attempts&&canopy.length<treeSettings.count;attempt++){
    const x=bounds.minX+treeRandom()*(bounds.maxX-bounds.minX);
    const z=bounds.minZ+treeRandom()*(bounds.maxZ-bounds.minZ);
    if(fields.isInsideCorridor(x,z,path.treeClearance))continue;
    const localDensity=fields.densityAt(x,z);
    if(treeRandom()>localDensity*treeSettings.densityAcceptance)continue;
    const radius=treeSettings.spacingRadiusBase+(1-localDensity)*treeSettings.spacingDensityFactor;
    let valid=true;
    for(const other of treeCells.nearby(x,z,treeSettings.neighbourCells)){
      const required=(radius+other.radius)*0.5;
      if((x-other.x)**2+(z-other.z)**2<required*required){valid=false;break;}
    }
    if(!valid)continue;
    const point:WorldPlacement={x,y:fields.heightAt(x,z),z,radius,layer:"canopy"};
    canopy.push(point);
    placements.push(point);
    treeCells.insert(point);
  }

  const underSettings=config.placement.understory;
  const underRandom=createSeededRandom(underSettings.seed);
  const underCells=new SpatialHash2D<WorldPlacement>(underSettings.cellSize);
  let understoryCount=0;
  for(let attempt=0;attempt<underSettings.attempts&&understoryCount<underSettings.count;attempt++){
    const clustered=underRandom()<underSettings.clusteredProbability;
    let x:number,z:number;
    if(clustered){
      const host=canopy[Math.floor(underRandom()*canopy.length)];
      if(!host)break;
      const angle=underRandom()*Math.PI*2;
      const distance=host.radius*underSettings.adjacentDistanceRadiusFactor+underRandom()*underSettings.adjacentDistanceJitter;
      x=host.x+Math.cos(angle)*distance;
      z=host.z+Math.sin(angle)*distance;
    }else{
      x=bounds.minX+underRandom()*(bounds.maxX-bounds.minX);
      z=bounds.minZ+underRandom()*(bounds.maxZ-bounds.minZ);
      if(fields.densityAt(x,z)>underSettings.openMaxDensity||underRandom()>underSettings.openAcceptance)continue;
    }
    if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ
      ||fields.isInsideCorridor(x,z,path.understoryClearance))continue;
    if(fields.densityAt(x,z)<underSettings.minimumDensity
      ||(clustered&&underRandom()>underSettings.clusteredRejectionProbability))continue;
    let valid=true;
    for(const other of underCells.nearby(x,z,underSettings.neighbourCells)){
      if((x-other.x)**2+(z-other.z)**2<underSettings.minimumSpacing**2){valid=false;break;}
    }
    if(!valid)continue;
    const point:WorldPlacement={
      x,y:fields.heightAt(x,z)+underSettings.heightOffset,z,
      radius:underSettings.placementRadius,layer:"understory",
    };
    placements.push(point);
    understoryCount++;
    underCells.insert(point);
  }
  return {...fields,pathCenterAt:fields.corridorCenterAt,pathHalfWidthAt:fields.corridorHalfWidthAt,pathEdgeOffsetAt:fields.corridorEdgeOffsetAt,placements};
};
