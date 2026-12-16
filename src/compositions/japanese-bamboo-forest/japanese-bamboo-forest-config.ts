import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "../forest-environment-v1/forest-config.ts";

// Composition-local rectangular bamboo forest. Shared world/scatter contracts remain unchanged.
const config=structuredClone(DEFAULT_FOREST_CONFIG) as ForestConfig;

// 180 m east-west by 140 m north-south, centred at the origin.
config.world.bounds={minX:-90,maxX:90,minZ:-70,maxZ:70};
config.world.terrain.ridges=[
 {amplitude:0.38,centerX:54,zSlope:-0.07,widthSquared:520},
 {amplitude:0.3,centerX:-58,zSlope:0.055,widthSquared:610},
 {amplitude:0.22,centerX:8,zSlope:0.025,widthSquared:900},
];
config.world.terrain.hills=[
 {strength:0.58,centerX:-48,centerZ:-34,spreadX:34,spreadZ:26},
 {strength:0.46,centerX:43,centerZ:24,spreadX:31,spreadZ:29},
 {strength:0.3,centerX:4,centerZ:-2,spreadX:42,spreadZ:34},
];
config.world.terrain.depressions=[
 {strength:0.22,centerX:-18,centerZ:30,spreadX:26,spreadZ:20},
 {strength:0.18,centerX:58,centerZ:-38,spreadX:22,spreadZ:18},
];
config.world.terrain.rollingWaves=[
 {amplitude:0.22,xFrequency:0.032,zFrequency:0.043,shape:"sin"},
 {amplitude:0.14,xFrequency:-0.027,zFrequency:0.057,shape:"cos"},
];
config.world.terrain.detailWaves=[
 {amplitude:0.04,xFrequency:0.15,zFrequency:0.18,shape:"sin"},
];
config.world.density.base=0.82;
config.world.density.waves=[
 {amplitude:0.055,xFrequency:0.039,zFrequency:0.052,shape:"sin"},
 {amplitude:0.045,xFrequency:-0.034,zFrequency:0.061,shape:"cos"},
];
config.world.density.clusters=[
 {strength:0.1,centerX:-58,centerZ:-25,spreadX:25,spreadZ:24},
 {strength:0.12,centerX:53,centerZ:-35,spreadX:26,spreadZ:22},
 {strength:0.11,centerX:30,centerZ:42,spreadX:28,spreadZ:19},
 {strength:0.08,centerX:-12,centerZ:25,spreadX:34,spreadZ:25},
];
config.world.density.clearings=[
 {strength:0.22,centerX:-12,centerZ:-32,spreadX:11,spreadZ:9},
 {strength:0.18,centerX:52,centerZ:16,spreadX:10,spreadZ:12},
];
config.world.density.min=0.18;
config.world.density.max=0.98;
config.world.corridor={
 startZ:-70,endZ:70,segments:320,centerOffset:0,
 centerWaves:[
  {amplitude:2.5,frequency:0.039,phase:0.6},
  {amplitude:0.72,frequency:0.105,phase:0},
  {amplitude:0.28,frequency:0.19,phase:1.1},
 ],
 halfWidthBase:0.98,
 widthWaves:[
  {amplitude:0.16,frequency:0.083,phase:0.7},
  {amplitude:0.08,frequency:0.21,phase:0},
 ],
 edgeWaves:[
  {amplitude:0.13,frequency:0.22,phase:0,shape:"sin"},
  {amplitude:0.08,frequency:0.13,phase:0.4,shape:"cos"},
 ],
 surfaceOffset:0.055,
};

config.scatterLayers.canopy={
 count:1450,attempts:360000,seed:240619,
 cellSize:1.8,neighbourCells:2,
 minimumSpacing:{base:1.72,densityFactor:0.38},
 densityAcceptance:{mode:"density-scaled",multiplier:0.99},
 corridorClearance:0.92,heightOffset:0,
 youngProbability:0.18,youngScale:[0.82,1.04],matureScale:[1.08,1.38],
};
config.scatterLayers.understory={
 count:7200,attempts:420000,seed:240620,
 densityAcceptance:{mode:"open-clustered",openMaxDensity:0.96,openProbability:0.94,minimumDensity:0.18,clusteredAcceptance:0.98},
 clusterAround:{layer:"canopy",probability:0.84,distance:{radiusFactor:0.5,jitter:2.2}},
 cellSize:0.88,neighbourCells:1,corridorClearance:0.5,
 minimumSpacing:0.48,heightOffset:0.025,placementRadius:0.22,
};

config.assets.seed=240621;
config.assets.deciduousModels=[
 "cube-world/bamboo","cube-world/bamboo-mid","cube-world/bamboo-small",
];
config.assets.coniferModels=[
 // Keep the forest generator's two species lists valid, but assign no canopy placements to trees.
 "cube-world/tree-1","cube-world/tree-2","cube-world/tree-3",
];
config.assets.pineChanceBase=0;
config.assets.pineChanceDensityFactor=0;
config.assets.foliageColors=["#557d49","#638a50","#72965a","#426e43"];
config.assets.denseDensityThreshold=0.55;
config.assets.groundAssets=[
 {id:"cube-world/grass-small",denseWeight:0.25,denseScale:[0.78,1.12],openWeight:0.18,openScale:[0.68,1.02]},
 {id:"stylized-nature/fern-1",denseWeight:0.1,denseScale:[0.1,0.14],openWeight:0.12,openScale:[0.1,0.15]},
 {id:"cube-world/grass-big",denseWeight:0.2,denseScale:[0.64,0.96],openWeight:0.14,openScale:[0.58,0.88]},
 {id:"cube-world/plant-2",denseWeight:0.13,denseScale:[0.25,0.4],openWeight:0.13,openScale:[0.24,0.38]},
 {id:"cube-world/plant-3",denseWeight:0.12,denseScale:[0.22,0.36],openWeight:0.12,openScale:[0.2,0.34]},
 {id:"cube-world/bush",denseWeight:0.045,denseScale:[0.28,0.42],openWeight:0.05,openScale:[0.25,0.38]},
 {id:"cube-world/rock-1",denseWeight:0.07,denseScale:[0.55,0.86],openWeight:0.1,openScale:[0.55,0.9]},
 {id:"cube-world/rock-2",denseWeight:0.055,denseScale:[0.46,0.72],openWeight:0.08,openScale:[0.45,0.72]},
 {id:"cube-world/flowers-1",denseWeight:0.05,denseScale:[0.24,0.38],openWeight:0.08,openScale:[0.24,0.4]},
 {id:"cube-world/flowers-2",denseWeight:0.05,denseScale:[0.24,0.38],openWeight:0.08,openScale:[0.24,0.4]},
];

config.presentation.ground={
 size:[180,140],segments:[300,235],
 clearingColor:"#596e4b",woodlandColor:"#36553a",deepWoodlandColor:"#263f30",soilColor:"#594a36",
 woodlandBlendRange:[0.1,0.74],deepBlendRange:[0.62,0.98],deepBlendStrength:0.38,
 soilWaves:[
  {amplitude:1.2,xFrequency:0.1,zFrequency:-0.14,shape:"sin"},
  {amplitude:0.9,xFrequency:0.13,zFrequency:0.11,shape:"cos"},
 ],
 soilVariationScale:0.045,soilVariationOffset:0.055,soilVariationMax:0.14,
};
config.presentation.path={color:"#786044"};
config.presentation.atmosphere={background:"#a8bdb2",fogColor:"#a8bdb2",fogNear:24,fogFar:128};
config.presentation.lighting={
 hemisphereSky:"#dce9df",hemisphereGround:"#25392a",hemisphereIntensity:1.15,ambientIntensity:0.38,
 keyPosition:[-38,42,18],keyIntensity:1.45,keyColor:"#ffe8c7",
 fillPosition:[34,20,-42],fillIntensity:0.62,fillColor:"#bdd6c7",
};
config.presentation.camera={
 near:0.1,far:220,initialFov:58,initialPosition:[0,4,28],
 views:[
  {name:"PATH PERSPECTIVE",position:[-2,3.8,34],target:[1,2.4,-32],fov:58},
  {name:"INSIDE THE GROVE",position:[4.5,4,12],target:[9,6.2,-18],fov:66},
  {name:"ELEVATED WIDE VIEW",position:[0,86,96],target:[0,0,0],fov:52},
 ],
};

export const JAPANESE_BAMBOO_FOREST_CONFIG:ForestConfig=config;
