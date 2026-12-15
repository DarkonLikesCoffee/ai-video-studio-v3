import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import {createSeededRandom} from "../../shared/three/core/seeded-random";

const DECIDUOUS_IDS=[
 "stylized-nature/common-tree-1","stylized-nature/common-tree-2","stylized-nature/common-tree-3",
 "stylized-nature/common-tree-4","stylized-nature/common-tree-5",
] as const;
const PINE_IDS=[
 "stylized-nature/pine-1","stylized-nature/pine-2","stylized-nature/pine-3",
 "stylized-nature/pine-4","stylized-nature/pine-5",
] as const;
type Tree={id:string;x:number;y:number;z:number;scale:number;rotation:number;spacing:number};
type GroundAsset={id:string;x:number;y:number;z:number;scale:number;rotation:number};

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const pathCenter=(z:number)=>Math.sin((z+12)*.065)*2.8+Math.sin(z*.17)*.65;
const pathHalfWidth=(z:number)=>2.4+.3*Math.sin(z*.13+.8);
const isPathClear=(x:number,z:number,margin=0)=>Math.abs(x-pathCenter(z))<pathHalfWidth(z)+margin;

const groundHeight=(x:number,z:number)=>{
 const broad=Math.sin(x*.075+z*.035)*.42+Math.sin(z*.09-x*.045)*.28;
 const mound=Math.exp(-((x-25)**2+(z+28)**2)/850)*1.3+Math.exp(-((x+30)**2+(z+18)**2)/950)*1.1;
 const smallVariation=Math.sin(x*.21-z*.13)*.11+Math.cos(z*.19+x*.12)*.08;
 return broad+mound+smallVariation;
};

/**
 * Deterministic variable-radius Poisson placement.
 * Low-frequency density fields create broad, irregular woodland groupings;
 * local spacing prevents both visible grids and accidental trunk collisions.
 */
const makeTrees=():Tree[]=>{
 const random=createSeededRandom(45130);
 const cellSize=2.4;
 const cells=new Map<string,Tree[]>();
 const result:Tree[]=[];
 const targetCount=425;
 for(let attempt=0;attempt<32000&&result.length<targetCount;attempt++){
  const x=-53+random()*106;
  const z=-55+random()*110;
  if(isPathClear(x,z,1.55))continue;
  const density=clamp(
   .62+.19*Math.sin(x*.105+z*.073)+.16*Math.cos(z*.137-x*.091)+.11*Math.sin((x+z)*.205),
   .2,1
  );
  const spacing=3.2+(1-density)*.9;
  const gx=Math.floor(x/cellSize),gz=Math.floor(z/cellSize);
  let available=true;
  for(let dx=-2;dx<=2&&available;dx++){
   for(let dz=-2;dz<=2&&available;dz++){
    const nearby=cells.get((gx+dx)+":"+(gz+dz));
    if(!nearby)continue;
    for(const other of nearby){
     const required=(spacing+other.spacing)*.5;
     const ox=x-other.x,oz=z-other.z;
     if(ox*ox+oz*oz<required*required){available=false;break;}
    }
   }
  }
  if(!available)continue;
  const usePine=random()<.34;
  const species=usePine?PINE_IDS:DECIDUOUS_IDS;
  const id=species[Math.floor(random()*species.length)]!;
  const tree:Tree={
   id,x,y:groundHeight(x,z)-.06,z,
   scale:random()<.12?.54+random()*.2:.86+random()*.46,
   rotation:random()*Math.PI*2,
   spacing
  };
  result.push(tree);
  const key=gx+":"+gz;
  const bucket=cells.get(key)??[];
  bucket.push(tree);
  cells.set(key,bucket);
 }
 return result;
};

const chooseGroundAsset=(random:()=>number):{id:string;scale:number}=>{
 const value=random();
 if(value<.2)return {id:"stylized-nature/fern-1",scale:.27+random()*.1};
 if(value<.52)return {id:"stylized-nature/grass-common-short",scale:.58+random()*.3};
 if(value<.72)return {id:"stylized-nature/grass-common-tall",scale:.42+random()*.23};
 if(value<.84)return {id:"stylized-nature/plant-1",scale:.52+random()*.24};
 if(value<.92)return {id:"stylized-nature/mushroom-common",scale:.65+random()*.3};
 if(value<.98)return {id:"stylized-nature/rock-medium-1",scale:.28+random()*.2};
 return {id:"stylized-nature/pebble-round-1",scale:.75+random()*.45};
};

/** Ground cover is placed around tree groups, with extra scattered patches in open areas. */
const makeUnderstory=(trees:Tree[]):GroundAsset[]=>{
 const random=createSeededRandom(81723);
 const result:GroundAsset[]=[];
 const occupied=new Map<string,GroundAsset[]>();
 const cellSize=1.8;
 const add=(x:number,z:number)=>{
  if(Math.abs(x)>54||Math.abs(z)>55||isPathClear(x,z,1.35))return;
  const gx=Math.floor(x/cellSize),gz=Math.floor(z/cellSize);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   for(const other of occupied.get((gx+dx)+":"+(gz+dz))??[]){
    if((x-other.x)**2+(z-other.z)**2<1.45**2)return;
   }
  }
  const picked=chooseGroundAsset(random);
  const item:GroundAsset={id:picked.id,x,y:groundHeight(x,z)+.015,z,scale:picked.scale,rotation:random()*Math.PI*2};
  result.push(item);
  const key=gx+":"+gz,bucket=occupied.get(key)??[];
  bucket.push(item);occupied.set(key,bucket);
 };
 for(const tree of trees){
  const roll=random();
  const count=roll<.5?1:roll<.56?2:0;
  for(let i=0;i<count;i++){
   const angle=random()*Math.PI*2;
   const distance=2.1+random()*2.9;
   add(tree.x+Math.cos(angle)*distance,tree.z+Math.sin(angle)*distance);
  }
  if(result.length>=220)break;
 }
 // A few low ground-cover patches keep openings from reading as bare green terrain.
 for(let attempt=0;attempt<1100&&result.length<245;attempt++){
  if(random()>.24)continue;
  add(-52+random()*104,-53+random()*106);
 }
 return result;
};

const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(112,112,150,150);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color("#304333"),high=new THREE.Color("#66764e");
  const earth=new THREE.Color("#4c4a36");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=groundHeight(x,z);p.setY(i,y);
   const patch=(Math.sin(x*.31+z*.22)+Math.sin(z*.17-x*.27)+Math.sin(x*.73-z*.45)*.28)*.5;
   const moss=clamp(.36+patch*.19+y*.035,0,1);
   const soil=clamp((Math.sin(x*.14-z*.19)+Math.cos(z*.11+x*.16))*.08+.08,0,.2);
   const c=low.clone().lerp(high,moss).lerp(earth,soil);
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const ForestPath:React.FC=()=>{
 const geometry=useMemo(()=>{
  const segments=150,vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=segments;i++){
   const z=-55+i*(110/segments),center=pathCenter(z);
   const wobble=Math.sin(z*.31)*.22+Math.cos(z*.17)*.14;
   const half=pathHalfWidth(z);
   const left=center-half+wobble,right=center+half+wobble;
   vertices.push(left,groundHeight(left,z)+.055,z,right,groundHeight(right,z)+.055,z);
   if(i<segments){
    const a=i*2,b=a+1,c=a+2,d=a+3;
    indices.push(a,c,b,b,c,d);
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color="#66513d" roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const Forest:React.FC=()=>{
 const trees=useMemo(makeTrees,[]);
 const understory=useMemo(()=>makeUnderstory(trees),[trees]);
 return <>
  {understory.map((item,i)=><AssetModel key={"understory-"+i} id={item.id} position={[item.x,item.y,item.z]} rotation={[0,item.rotation,0]} scale={item.scale}/>)}
  {trees.map((tree,i)=><AssetModel key={"tree-"+i} id={tree.id} position={[tree.x,tree.y,tree.z]} rotation={[0,tree.rotation,0]} scale={tree.scale}/>)}
 </>;
};

const CAMERA_VIEWS=[
 {name:"Original eye-level view",position:[0,4.1,13] as [number,number,number],target:[0,3.1,-22] as [number,number,number],fov:36},
 {name:"Wide view from a distance",position:[0,19,48] as [number,number,number],target:[0,5,-18] as [number,number,number],fov:58},
 {name:"Aerial view from above",position:[0,72,5] as [number,number,number],target:[0,0,-12] as [number,number,number],fov:54,topDown:true},
 {name:"Elevated diagonal view",position:[39,34,37] as [number,number,number],target:[0,2,-18] as [number,number,number],fov:52},
] as const;
const Camera:React.FC=()=>{
 const {camera}=useThree();
 const frame=useCurrentFrame();
 const view=CAMERA_VIEWS[Math.min(frame,CAMERA_VIEWS.length-1)]!;
 camera.position.set(...view.position);camera.up.set(0,1,0);
 if("topDown" in view&&view.topDown)camera.up.set(0,0,-1);
 camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const HEMISPHERE_LIGHT_ARGS:[string,string,number]=["#dce9e4","#263a2c",1.25];
const Scene:React.FC=()=> <ThreeCanvas width={1920} height={1080} camera={{position:[0,4.1,13],fov:36,near:.1,far:150}}>
 <color attach="background" args={["#9db8b4"]}/><fog attach="fog" args={["#9db8b4",48,112]}/>
 <hemisphereLight args={HEMISPHERE_LIGHT_ARGS} />
 <ambientLight intensity={.32}/>
 <directionalLight position={[-28,42,18]} intensity={2.15} color="#ffe4bd" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/>
 <directionalLight position={[24,18,-34]} intensity={.55} color="#b9d1db"/>
 <Ground/><ForestPath/><Forest/><Camera/>
</ThreeCanvas>;
export const ForestEnvironmentV1:React.FC=()=> {
 const frame=useCurrentFrame();
 const labels=["ORIGINAL EYE-LEVEL VIEW","WIDE DISTANT VIEW","AERIAL TOP-DOWN VIEW","ELEVATED DIAGONAL VIEW"];
 return <AbsoluteFill style={{background:"#9db8b4"}}>
  <Scene/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>FOREST ENVIRONMENT · {labels[Math.min(frame,3)]}</div>
 </AbsoluteFill>;
};
