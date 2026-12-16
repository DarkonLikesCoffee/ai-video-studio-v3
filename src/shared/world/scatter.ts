import {createSeededRandom} from "../three/core/seeded-random.ts";
import {SpatialHash2D} from "./spatial-hash-2d.ts";
import type {EnvironmentBounds,EnvironmentWorldFields} from "./environment-world.ts";

export type ScatterDensityAcceptance=
  | {mode:"fixed";probability:number}
  | {mode:"density-scaled";multiplier:number}
  | {
      mode:"open-clustered";
      openMaxDensity:number;
      openProbability:number;
      minimumDensity:number;
      clusteredAcceptance:number;
    };

export type ScatterPlacement={x:number;y:number;z:number;radius:number};

export type ScatterLayerConfig={
  count:number;
  attempts:number;
  seed:number;
  bounds?:EnvironmentBounds;
  cellSize:number;
  neighbourCells:number;
  minimumSpacing:number|{base:number;densityFactor:number};
  densityAcceptance:ScatterDensityAcceptance;
  corridorClearance:number;
  heightOffset:number;
  /** Fixed footprint radius. Density-scaled spacing uses its calculated radius instead. */
  placementRadius?:number;
  clusterAround?:{
    /** Name of the source layer in the environment config. */
    layer:string;
    probability:number;
    distance:{radiusFactor:number;jitter:number};
    /** Runtime placements for the named source layer; supplied by the environment adapter. */
    placements?:readonly ScatterPlacement[];
  };
};

/**
 * Deterministic rejection sampling shared by natural-environment scatter layers.
 * The order of random draws and rejection checks is stable: changing it changes
 * existing seeded layouts, so treat it as part of this module's contract.
 */
export const scatterLayer=(fields:EnvironmentWorldFields,config:ScatterLayerConfig):ScatterPlacement[]=>{
  const bounds=config.bounds??fields.bounds;
  const random=createSeededRandom(config.seed);
  const cells=new SpatialHash2D<ScatterPlacement>(config.cellSize);
  const placements:ScatterPlacement[]=[];
  const dynamicSpacing=typeof config.minimumSpacing!=="number";
  const maximumRadius=dynamicSpacing
    ?config.minimumSpacing.base+(1-fields.densityAt(bounds.minX,bounds.minZ))*config.minimumSpacing.densityFactor
    :config.minimumSpacing;
  const cluster=config.clusterAround;
  const densityRule=config.densityAcceptance;

  for(let attempt=0;attempt<config.attempts&&placements.length<config.count;attempt++){
    const clustered=cluster?random()<cluster.probability:false;
    let x:number,z:number;
    if(clustered){
      const candidates=cluster?.placements;
      if(!candidates||candidates.length===0)break;
      const host=candidates[Math.floor(random()*candidates.length)]!;
      const angle=random()*Math.PI*2;
      const distance=host.radius*cluster.distance.radiusFactor+random()*cluster.distance.jitter;
      x=host.x+Math.cos(angle)*distance;
      z=host.z+Math.sin(angle)*distance;
    }else{
      x=bounds.minX+random()*(bounds.maxX-bounds.minX);
      z=bounds.minZ+random()*(bounds.maxZ-bounds.minZ);
      if(densityRule.mode==="open-clustered"){
        const openDensity=fields.densityAt(x,z);
        if(openDensity>densityRule.openMaxDensity||random()>densityRule.openProbability)continue;
      }
    }

    if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ
      ||fields.isInsideCorridor(x,z,config.corridorClearance))continue;

    const localDensity=fields.densityAt(x,z);
    if(densityRule.mode==="fixed"){
      if(random()>densityRule.probability)continue;
    }else if(densityRule.mode==="density-scaled"){
      if(random()>localDensity*densityRule.multiplier)continue;
    }else{
      if(localDensity<densityRule.minimumDensity
        ||(clustered&&random()>densityRule.clusteredAcceptance))continue;
    }

    const radius=dynamicSpacing
      ?config.minimumSpacing.base+(1-localDensity)*config.minimumSpacing.densityFactor
      :config.placementRadius;
    if(radius===undefined)throw new Error("ScatterLayer placementRadius is required for fixed minimumSpacing.");
    let valid=true;
    for(const other of cells.nearby(x,z,config.neighbourCells)){
      const required=dynamicSpacing?(radius+other.radius)*0.5:config.minimumSpacing;
      if((x-other.x)**2+(z-other.z)**2<required*required){valid=false;break;}
    }
    if(!valid)continue;

    const point:ScatterPlacement={x,y:fields.heightAt(x,z)+config.heightOffset,z,radius};
    placements.push(point);
    cells.insert(point);
  }
  return placements;
};
