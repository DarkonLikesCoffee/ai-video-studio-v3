import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import type {EnvironmentAssetBatchData,EnvironmentAssetInstance} from "../../shared/world/environment-asset-types.ts";
import type {DesertWorld} from "./desert-world.ts";
import type {DesertConfig} from "./desert-config.ts";

export const buildDesertAssetPlacements=(world:DesertWorld,config:DesertConfig):EnvironmentAssetBatchData[]=>{
  const choices=config.assets.choices;
  if(choices.length===0)throw new Error("Desert assets must define at least one rock model.");
  if(choices.some(choice=>!Number.isFinite(choice.weight)||choice.weight<0
    ||!Number.isFinite(choice.scale[0])||!Number.isFinite(choice.scale[1])
    ||choice.scale[0]<=0||choice.scale[1]<choice.scale[0]))
    throw new Error("Desert asset weights and scale ranges must be valid.");
  const totalWeight=choices.reduce((sum,choice)=>sum+choice.weight,0);
  if(totalWeight<=0)throw new Error("Desert asset weights must include a positive value.");
  const random=createSeededRandom(config.assets.seed);
  const batches=new Map<string,EnvironmentAssetInstance[]>();
  for(const point of world.placements){
    let roll=random()*totalWeight;
    let selected=choices[choices.length-1]!;
    for(const choice of choices){roll-=choice.weight;if(roll<=0){selected=choice;break;}}
    const instances=batches.get(selected.id)??[];
    instances.push({
      position:[point.x,point.y,point.z],
      rotation:random()*Math.PI*2,
      scale:selected.scale[0]+random()*(selected.scale[1]-selected.scale[0]),
    });
    batches.set(selected.id,instances);
  }
  return [...batches.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,instances])=>({id,instances}));
};
