import type {WaterSystemConfig} from "../../shared/world/water-world.ts";
const shoreline=Array.from({length:64},(_,i)=>{
 const a=i/64*Math.PI*2;
 const radial=1+.075*Math.sin(3*a+.4)+.035*Math.cos(5*a-.7)+.018*Math.sin(9*a);
 return{x:Math.cos(a)*24*radial,z:Math.sin(a)*17*radial};
});
export const LAKESIDE_WATER_CONFIG:WaterSystemConfig={
 shorelineBand:3.2,
 bodies:[{id:"willowmere",kind:"lake",surfaceElevation:1.55,bedElevation:-2.7,
  boundary:{kind:"polygon",points:shoreline},
  hydrology:{regime:"still",connections:[]}}]
};
