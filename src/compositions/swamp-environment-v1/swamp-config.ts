import type {ForestConfig} from "../forest-environment-v1/forest-config.ts";

/** Swamp-specific values retain the validated forest natural-environment contract. */
export const SWAMP_CONFIG:ForestConfig={
 world:{
  bounds:{minX:-66,maxX:66,minZ:-66,maxZ:66},
  terrain:{
   ridges:[{amplitude:.65,centerX:-28,zSlope:.1,widthSquared:260},{amplitude:.55,centerX:31,zSlope:-.08,widthSquared:220}],
   hills:[{strength:.42,centerX:-38,centerZ:-28,spreadX:13,spreadZ:18},{strength:.36,centerX:35,centerZ:34,spreadX:15,spreadZ:13},{strength:.28,centerX:8,centerZ:-42,spreadX:17,spreadZ:10}],
   depressions:[{strength:1.75,centerX:-19,centerZ:-10,spreadX:22,spreadZ:18},{strength:1.45,centerX:20,centerZ:9,spreadX:24,spreadZ:20},{strength:1.7,centerX:4,centerZ:43,spreadX:27,spreadZ:13},{strength:1.05,centerX:-42,centerZ:42,spreadX:12,spreadZ:20}],
   rollingWaves:[{amplitude:.28,xFrequency:.055,zFrequency:.036,shape:"sin"},{amplitude:.18,xFrequency:-.04,zFrequency:.064,shape:"cos"}],
   detailWaves:[{amplitude:.07,xFrequency:.19,zFrequency:.14,shape:"sin"},{amplitude:.045,xFrequency:-.16,zFrequency:.21,shape:"cos"}],
  },
  density:{
   base:.62,waves:[{amplitude:.12,xFrequency:.07,zFrequency:.05,shape:"sin"},{amplitude:.1,xFrequency:-.06,zFrequency:.08,shape:"cos"}],
   clusters:[{strength:.2,centerX:-34,centerZ:-5,spreadX:19,spreadZ:22},{strength:.19,centerX:32,centerZ:-33,spreadX:19,spreadZ:18},{strength:.18,centerX:18,centerZ:34,spreadX:19,spreadZ:18}],
   clearings:[{strength:.23,centerX:-4,centerZ:-23,spreadX:14,spreadZ:11},{strength:.27,centerX:26,centerZ:9,spreadX:14,spreadZ:16},{strength:.2,centerX:-34,centerZ:35,spreadX:12,spreadZ:15}],
   min:.16,max:.96,
  },
  corridor:{
   startZ:-66,endZ:66,segments:240,centerOffset:0,
   centerWaves:[{amplitude:4.2,frequency:.052,phase:.5},{amplitude:1.6,frequency:.14,phase:1.2}],
   halfWidthBase:3.4,widthWaves:[{amplitude:.7,frequency:.11,phase:.3},{amplitude:.35,frequency:.23,phase:1.4}],
   edgeWaves:[{amplitude:.55,frequency:.19,phase:.7,shape:"sin"},{amplitude:.22,frequency:.34,phase:1.8,shape:"cos"}],
   surfaceOffset:.035,
  },
 },
 scatterLayers:{
  canopy:{count:205,attempts:72000,seed:51731,cellSize:4.5,neighbourCells:3,minimumSpacing:{base:4.5,densityFactor:1.4},densityAcceptance:{mode:"density-scaled",multiplier:.98},corridorClearance:1.4,heightOffset:0,youngProbability:.08,youngScale:[.7,.86],matureScale:[.82,1.18]},
  understory:{count:1550,attempts:100000,seed:82913,cellSize:1.6,neighbourCells:2,minimumSpacing:.9,densityAcceptance:{mode:"open-clustered",openMaxDensity:.66,openProbability:.6,minimumDensity:.2,clusteredAcceptance:.94},clusterAround:{layer:"canopy",probability:.75,distance:{radiusFactor:.5,jitter:3.6}},corridorClearance:.4,heightOffset:.02,placementRadius:.36},
 },
 assets:{
  seed:73621,
  deciduousModels:["stylized-nature/common-tree-1","stylized-nature/common-tree-2","stylized-nature/common-tree-3","stylized-nature/common-tree-4","stylized-nature/common-tree-5"],
  coniferModels:["stylized-nature/common-tree-2","stylized-nature/common-tree-4","stylized-nature/common-tree-5"],
  pineChanceBase:0,pineChanceDensityFactor:0,
  foliageColors:["#536c45","#667b4c","#778751","#405c42","#8a9858","#49634b","#64734a"],denseDensityThreshold:.54,
  groundAssets:[
   {id:"stylized-nature/bush-common",denseWeight:.12,denseScale:[.52,.85],openWeight:.08,openScale:[.48,.76]},
   {id:"stylized-nature/fern-1",denseWeight:.14,denseScale:[.11,.17],openWeight:.04,openScale:[.1,.15]},
   {id:"stylized-nature/grass-common-short",denseWeight:.07,denseScale:[.65,.95],openWeight:.14,openScale:[.65,1.05]},
   {id:"stylized-nature/grass-common-tall",denseWeight:.22,denseScale:[.52,.83],openWeight:.2,openScale:[.55,.88]},
   {id:"stylized-nature/mushroom-common",denseWeight:.09,denseScale:[.65,1.05],openWeight:.08,openScale:[.62,1]},
   {id:"stylized-nature/pebble-round-1",denseWeight:.08,denseScale:[.75,1.2],openWeight:.12,openScale:[.8,1.3]},
   {id:"stylized-nature/rock-medium-1",denseWeight:.09,denseScale:[.16,.3],openWeight:.12,openScale:[.18,.34]},
   {id:"stylized-nature/plant-1",denseWeight:.19,denseScale:[.52,.84],openWeight:.1,openScale:[.48,.8]},
  ],
 },
 presentation:{
  ground:{size:[140,140],segments:[230,230],clearingColor:"#596c4b",woodlandColor:"#344d37",deepWoodlandColor:"#253c30",soilColor:"#49392c",woodlandBlendRange:[.04,.7],deepBlendRange:[.62,.98],deepBlendStrength:.35,soilWaves:[{amplitude:1,xFrequency:.14,zFrequency:-.17,shape:"sin"},{amplitude:.8,xFrequency:.16,zFrequency:.12,shape:"cos"}],soilVariationScale:.06,soilVariationOffset:.07,soilVariationMax:.18},
  path:{color:"#514032"},atmosphere:{background:"#667e76",fogColor:"#7d958a",fogNear:24,fogFar:116},
  lighting:{hemisphereSky:"#d8e6d9",hemisphereGround:"#17271f",hemisphereIntensity:1.05,ambientIntensity:.32,keyPosition:[-32,38,18],keyIntensity:1.45,keyColor:"#f6dfb4",fillPosition:[27,19,-34],fillIntensity:.65,fillColor:"#a8c9bc"},
  camera:{near:.1,far:220,initialFov:48,initialPosition:[0,3.8,25],views:[
   {name:"GROUND-LEVEL · THROUGH THE WATER",position:[-1.5,3.8,30],target:[2,1.8,-23],fov:48},
   {name:"INSIDE THE REEDS",position:[-18,2.9,-4],target:[5,3.2,-28],fov:57},
   {name:"ELEVATED SWAMP OVERVIEW",position:[72,65,84],target:[0,0,-3],fov:47}
  ]},
 },
};
