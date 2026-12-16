import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "../forest-environment-v1/forest-config";

/**
 * Winter profile reusing the shared world/scatter generator and the curated
 * stylized-nature pine models. The broad scene is intentionally quiet and snowy.
 */
export const SNOWY_PINE_CONFIG: ForestConfig = {
  ...DEFAULT_FOREST_CONFIG,
  world: {
    ...DEFAULT_FOREST_CONFIG.world,
    density: {
      ...DEFAULT_FOREST_CONFIG.world.density,
      base: 0.72,
      waves: [
        {amplitude:0.11,xFrequency:0.045,zFrequency:0.052,shape:"sin"},
        {amplitude:0.09,xFrequency:-0.052,zFrequency:0.061,shape:"cos"},
      ],
      clusters: [
        {strength:0.12,centerX:-28,centerZ:-15,spreadX:22,spreadZ:26},
        {strength:0.14,centerX:30,centerZ:-34,spreadX:24,spreadZ:20},
      ],
      clearings: [
        {strength:0.50,centerX:0,centerZ:-13,spreadX:13,spreadZ:10},
        {strength:0.32,centerX:32,centerZ:25,spreadX:11,spreadZ:15},
      ],
    },
    corridor: {
      ...DEFAULT_FOREST_CONFIG.world.corridor,
      halfWidthBase:3.0,
      widthWaves:[{amplitude:0.26,frequency:0.12,phase:0.3}],
    },
  },
  scatterLayers: {
    ...DEFAULT_FOREST_CONFIG.scatterLayers,
    canopy: {
      ...DEFAULT_FOREST_CONFIG.scatterLayers.canopy,
      count:360,
      attempts:56000,
      seed:91357,
      minimumSpacing:{base:3.5,densityFactor:1.15},
      densityAcceptance:{mode:"density-scaled",multiplier:1.05},
      corridorClearance:2.4,
      youngProbability:0.12,
      youngScale:[0.50,0.70],
      matureScale:[0.82,1.18],
    },
    understory: {
      ...DEFAULT_FOREST_CONFIG.scatterLayers.understory,
      count:2300,
      attempts:90000,
      seed:73519,
      densityAcceptance:{mode:"open-clustered",openMaxDensity:0.76,openProbability:0.68,minimumDensity:0.20,clusteredAcceptance:0.88},
      clusterAround:{layer:"canopy",probability:0.54,distance:{radiusFactor:0.5,jitter:3.6}},
      corridorClearance:1.5,
    },
  },
  assets: {
    ...DEFAULT_FOREST_CONFIG.assets,
    seed:46381,
    deciduousModels:["stylized-nature/common-tree-1"],
    coniferModels:[
      "stylized-nature/pine-1",
      "stylized-nature/pine-2",
      "stylized-nature/pine-3",
      "stylized-nature/pine-4",
      "stylized-nature/pine-5",
    ],
    pineChanceBase:1,
    pineChanceDensityFactor:0,
    foliageColors:["#dce8e7","#c9d9d8","#b8cece","#e6efed"],
    denseDensityThreshold:0.60,
    groundAssets:[
      {id:"stylized-nature/pebble-round-1",denseWeight:0.25,denseScale:[0.8,1.2],openWeight:0.18,openScale:[0.8,1.25]},
      {id:"stylized-nature/rock-medium-1",denseWeight:0.10,denseScale:[0.20,0.34],openWeight:0.12,openScale:[0.20,0.34]},
      {id:"stylized-nature/grass-common-short",denseWeight:0.18,denseScale:[0.45,0.72],openWeight:0.14,openScale:[0.45,0.72]},
      {id:"stylized-nature/grass-common-tall",denseWeight:0.12,denseScale:[0.36,0.55],openWeight:0.10,openScale:[0.36,0.55]},
      {id:"stylized-nature/fern-1",denseWeight:0.10,denseScale:[0.12,0.18],openWeight:0.04,openScale:[0.12,0.18]},
      {id:"stylized-nature/bush-common",denseWeight:0.05,denseScale:[0.42,0.62],openWeight:0.03,openScale:[0.42,0.60]},
    ],
  },
  presentation: {
    ground:{
      ...DEFAULT_FOREST_CONFIG.presentation.ground,
      clearingColor:"#dce6e8",
      woodlandColor:"#c6d6d9",
      deepWoodlandColor:"#a8c0c6",
      soilColor:"#9aabb0",
      woodlandBlendRange:[0.08,0.84],
      deepBlendRange:[0.72,0.98],
      deepBlendStrength:0.16,
      soilWaves:[
        {amplitude:1,xFrequency:0.055,zFrequency:-0.048,shape:"sin"},
        {amplitude:0.8,xFrequency:0.061,zFrequency:0.043,shape:"cos"},
      ],
      soilVariationScale:0.024,
      soilVariationOffset:0.016,
      soilVariationMax:0.05,
    },
    path:{color:"#b9c9cc"},
    atmosphere:{background:"#9eb5bf",fogColor:"#aebfc6",fogNear:30,fogFar:145},
    lighting:{
      hemisphereSky:"#eaf4fb",
      hemisphereGround:"#71848a",
      hemisphereIntensity:1.55,
      ambientIntensity:0.35,
      keyPosition:[-24,38,12],
      keyIntensity:1.65,
      keyColor:"#fff7e8",
      fillPosition:[22,16,-32],
      fillIntensity:0.72,
      fillColor:"#c2dbe9",
    },
    camera:{
      near:0.1,
      far:240,
      initialFov:48,
      initialPosition:[0,7,28],
      views:[
        {name:"SNOWY PINE FOREST · EYE LEVEL",position:[0,8,29],target:[0,9,-30],fov:48},
      ],
    },
  },
};
