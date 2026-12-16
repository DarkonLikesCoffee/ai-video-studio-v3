import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {scatterLayer,type ScatterPlacement} from "../../shared/world/scatter.ts";
import {SWAMP_CONFIG} from "./swamp-config.ts";
export type SwampPlacement=ScatterPlacement&{layer:"canopy"|"understory"};
export type SwampWorld=EnvironmentWorldFields&{placements:SwampPlacement[];pathCenterAt:(z:number)=>number;pathHalfWidthAt:(z:number)=>number;pathEdgeOffsetAt:(z:number)=>number};
export const generateSwampWorld=(config=SWAMP_CONFIG):SwampWorld=>{
 const fields=createEnvironmentWorldFields(config.world);
 const canopy:SwampPlacement[]=scatterLayer(fields,config.scatterLayers.canopy).map(point=>({...point,layer:"canopy" as const}));
 const understory:SwampPlacement[]=scatterLayer(fields,config.scatterLayers.understory,{canopy}).map(point=>({...point,layer:"understory" as const}));
 return {...fields,pathCenterAt:fields.corridorCenterAt,pathHalfWidthAt:fields.corridorHalfWidthAt,pathEdgeOffsetAt:fields.corridorEdgeOffsetAt,placements:[...canopy,...understory]};
};
