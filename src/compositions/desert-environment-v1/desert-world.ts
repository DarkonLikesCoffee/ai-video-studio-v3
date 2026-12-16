import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {scatterLayer,type ScatterPlacement} from "../../shared/world/scatter.ts";
import type {DesertConfig} from "./desert-config.ts";

export type DesertPlacement=ScatterPlacement&{layer:"surface" as const};
export type DesertWorld=EnvironmentWorldFields&{placements:DesertPlacement[]};

/** Samples desert rocks through the shared fixed-spacing scatter layer. */
export const generateDesertWorld=(config:DesertConfig):DesertWorld=>{
  const fields=createEnvironmentWorldFields(config.world);
  const placements:DesertPlacement[]=scatterLayer(fields,config.scatterLayers.surface)
    .map(point=>({...point,layer:"surface"}));
  return {...fields,placements};
};
