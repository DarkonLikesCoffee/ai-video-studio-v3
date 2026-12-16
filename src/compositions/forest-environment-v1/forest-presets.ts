import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "./forest-config.ts";

const cloneDefault = ():ForestConfig =>
  JSON.parse(JSON.stringify(DEFAULT_FOREST_CONFIG)) as ForestConfig;

/** Existing look, exported with an explicit preset name for comparisons. */
export const AUTUMN_FOREST_CONFIG = DEFAULT_FOREST_CONFIG;

/** Dense evergreen-dominant woodland with compact tree spacing and dark ground colours. */
const densePine = cloneDefault();
densePine.world.density.base = 0.76;
densePine.world.density.waves = [
  {amplitude:0.1,xFrequency:0.075,zFrequency:0.052,shape:"sin"},
  {amplitude:0.08,xFrequency:-0.061,zFrequency:0.083,shape:"cos"},
];
densePine.world.density.clusters = [
  {strength:0.22,centerX:-31,centerZ:-8,spreadX:19,spreadZ:22},
  {strength:0.24,centerX:29,centerZ:-34,spreadX:21,spreadZ:19},
  {strength:0.2,centerX:16,centerZ:29,spreadX:20,spreadZ:18},
];
densePine.world.density.clearings = [
  {strength:0.28,centerX:-5,centerZ:-16,spreadX:8,spreadZ:7},
  {strength:0.24,centerX:35,centerZ:12,spreadX:8,spreadZ:9},
  {strength:0.22,centerX:-36,centerZ:37,spreadX:9,spreadZ:8},
];
densePine.scatterLayers.canopy.count = 850;
densePine.scatterLayers.canopy.attempts = 130000;
densePine.scatterLayers.canopy.minimumSpacing.base = 2.65;
densePine.scatterLayers.canopy.minimumSpacing.densityFactor = 0.9;
densePine.scatterLayers.canopy.youngProbability = 0.13;
densePine.scatterLayers.understory.count = 6800;
densePine.scatterLayers.understory.attempts = 210000;
densePine.scatterLayers.understory.clusterAround.probability = 0.82;
densePine.scatterLayers.understory.minimumSpacing = 0.78;
densePine.assets.pineChanceBase = 0.7;
densePine.assets.pineChanceDensityFactor = 0.14;
densePine.assets.foliageColors = ["#486b38","#5e7d3e","#718c49","#3f6240","#879653","#55734a"];
densePine.presentation.ground.clearingColor = "#52644a";
densePine.presentation.ground.woodlandColor = "#294432";
densePine.presentation.ground.deepWoodlandColor = "#1c3529";
densePine.presentation.ground.soilColor = "#403b2d";
densePine.presentation.atmosphere.background = "#9eafa5";
densePine.presentation.atmosphere.fogColor = "#9eafa5";
densePine.presentation.lighting.hemisphereSky = "#d5e0d9";
densePine.presentation.lighting.hemisphereGround = "#1c3025";
densePine.presentation.lighting.keyColor = "#f4e3c3";
densePine.presentation.lighting.fillColor = "#a9c5b5";
export const DENSE_PINE_FOREST_CONFIG = densePine;

/** Open mixed woodland with broad meadows, low tree density and a grassier floor. */
const sparseWoodland = cloneDefault();
sparseWoodland.world.density.base = 0.34;
sparseWoodland.world.density.waves = [
  {amplitude:0.1,xFrequency:0.075,zFrequency:0.052,shape:"sin"},
  {amplitude:0.07,xFrequency:-0.061,zFrequency:0.083,shape:"cos"},
];
sparseWoodland.world.density.clusters = [
  {strength:0.1,centerX:-31,centerZ:-8,spreadX:16,spreadZ:18},
  {strength:0.12,centerX:29,centerZ:-34,spreadX:17,spreadZ:15},
  {strength:0.09,centerX:16,centerZ:29,spreadX:16,spreadZ:14},
];
sparseWoodland.world.density.clearings = [
  {strength:0.82,centerX:-5,centerZ:-16,spreadX:17,spreadZ:14},
  {strength:0.78,centerX:35,centerZ:12,spreadX:16,spreadZ:17},
  {strength:0.72,centerX:-36,centerZ:37,spreadX:17,spreadZ:15},
];
sparseWoodland.scatterLayers.canopy.count = 300;
sparseWoodland.scatterLayers.canopy.attempts = 120000;
sparseWoodland.scatterLayers.canopy.minimumSpacing.base = 4.1;
sparseWoodland.scatterLayers.canopy.minimumSpacing.densityFactor = 1.25;
sparseWoodland.scatterLayers.canopy.neighbourCells = 3;
sparseWoodland.scatterLayers.canopy.densityAcceptance.multiplier = 0.85;
sparseWoodland.scatterLayers.canopy.youngProbability = 0.14;
sparseWoodland.scatterLayers.canopy.youngScale = [0.52,0.72];
sparseWoodland.scatterLayers.canopy.matureScale = [0.85,1.22];
sparseWoodland.scatterLayers.understory.count = 3200;
sparseWoodland.scatterLayers.understory.attempts = 180000;
sparseWoodland.scatterLayers.understory.clusterAround.probability = 0.42;
sparseWoodland.scatterLayers.understory.densityAcceptance.openMaxDensity = 0.78;
sparseWoodland.scatterLayers.understory.densityAcceptance.openProbability = 0.9;
sparseWoodland.scatterLayers.understory.densityAcceptance.minimumDensity = 0.08;
sparseWoodland.scatterLayers.understory.minimumSpacing = 1.02;
sparseWoodland.assets.pineChanceBase = 0.03;
sparseWoodland.assets.pineChanceDensityFactor = 0.08;
sparseWoodland.assets.foliageColors = ["#5c8a47","#7fa34f","#a2ad55","#477348","#b5a85b","#8d9f57"];
for (const asset of sparseWoodland.assets.groundAssets) {
  if (asset.id.includes("grass")) { asset.openWeight = 0.42; asset.denseWeight = 0.25; }
  if (asset.id.includes("rock") || asset.id.includes("pebble")) { asset.openWeight = 0.18; asset.denseWeight = 0.1; }
  if (asset.id.includes("fern") || asset.id.includes("bush")) { asset.openWeight *= 0.65; }
}
sparseWoodland.presentation.ground.clearingColor = "#8b9670";
sparseWoodland.presentation.ground.woodlandColor = "#58734b";
sparseWoodland.presentation.ground.deepWoodlandColor = "#3e5b3e";
sparseWoodland.presentation.ground.soilColor = "#776044";
sparseWoodland.presentation.atmosphere.background = "#bbcbc5";
sparseWoodland.presentation.atmosphere.fogColor = "#bbcbc5";
sparseWoodland.presentation.lighting.hemisphereSky = "#e2eee8";
sparseWoodland.presentation.lighting.hemisphereGround = "#354332";
sparseWoodland.presentation.lighting.keyColor = "#fff0d4";
sparseWoodland.presentation.lighting.fillColor = "#c5d8e2";
export const SPARSE_WOODLAND_CONFIG = sparseWoodland;

export const FOREST_CONFIG_PRESETS = [
  {id:"autumn",name:"AUTUMN FOREST",config:AUTUMN_FOREST_CONFIG},
  {id:"dense-pine",name:"DENSE PINE FOREST",config:DENSE_PINE_FOREST_CONFIG},
  {id:"sparse",name:"SPARSE WOODLAND",config:SPARSE_WOODLAND_CONFIG},
] as const;
