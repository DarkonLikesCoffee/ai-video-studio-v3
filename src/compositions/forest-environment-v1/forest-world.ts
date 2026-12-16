import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {scatterLayer,type ScatterPlacement} from "../../shared/world/scatter.ts";
import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "./forest-config.ts";

export type WorldPlacement=ScatterPlacement&{layer:"canopy"|"understory"};
export type ForestWorld=EnvironmentWorldFields&{
  placements:WorldPlacement[];
  /** Forest-facing aliases retained for the path renderer and existing compositions. */
  pathCenterAt:(z:number)=>number;
  pathHalfWidthAt:(z:number)=>number;
  pathEdgeOffsetAt:(z:number)=>number;
};

/** Forest-specific layer assembly over shared deterministic scatter sampling. */
export const generateForestWorld=(config:ForestConfig=DEFAULT_FOREST_CONFIG):ForestWorld=>{
  const fields=createEnvironmentWorldFields(config.world);
  const canopy:WorldPlacement[]=scatterLayer(fields,config.scatterLayers.canopy)
    .map(point=>({...point,layer:"canopy" as const}));
  const understory:WorldPlacement[]=scatterLayer(
    fields,
    config.scatterLayers.understory,
    {canopy}
  ).map(point=>({...point,layer:"understory" as const}));
  return {
    ...fields,
    pathCenterAt:fields.corridorCenterAt,
    pathHalfWidthAt:fields.corridorHalfWidthAt,
    pathEdgeOffsetAt:fields.corridorEdgeOffsetAt,
    placements:[...canopy,...understory],
  };
};
