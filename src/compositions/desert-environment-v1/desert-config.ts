import type {EnvironmentWave} from "../../shared/world/environment-world.ts";
import type {EnvironmentConfig} from "../../shared/world/environment-config.ts";
import type {ScatterLayerConfig} from "../../shared/world/scatter.ts";

type DesertAssets={seed:number;choices:Array<{id:string;weight:number;scale:[number,number]}>};
type DesertPresentation={
  ground:{
    size:[number,number];segments:[number,number];sandColor:string;rockyColor:string;darkRockColor:string;
    soilColor:string;rockyBlendRange:[number,number];darkBlendRange:[number,number];darkBlendStrength:number;
    soilWaves:EnvironmentWave[];soilVariationScale:number;soilVariationOffset:number;soilVariationMax:number;
  };
  corridor:{color:string};
  atmosphere:{background:string;fogColor:string;fogNear:number;fogFar:number};
  lighting:{
    hemisphereSky:string;hemisphereGround:string;hemisphereIntensity:number;ambientIntensity:number;
    keyPosition:[number,number,number];keyIntensity:number;keyColor:string;
    fillPosition:[number,number,number];fillIntensity:number;fillColor:string;
  };
  camera:{
    near:number;far:number;initialFov:number;initialPosition:[number,number,number];
    position:[number,number,number];target:[number,number,number];fov:number;
  };
};
export type DesertConfig=EnvironmentConfig<{surface:ScatterLayerConfig},DesertAssets,DesertPresentation>;

export const DESERT_CONFIG:DesertConfig={
  world:{
    bounds:{minX:-60,maxX:60,minZ:-60,maxZ:60},
    terrain:{
      ridges:[
        {amplitude:2.2,centerX:-43,zSlope:0.18,widthSquared:110},
        {amplitude:3.3,centerX:-18,zSlope:-0.09,widthSquared:190},
        {amplitude:4.1,centerX:13,zSlope:0.11,widthSquared:260},
        {amplitude:2.8,centerX:43,zSlope:-0.16,widthSquared:160},
      ],
      hills:[],depressions:[],
      rollingWaves:[
        {amplitude:0.95,xFrequency:0.027,zFrequency:0.045,shape:"sin"},
        {amplitude:0.65,xFrequency:-0.034,zFrequency:0.021,shape:"cos"},
      ],
      detailWaves:[
        {amplitude:0.12,xFrequency:0.16,zFrequency:0.13,shape:"sin"},
        {amplitude:0.08,xFrequency:-0.12,zFrequency:0.19,shape:"cos"},
      ],
    },
    density:{
      base:0.15,
      waves:[
        {amplitude:0.035,xFrequency:0.052,zFrequency:0.041,shape:"sin"},
        {amplitude:0.025,xFrequency:-0.047,zFrequency:0.063,shape:"cos"},
      ],
      clusters:[
        {strength:0.34,centerX:-29,centerZ:-17,spreadX:12,spreadZ:15},
        {strength:0.42,centerX:24,centerZ:23,spreadX:14,spreadZ:11},
        {strength:0.28,centerX:8,centerZ:-39,spreadX:10,spreadZ:9},
      ],
      clearings:[],min:0.05,max:0.78,
    },
    corridor:{
      startZ:-59,endZ:59,segments:240,centerOffset:-1,
      centerWaves:[
        {amplitude:5.2,frequency:0.036,phase:0.45},
        {amplitude:1.1,frequency:0.11,phase:1.1},
      ],
      halfWidthBase:4.8,
      widthWaves:[
        {amplitude:0.65,frequency:0.09,phase:0.4},
        {amplitude:0.25,frequency:0.23,phase:0},
      ],
      edgeWaves:[{amplitude:0.18,frequency:0.27,phase:0.1,shape:"sin"}],
      surfaceOffset:0.09,
    },
  },
  scatterLayers: {surface:{
    count:240,attempts:42000,seed:72419,cellSize:1.5,neighbourCells:2,
    minimumSpacing:2.2,corridorClearance:3.2,densityAcceptance:{mode:"fixed", probability:0.88},heightOffset:0.04,placementRadius:0.4,
  }},
  assets:{
    seed:84107,
    choices:[
      {id:"stylized-nature/rock-medium-1",weight:0.38,scale:[0.2,0.42]},
      {id:"stylized-nature/pebble-round-1",weight:0.62,scale:[0.8,1.4]},
    ],
  },
  presentation:{
    ground:{
      size:[128,128],segments:[180,180],
      sandColor:"#d8c08b",rockyColor:"#bd945f",darkRockColor:"#987047",soilColor:"#c29b68",
      rockyBlendRange:[0.16,0.58],darkBlendRange:[0.58,0.78],darkBlendStrength:0.24,
      soilWaves:[
        {amplitude:1,xFrequency:0.11,zFrequency:-0.15,shape:"sin"},
        {amplitude:0.8,xFrequency:0.16,zFrequency:0.09,shape:"cos"},
      ],
      soilVariationScale:0.055,soilVariationOffset:0.055,soilVariationMax:0.12,
    },
    corridor:{color:"#ead7a8"},
    atmosphere:{background:"#e6c997",fogColor:"#e6c997",fogNear:85,fogFar:190},
    lighting:{
      hemisphereSky:"#ffe6bd",hemisphereGround:"#795d3c",hemisphereIntensity:1.5,ambientIntensity:0.42,
      keyPosition:[-32,48,20],keyIntensity:2.2,keyColor:"#fff0d0",
      fillPosition:[28,22,-30],fillIntensity:0.42,fillColor:"#f6d29a",
    },
    camera:{
      near:0.1,far:260,initialFov:44,initialPosition:[0,28,46],
      position:[0,28,46],target:[0,1,-12],fov:44,
    },
  },
};
