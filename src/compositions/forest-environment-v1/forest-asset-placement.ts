import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "./forest-config.ts";
import type {ForestWorld,WorldPlacement} from "./forest-world";

export type ForestAssetInstance={
  position:[number,number,number];
  rotation:number;
  scale:number;
  /** Used only by deciduous leaf sub-meshes. */
  foliageColor?:string;
};
export type ForestAssetBatchData={id:string;instances:ForestAssetInstance[]};

type GroundChoice={id:string;minScale:number;maxScale:number;weight:number};
const chooseGroundAsset=(random:()=>number,density:number,config:ForestConfig):GroundChoice=>{
  const dense=density>config.placement.assets.denseDensityThreshold;
  const choices=config.placement.assets.groundAssets.map(asset=>({
    id:asset.id,
    minScale:(dense?asset.denseScale:asset.openScale)[0],
    maxScale:(dense?asset.denseScale:asset.openScale)[1],
    weight:dense?asset.denseWeight:asset.openWeight,
  }));
  if(choices.length===0)throw new Error("ForestConfig must define at least one ground asset.");
  if(choices.some(choice=>!Number.isFinite(choice.weight)||choice.weight<0))
    throw new Error("Forest ground-asset weights must be finite and non-negative.");
  const totalWeight=choices.reduce((sum,choice)=>sum+choice.weight,0);
  if(totalWeight<=0)throw new Error("Forest ground-asset weights must include at least one positive value.");
  let roll=random()*totalWeight;
  for(const choice of choices){roll-=choice.weight;if(roll<=0)return choice;}
  return choices[choices.length-1]!;
};

/** Maps abstract world coordinates to catalogue models without changing the world generator. */
export const buildForestAssetPlacements=(
  world:ForestWorld,
  config:ForestConfig=DEFAULT_FOREST_CONFIG
):ForestAssetBatchData[]=>{
  const settings=config.placement.assets;
  if(settings.deciduousModels.length===0||settings.coniferModels.length===0)
    throw new Error("ForestConfig must define at least one deciduous model and one conifer model.");
  if(settings.foliageColors.length===0)throw new Error("ForestConfig must define at least one foliage colour.");
  const random=createSeededRandom(settings.seed);
  const batches=new Map<string,ForestAssetInstance[]>();
  const add=(id:string,placement:ForestAssetInstance)=>{
    const entries=batches.get(id)??[];
    entries.push(placement);
    batches.set(id,entries);
  };
  const canopy=world.placements.filter((point:WorldPlacement)=>point.layer==="canopy");
  const understory=world.placements.filter((point:WorldPlacement)=>point.layer==="understory");

  for(const point of canopy){
    const density=world.densityAt(point.x,point.z);
    const pineChance=settings.pineChanceBase+density*settings.pineChanceDensityFactor;
    const isPine=random()<pineChance;
    const species=isPine?settings.coniferModels:settings.deciduousModels;
    const id=species[Math.floor(random()*species.length)]!;
    const youngTree=random()<config.placement.trees.youngProbability;
    const scaleRange=youngTree?config.placement.trees.youngScale:config.placement.trees.matureScale;
    const scale=scaleRange[0]+random()*(scaleRange[1]-scaleRange[0]);
    add(id,{
      position:[point.x,point.y-.045,point.z],
      rotation:random()*Math.PI*2,
      scale,
      ...(isPine?{}:{foliageColor:settings.foliageColors[Math.floor(random()*settings.foliageColors.length)]!}),
    });
  }

  for(const point of understory){
    const choice=chooseGroundAsset(random,world.densityAt(point.x,point.z),config);
    add(choice.id,{
      position:[point.x,point.y,point.z],
      rotation:random()*Math.PI*2,
      scale:choice.minScale+random()*(choice.maxScale-choice.minScale),
    });
  }

  return [...batches.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,instances])=>({id,instances}));
};
