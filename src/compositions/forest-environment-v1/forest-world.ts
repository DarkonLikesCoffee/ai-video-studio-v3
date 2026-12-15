import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {DEFAULT_FOREST_CONFIG,type ForestConfig, type ForestWave} from "./forest-config.ts";

export type WorldPlacement={x:number;y:number;z:number;radius:number;layer:"canopy"|"understory"};
export type ForestWorld={
  heightAt:(x:number,z:number)=>number;
  pathCenterAt:(z:number)=>number;
  pathHalfWidthAt:(z:number)=>number;
  pathEdgeOffsetAt:(z:number)=>number;
  densityAt:(x:number,z:number)=>number;
  placements:WorldPlacement[];
};

const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const gaussian=(x:number,z:number,feature:{centerX:number;centerZ:number;spreadX:number;spreadZ:number})=>
  Math.exp(-(((x-feature.centerX)/feature.spreadX)**2+((z-feature.centerZ)/feature.spreadZ)**2)*.5);
const wave2D=(wave:ForestWave,x:number,z:number)=>{
  const angle=x*(wave.xFrequency??0)+z*wave.zFrequency+(wave.phase??0);
  return wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
};

/** Builds model-independent world data. All tunable generation values come from ForestConfig. */
export const generateForestWorld=(config:ForestConfig=DEFAULT_FOREST_CONFIG):ForestWorld=>{
  const {bounds,terrain,density,path}=config.world;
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
  const pathCenterAt=(z:number)=>path.centerOffset+path.centerWaves.reduce(
    (sum,wave)=>sum+wave.amplitude*Math.sin(z*wave.frequency+wave.phase),0
  );
  const pathHalfWidthAt=(z:number)=>path.halfWidthBase+path.widthWaves.reduce(
    (sum,wave)=>sum+wave.amplitude*Math.sin(z*wave.frequency+wave.phase),0
  );
  const pathEdgeOffsetAt=(z:number)=>path.edgeWaves.reduce((sum,wave)=>{
    const angle=z*wave.frequency+wave.phase;
    return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
  },0);
  const densityAt=(x:number,z:number)=>{
    const woodland=density.base+density.waves.reduce((sum,wave)=>sum+wave2D(wave,x,z),0);
    const clusters=density.clusters.reduce((sum,feature)=>sum+feature.strength*gaussian(x,z,feature),0);
    const clearings=density.clearings.reduce((sum,feature)=>sum+feature.strength*gaussian(x,z,feature),0);
    return clamp(woodland+clusters-clearings,density.min,density.max);
  };
  // Match the exact lateral offset used by the rendered path so clearance applies to its visible surface.
  const pathClear=(x:number,z:number,margin:number)=>
    Math.abs(x-(pathCenterAt(z)+pathEdgeOffsetAt(z)))<pathHalfWidthAt(z)+margin;
  const random=createSeededRandom(config.placement.trees.seed);
  const placements:WorldPlacement[]=[];
  const canopy:WorldPlacement[]=[];
  const treeSettings=config.placement.trees;
  const cells=new Map<string,WorldPlacement[]>();
  for(let attempt=0;attempt<treeSettings.attempts&&canopy.length<treeSettings.count;attempt++){
    const x=bounds.minX+random()*(bounds.maxX-bounds.minX);
    const z=bounds.minZ+random()*(bounds.maxZ-bounds.minZ);
    if(pathClear(x,z,path.treeClearance))continue;
    const localDensity=densityAt(x,z);
    if(random()>localDensity*treeSettings.densityAcceptance)continue;
    const radius=treeSettings.spacingRadiusBase+(1-localDensity)*treeSettings.spacingDensityFactor;
    const gx=Math.floor(x/treeSettings.cellSize),gz=Math.floor(z/treeSettings.cellSize);
    let valid=true;
    for(let dx=-treeSettings.neighbourCells;dx<=treeSettings.neighbourCells&&valid;dx++)
      for(let dz=-treeSettings.neighbourCells;dz<=treeSettings.neighbourCells&&valid;dz++)
        for(const other of cells.get((gx+dx)+":"+ (gz+dz))??[]){
          const required=(radius+other.radius)*.5;
          if((x-other.x)**2+(z-other.z)**2<required*required){valid=false;break;}
        }
    if(!valid)continue;
    const point:WorldPlacement={x,y:heightAt(x,z),z,radius,layer:"canopy"};
    canopy.push(point);placements.push(point);
    const key=gx+":"+gz,bucket=cells.get(key)??[];
    bucket.push(point);cells.set(key,bucket);
  }

  const underSettings=config.placement.understory;
  const underRandom=createSeededRandom(underSettings.seed);
  const underCells=new Map<string,WorldPlacement[]>();
  let understoryCount=0;
  for(let attempt=0;attempt<underSettings.attempts&&understoryCount<underSettings.count;attempt++){
    const clustered=underRandom()<underSettings.clusteredProbability;
    let x:number,z:number;
    if(clustered){
      const host=canopy[Math.floor(underRandom()*canopy.length)];
      if(!host)break;
      const angle=underRandom()*Math.PI*2;
      const distance=host.radius*underSettings.adjacentDistanceRadiusFactor+underRandom()*underSettings.adjacentDistanceJitter;
      x=host.x+Math.cos(angle)*distance;
      z=host.z+Math.sin(angle)*distance;
    }else{
      x=bounds.minX+underRandom()*(bounds.maxX-bounds.minX);
      z=bounds.minZ+underRandom()*(bounds.maxZ-bounds.minZ);
      if(densityAt(x,z)>underSettings.openMaxDensity||underRandom()>underSettings.openAcceptance)continue;
    }
    if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||pathClear(x,z,path.understoryClearance))continue;
    if(densityAt(x,z)<underSettings.minimumDensity||(clustered&&underRandom()>underSettings.clusteredRejectionProbability))continue;
    const gx=Math.floor(x/underSettings.cellSize),gz=Math.floor(z/underSettings.cellSize);
    let valid=true;
    for(let dx=-underSettings.neighbourCells;dx<=underSettings.neighbourCells&&valid;dx++)
      for(let dz=-underSettings.neighbourCells;dz<=underSettings.neighbourCells&&valid;dz++)
        for(const other of underCells.get((gx+dx)+":"+ (gz+dz))??[]){
          if((x-other.x)**2+(z-other.z)**2<underSettings.minimumSpacing**2){valid=false;break;}
        }
    if(!valid)continue;
    const point:WorldPlacement={x,y:heightAt(x,z)+underSettings.heightOffset,z,radius:underSettings.placementRadius,layer:"understory"};
    placements.push(point);understoryCount++;
    const key=gx+":"+gz,bucket=underCells.get(key)??[];
    bucket.push(point);underCells.set(key,bucket);
  }
  return {heightAt,pathCenterAt,pathHalfWidthAt,pathEdgeOffsetAt,densityAt,placements};
};
