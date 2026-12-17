import {createEnvironmentWorldFields,type EnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {scatterLayer,type ScatterPlacement} from "../../shared/world/scatter.ts";
import {createWaterWorldFields,createWaterTerrainHeightAt,type WaterWorldFields} from "../../shared/world/water-world.ts";
import {DEFAULT_FOREST_CONFIG,FOREST_WATER_DRY_MARGIN,FOREST_WATER_SHORELINE_TRANSITION_WIDTH,type ForestConfig} from "./forest-config.ts";

export type WorldPlacement=ScatterPlacement&{layer:"canopy"|"understory"};
export type ForestWorld=EnvironmentWorldFields&{
  placements:WorldPlacement[];
  water?:WaterWorldFields;
  baseHeightAt:(x:number,z:number)=>number;
  pathCenterAt:(z:number)=>number;
  pathHalfWidthAt:(z:number)=>number;
  pathEdgeOffsetAt:(z:number)=>number;
};

export const generateForestWorld=(config:ForestConfig=DEFAULT_FOREST_CONFIG):ForestWorld=>{
  const fields=createEnvironmentWorldFields(config.world);
  const water=config.water?createWaterWorldFields(config.water):undefined;
  const heightAt=water
    ?createWaterTerrainHeightAt(water,fields.heightAt,FOREST_WATER_SHORELINE_TRANSITION_WIDTH)
    :fields.heightAt;
  const terrainFields={...fields,heightAt};
  const excludeWaterBank=water
    ?(x:number,z:number)=>water.signedShoreDistanceAt(x,z)>-FOREST_WATER_DRY_MARGIN
    :undefined;
  const canopyConfig=excludeWaterBank?{...config.scatterLayers.canopy,excludeAt:excludeWaterBank}:config.scatterLayers.canopy;
  const understoryConfig=excludeWaterBank?{...config.scatterLayers.understory,excludeAt:excludeWaterBank}:config.scatterLayers.understory;
  const canopy:WorldPlacement[]=scatterLayer(terrainFields,canopyConfig).map(point=>({...point,layer:"canopy" as const}));
  const understory:WorldPlacement[]=scatterLayer(terrainFields,understoryConfig,{canopy})
    .map(point=>({...point,layer:"understory" as const}));
  return {
    ...terrainFields,...(water?{water}:{}),baseHeightAt:fields.heightAt,
    pathCenterAt:fields.corridorCenterAt,pathHalfWidthAt:fields.corridorHalfWidthAt,
    pathEdgeOffsetAt:fields.corridorEdgeOffsetAt,placements:[...canopy,...understory],
  };
};
