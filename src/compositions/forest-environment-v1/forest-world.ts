import {createSeededRandom} from "../../shared/three/core/seeded-random";

export type WorldPlacement={x:number;y:number;z:number;radius:number;layer:"canopy"|"understory"};
export type ForestWorld={
  heightAt:(x:number,z:number)=>number;
  pathCenterAt:(z:number)=>number;
  pathHalfWidthAt:(z:number)=>number;
  densityAt:(x:number,z:number)=>number;
  placements:WorldPlacement[];
};

const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const pathCenterAt=(z:number)=>Math.sin((z+12)*.065)*2.8+Math.sin(z*.17)*.65;
const pathHalfWidthAt=(z:number)=>2.4+.3*Math.sin(z*.13+.8);
const heightAt=(x:number,z:number)=>{
  const broad=Math.sin(x*.075+z*.035)*.42+Math.sin(z*.09-x*.045)*.28;
  const mounds=Math.exp(-((x-25)**2+(z+28)**2)/850)*1.3+Math.exp(-((x+30)**2+(z+18)**2)/950)*1.1;
  return broad+mounds+Math.sin(x*.21-z*.13)*.11+Math.cos(z*.19+x*.12)*.08;
};
const densityAt=(x:number,z:number)=>clamp(.62+.19*Math.sin(x*.105+z*.073)+.16*Math.cos(z*.137-x*.091)+.11*Math.sin((x+z)*.205),.2,1);
const pathClear=(x:number,z:number,margin:number)=>Math.abs(x-pathCenterAt(z))<pathHalfWidthAt(z)+margin;

/** Builds model-independent world data. No asset catalogue IDs or Three.js objects belong here. */
export const generateForestWorld=():ForestWorld=>{
  const random=createSeededRandom(45130);
  const placements:WorldPlacement[]=[];
  const cells=new Map<string,WorldPlacement[]>();
  const cellSize=2.4;
  for(let attempt=0;attempt<36000&&placements.filter(p=>p.layer==="canopy").length<425;attempt++){
    const x=-53+random()*106,z=-55+random()*110;
    if(pathClear(x,z,1.55))continue;
    const density=densityAt(x,z);
    const radius=3.2+(1-density)*.9;
    const gx=Math.floor(x/cellSize),gz=Math.floor(z/cellSize);
    let valid=true;
    for(let dx=-2;dx<=2&&valid;dx++)for(let dz=-2;dz<=2&&valid;dz++){
      for(const other of cells.get((gx+dx)+":"+ (gz+dz))??[]){
        const required=(radius+other.radius)*.5;
        if((x-other.x)**2+(z-other.z)**2<required*required){valid=false;break;}
      }
    }
    if(!valid)continue;
    const point:WorldPlacement={x,y:heightAt(x,z),z,radius,layer:"canopy"};
    placements.push(point);
    const key=gx+":"+gz,bucket=cells.get(key)??[];
    bucket.push(point);cells.set(key,bucket);
  }

  // Generic understory candidate positions, deliberately without species/model selection.
  const underRandom=createSeededRandom(81723);
  const underCells=new Map<string,WorldPlacement[]>();
  for(let attempt=0;attempt<1800&&placements.filter(p=>p.layer==="understory").length<220;attempt++){
    if(underRandom()>.28)continue;
    const x=-53+underRandom()*106,z=-54+underRandom()*108;
    if(pathClear(x,z,1.35))continue;
    const gx=Math.floor(x/1.8),gz=Math.floor(z/1.8);
    let valid=true;
    for(let dx=-1;dx<=1&&valid;dx++)for(let dz=-1;dz<=1&&valid;dz++){
      for(const other of underCells.get((gx+dx)+":"+ (gz+dz))??[]){
        if((x-other.x)**2+(z-other.z)**2<1.45**2){valid=false;break;}
      }
    }
    if(!valid)continue;
    const point:WorldPlacement={x,y:heightAt(x,z)+.02,z,radius:.35,layer:"understory"};
    placements.push(point);
    const key=gx+":"+gz,bucket=underCells.get(key)??[];
    bucket.push(point);underCells.set(key,bucket);
  }
  return {heightAt,pathCenterAt,pathHalfWidthAt,densityAt,placements};
};
