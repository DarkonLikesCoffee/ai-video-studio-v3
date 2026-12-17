import type {EnvironmentCorridorConfig,EnvironmentGaussian,EnvironmentWave} from "../../shared/world/environment-world.ts";
import type {EnvironmentConfig} from "../../shared/world/environment-config.ts";
import type {ScatterDensityAcceptance,ScatterLayerConfig} from "../../shared/world/scatter.ts";
import type {WaterSystemConfig} from "../../shared/world/water-world.ts";

export const FOREST_WATER_SHORELINE_TRANSITION_WIDTH = 4.5;
export const FOREST_WATER_DRY_MARGIN = 6.5;

export type ForestWave=EnvironmentWave;
export type ForestGaussian=EnvironmentGaussian;
export type ForestPathConfig=EnvironmentCorridorConfig;

type ForestCanopyLayer=Omit<ScatterLayerConfig,"minimumSpacing"|"densityAcceptance"|"clusterAround">&{
  minimumSpacing:{base:number;densityFactor:number};
  densityAcceptance:Extract<ScatterDensityAcceptance,{mode:"density-scaled"}>;
  youngProbability:number;youngScale:[number,number];matureScale:[number,number];
};
type ForestUnderstoryLayer=Omit<ScatterLayerConfig,"minimumSpacing"|"densityAcceptance"|"clusterAround">&{
  minimumSpacing:number;
  densityAcceptance:Extract<ScatterDensityAcceptance,{mode:"open-clustered"}>;
  clusterAround:NonNullable<ScatterLayerConfig["clusterAround"]>;
};
type ForestAssets={
  seed:number;deciduousModels:string[];coniferModels:string[];pineChanceBase:number;
  pineChanceDensityFactor:number;foliageColors:string[];denseDensityThreshold:number;
  groundAssets:Array<{
    id:string;denseWeight:number;denseScale:[number,number];openWeight:number;openScale:[number,number];
  }>;
};
type ForestPresentation={
  ground:{
    size:[number,number];segments:[number,number];clearingColor:string;woodlandColor:string;
    deepWoodlandColor:string;soilColor:string;woodlandBlendRange:[number,number];
    deepBlendRange:[number,number];deepBlendStrength:number;soilWaves:ForestWave[];
    soilVariationScale:number;soilVariationOffset:number;soilVariationMax:number;
  };
  path:{color:string};
  atmosphere:{background:string;fogColor:string;fogNear:number;fogFar:number};
  lighting:{
    hemisphereSky:string;hemisphereGround:string;hemisphereIntensity:number;ambientIntensity:number;
    keyPosition:[number,number,number];keyIntensity:number;keyColor:string;
    fillPosition:[number,number,number];fillIntensity:number;fillColor:string;
  };
  camera:{
    near:number;far:number;initialFov:number;initialPosition:[number,number,number];
    views:Array<{
      name:string;position:[number,number,number];target:[number,number,number];fov:number;
      top?:boolean;groundFocus?:boolean;groundViewOffset?:[number,number,number];
    }>;
  };
};

export type ForestConfig=EnvironmentConfig<{
  canopy:ForestCanopyLayer;
  understory:ForestUnderstoryLayer;
},ForestAssets,ForestPresentation>&{
  /** Optional shared water bodies; omitted water preserves the legacy forest exactly. */
  water?:WaterSystemConfig;
};

export const DEFAULT_FOREST_CONFIG: ForestConfig = {
  world: {
    bounds: { minX: -75, maxX: 75, minZ: -75, maxZ: 75 },
    terrain: {
      ridges: [
        { amplitude: 2.7, centerX: 30, zSlope: -0.16, widthSquared: 210 },
        { amplitude: 2.1, centerX: -34, zSlope: 0.12, widthSquared: 270 },
      ],
      hills: [
        { strength: 3.4, centerX: -27, centerZ: -30, spreadX: 17, spreadZ: 21 },
        { strength: 2.6, centerX: 24, centerZ: -3, spreadX: 20, spreadZ: 16 },
      ],
      depressions: [
        { strength: 1.9, centerX: 3, centerZ: -38, spreadX: 15, spreadZ: 12 },
        { strength: 1.25, centerX: -25, centerZ: 27, spreadX: 19, spreadZ: 15 },
      ],
      rollingWaves: [
        { amplitude: 1.05, xFrequency: 0.052, zFrequency: 0.031, shape: "sin" },
        { amplitude: 0.75, xFrequency: -0.041, zFrequency: 0.067, shape: "cos" },
      ],
      detailWaves: [
        { amplitude: 0.22, xFrequency: 0.19, zFrequency: 0.13, shape: "sin" },
        { amplitude: 0.14, xFrequency: -0.17, zFrequency: 0.23, shape: "cos" },
      ],
    },
    density: {
      base: 0.58,
      waves: [
        { amplitude: 0.16, xFrequency: 0.075, zFrequency: 0.052, shape: "sin" },
        { amplitude: 0.13, xFrequency: -0.061, zFrequency: 0.083, shape: "cos" },
      ],
      clusters: [
        { strength: 0.17, centerX: -31, centerZ: -8, spreadX: 17, spreadZ: 20 },
        { strength: 0.2, centerX: 29, centerZ: -34, spreadX: 19, spreadZ: 17 },
        { strength: 0.16, centerX: 16, centerZ: 29, spreadX: 18, spreadZ: 16 },
      ],
      clearings: [
        { strength: 0.72, centerX: -5, centerZ: -16, spreadX: 11, spreadZ: 9 },
        { strength: 0.68, centerX: 35, centerZ: 12, spreadX: 10, spreadZ: 12 },
        { strength: 0.62, centerX: -36, centerZ: 37, spreadX: 12, spreadZ: 10 },
      ],
      min: 0.06,
      max: 0.98,
    },
    corridor: {
      startZ: -78,
      endZ: 78,
      segments: 280,
      centerOffset: 0,
      centerWaves: [
        { amplitude: 2.8, frequency: 0.065, phase: 0.78 },
        { amplitude: 0.65, frequency: 0.17, phase: 0 },
      ],
      halfWidthBase: 2.35,
      widthWaves: [
        { amplitude: 0.38, frequency: 0.13, phase: 0.8 },
        { amplitude: 0.16, frequency: 0.37, phase: 0 },
      ],
      edgeWaves: [
        { amplitude: 0.22, frequency: 0.31, phase: 0, shape: "sin" },
        { amplitude: 0.14, frequency: 0.17, phase: 0, shape: "cos" },
      ],
      surfaceOffset: 0.075,
    },
  },
  scatterLayers: {
    canopy: {
      count: 700,
      attempts: 82000,
      seed: 45130,
      cellSize: 2.5,
      neighbourCells: 2,
      minimumSpacing: {base:3.15, densityFactor:1.15},
      densityAcceptance: {mode:"density-scaled", multiplier:0.98},
      corridorClearance:1.8, heightOffset:0,
      youngProbability: 0.09,
      youngScale: [0.48, 0.68],
      matureScale: [0.78, 1.12],
    },
    understory: {
      count: 6000,
      attempts: 180000,
      seed: 81723,
      densityAcceptance: {mode:"open-clustered", openMaxDensity:0.6, openProbability:0.78, minimumDensity:0.18, clusteredAcceptance:0.92},
      clusterAround: {layer:"canopy", probability:0.72, distance:{radiusFactor:0.45, jitter:3.3}},
      cellSize: 1.8,
      neighbourCells:1, corridorClearance:1.25,
      minimumSpacing: 0.88,
      heightOffset: 0.025,
      placementRadius: 0.35,
    }
  },
  assets: {
      seed: 60391,
      deciduousModels: [
        "stylized-nature/common-tree-1",
        "stylized-nature/common-tree-2",
        "stylized-nature/common-tree-3",
        "stylized-nature/common-tree-4",
        "stylized-nature/common-tree-5",
      ],
      coniferModels: [
        "stylized-nature/pine-1",
        "stylized-nature/pine-2",
        "stylized-nature/pine-3",
        "stylized-nature/pine-4",
        "stylized-nature/pine-5",
      ],
      pineChanceBase: 0.08,
      pineChanceDensityFactor: 0.16,
      foliageColors: ["#dc6a32", "#e98438", "#c84a32", "#e49a43", "#b94b32", "#d65b2f", "#c97a3b", "#ea7e32"],
      denseDensityThreshold: 0.56,
      groundAssets: [
        { id: "stylized-nature/bush-common", denseWeight: 0.08, denseScale: [0.58, 0.86], openWeight: 0.02, openScale: [0.5, 0.76] },
        { id: "stylized-nature/bush-common-flowers", denseWeight: 0.03, denseScale: [0.54, 0.78], openWeight: 0.04, openScale: [0.54, 0.8] },
        { id: "stylized-nature/fern-1", denseWeight: 0.12, denseScale: [0.15, 0.23], openWeight: 0.02, openScale: [0.15, 0.22] },
        { id: "stylized-nature/grass-common-short", denseWeight: 0.24, denseScale: [0.7, 1.15], openWeight: 0.33, openScale: [0.75, 1.2] },
        { id: "stylized-nature/grass-common-tall", denseWeight: 0.2, denseScale: [0.52, 0.82], openWeight: 0.22, openScale: [0.55, 0.82] },
        { id: "stylized-nature/flower-3-group", denseWeight: 0.03, denseScale: [0.38, 0.57], openWeight: 0.07, openScale: [0.4, 0.62] },
        { id: "stylized-nature/mushroom-common", denseWeight: 0.04, denseScale: [0.7, 1.05], openWeight: 0.02, openScale: [0.68, 1] },
        { id: "stylized-nature/pebble-round-1", denseWeight: 0.11, denseScale: [0.85, 1.35], openWeight: 0.13, openScale: [0.9, 1.45] },
        { id: "stylized-nature/rock-medium-1", denseWeight: 0.12, denseScale: [0.22, 0.4], openWeight: 0.12, openScale: [0.22, 0.42] },
        { id: "stylized-nature/plant-1", denseWeight: 0.03, denseScale: [0.58, 0.88], openWeight: 0.03, openScale: [0.58, 0.86] },
      ],
    },
  presentation: {
    ground: {
      size: [160, 160],
      segments: [220, 220],
      clearingColor: "#71806a",
      woodlandColor: "#3b5940",
      deepWoodlandColor: "#2e4935",
      soilColor: "#62513b",
      woodlandBlendRange: [0.08, 0.82],
      deepBlendRange: [0.78, 0.99],
      deepBlendStrength: 0.28,
      soilWaves: [
        { amplitude: 1, xFrequency: 0.14, zFrequency: -0.19, shape: "sin" },
        { amplitude: 1, xFrequency: 0.16, zFrequency: 0.11, shape: "cos" },
      ],
      soilVariationScale: 0.055,
      soilVariationOffset: 0.055,
      soilVariationMax: 0.14,
    },
    path: { color: "#66513d" },
    atmosphere: { background: "#a7bbb4", fogColor: "#a7bbb4", fogNear: 75, fogFar: 185 },
    lighting: {
      hemisphereSky: "#e0e9e3",
      hemisphereGround: "#283a2c",
      hemisphereIntensity: 1.3,
      ambientIntensity: 0.35,
      keyPosition: [-28, 42, 18],
      keyIntensity: 2,
      keyColor: "#ffe4bd",
      fillPosition: [24, 18, -34],
      fillIntensity: 0.5,
      fillColor: "#b9d1db",
    },
    camera: {
      near: 0.1,
      far: 260,
      initialFov: 45,
      initialPosition: [0, 13, 35],
      views: [
        { name: "GROUND-LEVEL VIEW", position: [0, 13, 35], target: [0, -5, -22], fov: 45 },
        { name: "WIDE FOREST VIEW", position: [0, 36, 68], target: [0, 0, -10], fov: 46 },
        { name: "AERIAL DISTRIBUTION", position: [0, 90, 4], target: [0, 0, -12], fov: 38, top: true },
        { name: "ELEVATED DIAGONAL VIEW", position: [46, 43, 54], target: [0, 1, -18], fov: 38 },
        { name: "GROUND ASSET DISTRIBUTION · TREES HIDDEN", position: [0, 0, 0], target: [0, 0, 0], fov: 44, groundFocus: true, groundViewOffset: [-6, 14, 9] },
      ],
    },
  },
};
