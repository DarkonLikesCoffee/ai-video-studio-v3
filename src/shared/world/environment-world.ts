/**
 * Environment-independent world fields shared by forest, desert, village, and future scenes.
 * This module knows nothing about tree species, vegetation, or environment assets.
 */
export type EnvironmentWave={
  amplitude:number;
  xFrequency?:number;
  zFrequency:number;
  frequency?:number;
  phase?:number;
  shape:"sin"|"cos";
};
export type EnvironmentGaussian={
  strength:number;
  centerX:number;
  centerZ:number;
  spreadX:number;
  spreadZ:number;
};
export type EnvironmentRidge={
  amplitude:number;
  centerX:number;
  zSlope:number;
  widthSquared:number;
};
export type EnvironmentBounds={minX:number;maxX:number;minZ:number;maxZ:number};
export type EnvironmentTerrainConfig={
  ridges:EnvironmentRidge[];
  hills:EnvironmentGaussian[];
  depressions:EnvironmentGaussian[];
  rollingWaves:EnvironmentWave[];
  detailWaves:EnvironmentWave[];
};
export type EnvironmentDensityConfig={
  base:number;
  waves:EnvironmentWave[];
  clusters:EnvironmentGaussian[];
  clearings:EnvironmentGaussian[];
  min:number;
  max:number;
};
export type EnvironmentCorridorConfig={
  startZ:number;
  endZ:number;
  segments:number;
  centerOffset:number;
  centerWaves:Array<{amplitude:number;frequency:number;phase:number}>;
  halfWidthBase:number;
  widthWaves:Array<{amplitude:number;frequency:number;phase:number}>;
  edgeWaves:Array<{amplitude:number;frequency:number;phase:number;shape:"sin"|"cos"}>;
  surfaceOffset:number;
};
export type EnvironmentWorldFieldConfig={
  bounds:EnvironmentBounds;
  terrain:EnvironmentTerrainConfig;
  density:EnvironmentDensityConfig;
  corridor:EnvironmentCorridorConfig;
};
export type EnvironmentWorldFields={
  bounds:EnvironmentBounds;
  heightAt:(x:number,z:number)=>number;
  densityAt:(x:number,z:number)=>number;
  corridorCenterAt:(z:number)=>number;
  corridorHalfWidthAt:(z:number)=>number;
  corridorEdgeOffsetAt:(z:number)=>number;
  isInsideCorridor:(x:number,z:number,clearance?:number)=>boolean;
};

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const gaussian=(x:number,z:number,feature:EnvironmentGaussian)=>
  Math.exp(-(((x-feature.centerX)/feature.spreadX)**2+((z-feature.centerZ)/feature.spreadZ)**2)*0.5);

const wave2D=(wave:EnvironmentWave,x:number,z:number)=>{
  const angle=x*(wave.xFrequency??0)+z*wave.zFrequency+(wave.phase??0);
  return wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
};

/** Evaluates deterministic terrain, density, and a curved corridor independently of placement. */
export const createEnvironmentWorldFields=(config:EnvironmentWorldFieldConfig):EnvironmentWorldFields=>{
  const {terrain,density,corridor}=config;
  const heightAt=(x:number,z:number)=>{
    const ridges=terrain.ridges.reduce((sum,ridge)=>{
      const distance=x-(ridge.centerX+z*ridge.zSlope);
      return sum+ridge.amplitude*Math.exp(-(distance*distance)/ridge.widthSquared);
    },0);
    const hills=terrain.hills.reduce((sum,feature)=>sum+feature.strength*gaussian(x,z,feature),0);
    const depressions=terrain.depressions.reduce((sum,feature)=>sum-feature.strength*gaussian(x,z,feature),0);
    const rolling=terrain.rollingWaves.reduce((sum,wave)=>sum+wave2D(wave,x,z),0);
    const detail=terrain.detailWaves.reduce((sum,wave)=>sum+wave2D(wave,x,z),0);
    return ridges+hills+depressions+rolling+detail;
  };
  const corridorCenterAt=(z:number)=>corridor.centerOffset+corridor.centerWaves.reduce(
    (sum,wave)=>sum+wave.amplitude*Math.sin(z*wave.frequency+wave.phase),0
  );
  const corridorHalfWidthAt=(z:number)=>corridor.halfWidthBase+corridor.widthWaves.reduce(
    (sum,wave)=>sum+wave.amplitude*Math.sin(z*wave.frequency+wave.phase),0
  );
  const corridorEdgeOffsetAt=(z:number)=>corridor.edgeWaves.reduce((sum,wave)=>{
    const angle=z*wave.frequency+wave.phase;
    return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
  },0);
  const densityAt=(x:number,z:number)=>{
    const base=density.base+density.waves.reduce((sum,wave)=>sum+wave2D(wave,x,z),0);
    const clusters=density.clusters.reduce((sum,feature)=>sum+feature.strength*gaussian(x,z,feature),0);
    const clearings=density.clearings.reduce((sum,feature)=>sum+feature.strength*gaussian(x,z,feature),0);
    return clamp(base+clusters-clearings,density.min,density.max);
  };
  const isInsideCorridor=(x:number,z:number,clearance=0)=>
    Math.abs(x-(corridorCenterAt(z)+corridorEdgeOffsetAt(z)))<
      corridorHalfWidthAt(z)+clearance;
  return {bounds:config.bounds,heightAt,densityAt,corridorCenterAt,corridorHalfWidthAt,corridorEdgeOffsetAt,isInsideCorridor};
};
