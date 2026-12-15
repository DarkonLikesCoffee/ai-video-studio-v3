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
const gaussian=(x:number,z:number,cx:number,cz:number,sx:number,sz:number)=>
  Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2)*.5);

const pathCenterAt=(z:number)=>Math.sin((z+12)*.065)*2.8+Math.sin(z*.17)*.65;
const pathHalfWidthAt=(z:number)=>2.35+.38*Math.sin(z*.13+.8)+.16*Math.sin(z*.37);

// Broad ridges and bowls establish readable elevation; finer noise only breaks up their contours.
const heightAt=(x:number,z:number)=>{
  const ridgeA=2.7*Math.exp(-((x-30+z*.16)**2)/210);
  const ridgeB=2.1*Math.exp(-((x+34-z*.12)**2)/270);
  const hillA=3.4*gaussian(x,z,-27,-30,17,21);
  const hillB=2.6*gaussian(x,z,24,-3,20,16);
  const bowlA=-1.9*gaussian(x,z,3,-38,15,12);
  const bowlB=-1.25*gaussian(x,z,-25,27,19,15);
  const rolling=1.05*Math.sin(x*.052+z*.031)+.75*Math.cos(z*.067-x*.041);
  const detail=.22*Math.sin(x*.19+z*.13)+.14*Math.cos(z*.23-x*.17);
  return ridgeA+ridgeB+hillA+hillB+bowlA+bowlB+rolling+detail;
};

// Distinct low-density clearings surrounded by broad, overlapping woodland patches.
const densityAt=(x:number,z:number)=>{
  const woodland=.58+.16*Math.sin(x*.075+z*.052)+.13*Math.cos(z*.083-x*.061);
  const clusters=.17*gaussian(x,z,-31,-8,17,20)+.2*gaussian(x,z,29,-34,19,17)+.16*gaussian(x,z,16,29,18,16);
  const clearings=.72*gaussian(x,z,-5,-16,11,9)+.68*gaussian(x,z,35,12,10,12)+.62*gaussian(x,z,-36,37,12,10);
  return clamp(woodland+clusters-clearings,.06,.98);
};
const pathClear=(x:number,z:number,margin:number)=>Math.abs(x-pathCenterAt(z))<pathHalfWidthAt(z)+margin;

/** Builds model-independent world data. Asset identity and rendering stay in the placement layer. */
export const generateForestWorld=():ForestWorld=>{
  const random=createSeededRandom(45130);
  const placements:WorldPlacement[]=[];
  const canopy:WorldPlacement[]=[];
  const cells=new Map<string,WorldPlacement[]>();
  const cellSize=2.5;
  for(let attempt=0;attempt<82000&&canopy.length<700;attempt++){
    const x=-75+random()*150,z=-75+random()*150;
    if(pathClear(x,z,1.8))continue;
    const density=densityAt(x,z);
    // Rejection sampling makes the point cloud follow the same visible density field as the ground.
    if(random()>density*.98)continue;
    const radius=3.15+(1-density)*1.15;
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
    canopy.push(point);placements.push(point);
    const key=gx+":"+gz,bucket=cells.get(key)??[];
    bucket.push(point);cells.set(key,bucket);
  }

  // Understory candidates form small groups near canopy edges, not an unrelated uniform scatter.
  const underRandom=createSeededRandom(81723);
  const underCells=new Map<string,WorldPlacement[]>();
  let understoryCount=0;
  for(let attempt=0;attempt<180000&&understoryCount<6000;attempt++){
    const clustered=underRandom()<.72;
    let x:number,z:number;
    if(clustered){
      const host=canopy[Math.floor(underRandom()*canopy.length)];
      if(!host)break;
      const angle=underRandom()*Math.PI*2;
      const distance=host.radius*.45+underRandom()*3.3;
      x=host.x+Math.cos(angle)*distance;
      z=host.z+Math.sin(angle)*distance;
    }else{
      // Open-ground patches add grasses and stones to clearings instead of only tree edges.
      x=-75+underRandom()*150;
      z=-75+underRandom()*150;
      if(densityAt(x,z)>.6||underRandom()>.78)continue;
    }
    if(x< -75||x>75||z< -75||z>75||pathClear(x,z,1.25))continue;
    if(densityAt(x,z)<.18||(clustered&&underRandom()>.92))continue;
    const gx=Math.floor(x/1.8),gz=Math.floor(z/1.8);
    let valid=true;
    for(let dx=-1;dx<=1&&valid;dx++)for(let dz=-1;dz<=1&&valid;dz++){
      for(const other of underCells.get((gx+dx)+":"+ (gz+dz))??[]){
        if((x-other.x)**2+(z-other.z)**2<.88**2){valid=false;break;}
      }
    }
    if(!valid)continue;
    const point:WorldPlacement={x,y:heightAt(x,z)+.025,z,radius:.35,layer:"understory"};
    placements.push(point);understoryCount++;
    const key=gx+":"+gz,bucket=underCells.get(key)??[];
    bucket.push(point);underCells.set(key,bucket);
  }
  return {heightAt,pathCenterAt,pathHalfWidthAt,densityAt,placements};
};
