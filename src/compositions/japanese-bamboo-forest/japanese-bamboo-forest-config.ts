import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "../forest-environment-v1/forest-config.ts";

// Composition-local configuration. Reuses the established forest world/scatter contracts;
// no shared environment-generation code is changed.
const config=structuredClone(DEFAULT_FOREST_CONFIG) as ForestConfig;

config.world.bounds={minX:-52,maxX:52,minZ:-52,maxZ:52};
config.world.terrain.ridges=[
 {amplitude:0.45,centerX:25,zSlope:-0.08,widthSquared:260},
 {amplitude:0.32,centerX:-28,zSlope:0.06,widthSquared:300},
];
config.world.terrain.hills=[
 {strength:0.65,centerX:-24,centerZ:-28,spreadX:22,spreadZ:25},
 {strength:0.42,centerX:22,centerZ:18,spreadX:24,spreadZ:22},
];
config.world.terrain.depressions=[
 {strength:0.25,centerX:0,centerZ:-12,spreadX:18,spreadZ:14},
];
config.world.terrain.rollingWaves=[
 {amplitude:0.24,xFrequency:0.045,zFrequency:0.035,shape:"sin"},
 {amplitude:0.16,xFrequency:-0.038,zFrequency:0.052,shape:"cos"},
];
config.world.terrain.detailWaves=[
 {amplitude:0.045,xFrequency:0.17,zFrequency:0.13,shape:"sin"},
];
config.world.density.base=0.78;
config.world.density.waves=[
 {amplitude:0.075,xFrequency:0.055,zFrequency:0.043,shape:"sin"},
 {amplitude:0.055,xFrequency:-0.047,zFrequency:0.061,shape:"cos"},
];
config.world.density.clusters=[
 {strength:0.12,centerX:-28,centerZ:-12,spreadX:19,spreadZ:23},
 {strength:0.14,centerX:27,centerZ:-29,spreadX:18,spreadZ:20},
 {strength:0.1,centerX:14,centerZ:30,spreadX:20,spreadZ:18},
];
config.world.density.clearings=[
 {strength:0.28,centerX:-5,centerZ:-18,spreadX:8,spreadZ:8},
 {strength:0.22,centerX:31,centerZ:14,spreadX:8,spreadZ:10},
];
config.world.density.min=0.12;
config.world.density.max=0.98;
config.world.corridor={
 startZ:-54,endZ:54,segments:240,centerOffset:0,
 centerWaves:[
  {amplitude:1.75,frequency:0.052,phase:0.6},
  {amplitude:0.42,frequency:0.14,phase:0},
 ],
 halfWidthBase:1.65,
 widthWaves:[
  {amplitude:0.28,frequency:0.11,phase:0.7},
  {amplitude:0.12,frequency:0.29,phase:0},
 ],
 edgeWaves:[
  {amplitude:0.16,frequency:0.27,phase:0,shape:"sin"},
  {amplitude:0.1,frequency:0.16,phase:0.4,shape:"cos"},
 ],
 surfaceOffset:0.06,
};

config.scatterLayers.canopy={
 count:650,attempts:150000,seed:240619,
 cellSize:2.1,neighbourCells:2,
 minimumSpacing:{base:2.05,densityFactor:0.48},
 densityAcceptance:{mode:"density-scaled",multiplier:1.02},
 corridorClearance:1.25,heightOffset:0,
 youngProbability:0.13,youngScale:[0.66,0.82],matureScale:[0.86,1.04],
};
config.scatterLayers.understory={
 count:2800,attempts:170000,seed:240620,
 densityAcceptance:{mode:"open-clustered",openMaxDensity:0.9,openProbability:0.88,minimumDensity:0.16,clusteredAcceptance:0.96},
 clusterAround:{layer:"canopy",probability:0.78,distance:{radiusFactor:0.55,jitter:2.7}},
 cellSize:1.15,neighbourCells:1,corridorClearance:0.72,
 minimumSpacing:0.62,heightOffset:0.02,placementRadius:0.28,
};

config.assets.seed=240621;
config.assets.deciduousModels=[
 "cube-world/bamboo","cube-world/bamboo-mid","cube-world/bamboo-small",
];
config.assets.coniferModels=[
 "cube-world/tree-1","cube-world/tree-2","cube-world/tree-3",
];
// The background tree variants are deliberately rare; the bamboo models dominate the canopy.
config.assets.pineChanceBase=0.035;
config.assets.pineChanceDensityFactor=0.012;
config.assets.foliageColors=["#4f7947","#638c4e","#789b58","#3d6940"];
config.assets.denseDensityThreshold=0.58;
config.assets.groundAssets=[
 {id:"cube-world/grass-small",denseWeight:0.24,denseScale:[0.62,0.92],openWeight:0.19,openScale:[0.58,0.88]},
 {id:"cube-world/grass-big",denseWeight:0.16,denseScale:[0.48,0.76],openWeight:0.12,openScale:[0.44,0.72]},
 {id:"cube-world/plant-2",denseWeight:0.1,denseScale:[0.2,0.32],openWeight:0.12,openScale:[0.2,0.34]},
 {id:"cube-world/plant-3",denseWeight:0.09,denseScale:[0.16,0.27],openWeight:0.1,openScale:[0.16,0.28]},
 {id:"cube-world/bush",denseWeight:0.035,denseScale:[0.2,0.3],openWeight:0.045,openScale:[0.19,0.29]},
 {id:"cube-world/rock-1",denseWeight:0.1,denseScale:[0.48,0.78],openWeight:0.13,openScale:[0.5,0.82]},
 {id:"cube-world/rock-2",denseWeight:0.075,denseScale:[0.38,0.62],openWeight:0.09,openScale:[0.4,0.66]},
 {id:"cube-world/flowers-1",denseWeight:0.055,denseScale:[0.2,0.34],openWeight:0.08,openScale:[0.2,0.36]},
 {id:"cube-world/flowers-2",denseWeight:0.055,denseScale:[0.2,0.34],openWeight:0.08,openScale:[0.2,0.36]},
];

config.presentation.ground={
 size:[112,112],segments:[180,180],
 clearingColor:"#657b51",woodlandColor:"#3e6040",deepWoodlandColor:"#294832",soilColor:"#62513b",
 woodlandBlendRange:[0.12,0.84],deepBlendRange:[0.72,0.98],deepBlendStrength:0.32,
 soilWaves:[
  {amplitude:1,xFrequency:0.13,zFrequency:-0.16,shape:"sin"},
  {amplitude:0.8,xFrequency:0.15,zFrequency:0.12,shape:"cos"},
 ],
 soilVariationScale:0.035,soilVariationOffset:0.045,soilVariationMax:0.1,
};
config.presentation.path={color:"#8a7658"};
config.presentation.atmosphere={background:"#aabeb4",fogColor:"#aabeb4",fogNear:30,fogFar:112};
config.presentation.lighting={
 hemisphereSky:"#dce9df",hemisphereGround:"#263b2b",hemisphereIntensity:1.25,ambientIntensity:0.3,
 keyPosition:[-22,28,12],keyIntensity:1.75,keyColor:"#ffe3b8",
 fillPosition:[22,15,-26],fillIntensity:0.55,fillColor:"#b6d2c4",
};
config.presentation.camera={
 near:0.1,far:170,initialFov:52,initialPosition:[0,3.2,19],
 views:[
  {name:"BAMBOO PATH · EYE LEVEL",position:[0,3.2,19],target:[0,2.4,-18],fov:52},
  {name:"ELEVATED GROVE",position:[24,18,28],target:[0,1,-10],fov:47},
 ],
};

export const JAPANESE_BAMBOO_FOREST_CONFIG:ForestConfig=config;
