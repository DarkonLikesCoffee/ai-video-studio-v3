import {createSeededRandom} from "../../shared/three/core/seeded-random";
import type {ForestWorld,WorldPlacement} from "./forest-world";

export type ForestAssetInstance={
  position:[number,number,number];
  rotation:number;
  scale:number;
  /** Used only by deciduous leaf sub-meshes. */
  foliageColor?:string;
};
export type ForestAssetBatchData={id:string;instances:ForestAssetInstance[]};

const DECIDUOUS=[
  "stylized-nature/common-tree-1",
  "stylized-nature/common-tree-2",
  "stylized-nature/common-tree-3",
  "stylized-nature/common-tree-4",
  "stylized-nature/common-tree-5",
] as const;
const CONIFERS=[
  "stylized-nature/pine-1",
  "stylized-nature/pine-2",
  "stylized-nature/pine-3",
  "stylized-nature/pine-4",
  "stylized-nature/pine-5",
] as const;

// Muted copper, russet, ember and orange tones: variation between trees, not a single flat colour.
const AUTUMN_FOLIAGE=[
  "#dc6a32","#e98438","#c84a32","#e49a43",
  "#b94b32","#d65b2f","#c97a3b","#ea7e32",
] as const;

type GroundChoice={id:string;minScale:number;maxScale:number;weight:number};
const chooseGroundAsset=(random:()=>number,density:number):GroundChoice=>{
  const dense=density>.56;
  const choices:GroundChoice[]=dense?[
    {id:"stylized-nature/bush-common",minScale:.58,maxScale:.86,weight:.08},
    {id:"stylized-nature/bush-common-flowers",minScale:.54,maxScale:.78,weight:.03},
    {id:"stylized-nature/fern-1",minScale:.15,maxScale:.23,weight:.12},
    {id:"stylized-nature/grass-common-short",minScale:.7,maxScale:1.15,weight:.24},
    {id:"stylized-nature/grass-common-tall",minScale:.52,maxScale:.82,weight:.20},
    {id:"stylized-nature/flower-3-group",minScale:.38,maxScale:.57,weight:.03},
    {id:"stylized-nature/mushroom-common",minScale:.7,maxScale:1.05,weight:.04},
    {id:"stylized-nature/pebble-round-1",minScale:.85,maxScale:1.35,weight:.11},
    {id:"stylized-nature/rock-medium-1",minScale:.22,maxScale:.40,weight:.12},
    {id:"stylized-nature/plant-1",minScale:.58,maxScale:.88,weight:.03},
  ]:[
    {id:"stylized-nature/bush-common",minScale:.5,maxScale:.76,weight:.02},
    {id:"stylized-nature/bush-common-flowers",minScale:.54,maxScale:.8,weight:.04},
    {id:"stylized-nature/fern-1",minScale:.15,maxScale:.22,weight:.02},
    {id:"stylized-nature/grass-common-short",minScale:.75,maxScale:1.2,weight:.33},
    {id:"stylized-nature/grass-common-tall",minScale:.55,maxScale:.82,weight:.22},
    {id:"stylized-nature/flower-3-group",minScale:.4,maxScale:.62,weight:.07},
    {id:"stylized-nature/mushroom-common",minScale:.68,maxScale:1,weight:.02},
    {id:"stylized-nature/pebble-round-1",minScale:.9,maxScale:1.45,weight:.13},
    {id:"stylized-nature/rock-medium-1",minScale:.22,maxScale:.42,weight:.12},
    {id:"stylized-nature/plant-1",minScale:.58,maxScale:.86,weight:.03},
  ];
  let roll=random();
  for(const choice of choices){roll-=choice.weight;if(roll<=0)return choice;}
  return choices[choices.length-1]!;
};

/** Maps abstract world coordinates to catalogue models without changing the world generator. */
export const buildForestAssetPlacements=(world:ForestWorld):ForestAssetBatchData[]=>{
  const random=createSeededRandom(60391);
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
    // Autumn is mostly deciduous; a smaller evergreen share preserves species contrast.
    const pineChance=.08+density*.16;
    const isPine=random()<pineChance;
    const species=isPine?CONIFERS:DECIDUOUS;
    const id=species[Math.floor(random()*species.length)]!;
    const youngTree=random()<.09;
    const scale=youngTree?.48+random()*.2:.78+random()*.34;
    add(id,{
      position:[point.x,point.y-.045,point.z],
      rotation:random()*Math.PI*2,
      scale,
      ...(isPine?{}:{foliageColor:AUTUMN_FOLIAGE[Math.floor(random()*AUTUMN_FOLIAGE.length)]!}),
    });
  }

  for(const point of understory){
    const choice=chooseGroundAsset(random,world.densityAt(point.x,point.z));
    add(choice.id,{
      position:[point.x,point.y,point.z],
      rotation:random()*Math.PI*2,
      scale:choice.minScale+random()*(choice.maxScale-choice.minScale),
    });
  }

  return [...batches.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,instances])=>({id,instances}));
};
