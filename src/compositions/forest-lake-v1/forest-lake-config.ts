import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "../forest-environment-v1/forest-config.ts";

const config=JSON.parse(JSON.stringify(DEFAULT_FOREST_CONFIG)) as ForestConfig;
const shoreline=Array.from({length:48},(_,i)=>{
  const angle=i/48*Math.PI*2;
  const radial=1+.07*Math.sin(3*angle+.4)+.03*Math.cos(5*angle-.7)+.016*Math.sin(8*angle);
  return{x:-40+Math.cos(angle)*14*radial,z:25+Math.sin(angle)*10*radial};
});
config.water={
  shorelineBand:3.2,
  bodies:[{
    id:"forest-lake",
    kind:"lake",
    surfaceElevation:-0.55,
    bedElevation:-3.4,
    boundary:{kind:"polygon",points:shoreline},
    hydrology:{regime:"still",connections:[]},
  }],
};
config.presentation.camera.initialPosition=[-5,34,64];
config.presentation.camera.views=[
  {name:"LAKE AND FOREST",position:[-5,34,64],target:[-30,-0.5,18],fov:43},
  {name:"LAKE SHORE",position:[-23,13,45],target:[-40,-0.5,25],fov:48},
  {name:"LAKE EDGE AND BASIN CLOSE-UP",position:[-17,12,41],target:[-37,-1.2,25],fov:42},
  {name:"PATH AND LAKE CLEARANCE",position:[18,30,62],target:[-12,0,18],fov:43},
];
export const FOREST_LAKE_CONFIG=config;
