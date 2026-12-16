import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {createWaterWorldFields} from "../../shared/world/water-world.ts";
import {WaterSurface} from "../../shared/three/environment/WaterSurface.tsx";
import {LAKESIDE_WATER_CONFIG} from "./lakeside-water-system.ts";

const WORLD_CONFIG={
 bounds:{minX:-48,maxX:48,minZ:-42,maxZ:42},
 terrain:{
  ridges:[{amplitude:2.2,centerX:-30,zSlope:.04,widthSquared:100},{amplitude:2.7,centerX:31,zSlope:-.03,widthSquared:125}],
  hills:[{strength:3.2,centerX:-30,centerZ:-21,spreadX:17,spreadZ:15},{strength:3.8,centerX:32,centerZ:21,spreadX:18,spreadZ:16},{strength:2.4,centerX:-32,centerZ:25,spreadX:16,spreadZ:14}],
  depressions:[{strength:1.4,centerX:0,centerZ:0,spreadX:25,spreadZ:19}],
  rollingWaves:[{amplitude:.45,xFrequency:.04,zFrequency:.07,shape:"sin" as const},{amplitude:.32,xFrequency:-.06,zFrequency:.035,shape:"cos" as const}],
  detailWaves:[{amplitude:.08,xFrequency:.2,zFrequency:.17,shape:"sin" as const}],
 },
 density:{base:.5,waves:[],clusters:[],clearings:[],min:.1,max:.9},
 corridor:{startZ:-42,endZ:42,segments:80,centerOffset:0,centerWaves:[],halfWidthBase:1,widthWaves:[],edgeWaves:[],surfaceOffset:.05},
};
const fields=createEnvironmentWorldFields(WORLD_CONFIG);
const body=LAKESIDE_WATER_CONFIG.bodies[0]!;
const water=createWaterWorldFields(LAKESIDE_WATER_CONFIG);
const terrainHeight=(x:number,z:number)=>fields.heightAt(x,z);
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const shoreBand=LAKESIDE_WATER_CONFIG.shorelineBand??2.5;
const shoreFactor=(x:number,z:number)=>clamp(water.shorelineDistanceAt(x,z)/shoreBand,0,1);

const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(96,84,190,166);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const lowGrass=new THREE.Color("#455b43"),highGrass=new THREE.Color("#657653");
  const moss=new THREE.Color("#85866a"),soil=new THREE.Color("#62513f"),wet=new THREE.Color("#38483d");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
   const sh=shoreFactor(x,z),density=fields.densityAt(x,z);
   const variation=.5+.5*Math.sin(x*.17+Math.sin(z*.11)*2)*Math.cos(z*.14-x*.035);
   const c=lowGrass.clone().lerp(highGrass,THREE.MathUtils.smoothstep(density,.25,.8));
   c.lerp(moss,THREE.MathUtils.smoothstep(variation,.25,.92)*.26);
   c.lerp(soil,THREE.MathUtils.smoothstep(1-sh,.58,.98)*.38);
   c.lerp(wet,1-THREE.MathUtils.smoothstep(sh,.05,.9));
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const Shoreline:React.FC=()=>{
 const geometry=useMemo(()=>{
  const points=body.boundary.points;
  const vertices:number[]=[],indices:number[]=[];
  const outerOffset=1.65;
  const outer=points.map((point,index)=>{
   const prev=points[(index-1+points.length)%points.length]!;
   const next=points[(index+1)%points.length]!;
   const dx=next.x-prev.x,dz=next.z-prev.z,length=Math.hypot(dx,dz)||1;
   const nx=dz/length,nz=-dx/length;
   return{x:point.x+nx*outerOffset,z:point.z+nz*outerOffset};
  });
  const put=(x:number,z:number,y:number)=>vertices.push(x,y,z);
  for(let i=0;i<points.length;i++){
   const next=(i+1)%points.length,a=points[i]!,b=points[next]!,oa=outer[i]!,ob=outer[next]!;
   const innerY=body.surfaceElevation-.055,outerY=terrainHeight(oa.x,oa.z)+.025;
   const base=vertices.length/3;
   put(a.x,a.z,innerY);put(b.x,b.z,innerY);put(ob.x,ob.z,outerY);put(oa.x,oa.z,outerY);
   indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry}><meshStandardMaterial color="#76654a" roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const Camera:React.FC=()=>{
 const {camera}=useThree();camera.position.set(44,37,48);camera.lookAt(0,0,0);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=38;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>(
 <>
  <color attach="background" args={["#a7b9b1"]}/>
  <fog attach="fog" args={["#a7b9b1",75,155]}/>
  <hemisphereLight args={["#dce8df","#344536",1.25]}/>
  <ambientLight intensity={.32}/>
  <directionalLight position={[-30,45,20]} intensity={2.2} color="#ffe6c4" castShadow/>
  <directionalLight position={[28,22,-32]} intensity={.55} color="#b4d2d7"/>
  <Ground/><Shoreline/>
  <WaterSurface body={body} color="#397f88" roughness={.3} metalness={.08} opacity={1} shorelineSegments={8}/>
  <Camera/>
 </>
);
export const LakesideWaterV1:React.FC=()=>{
 const sample=water.sampleAt(0,0,terrainHeight);
 return <AbsoluteFill style={{background:"#a7b9b1"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:[44,37,48],fov:38,near:.1,far:240}}><Scene/></ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f0e5",font:"700 23px Arial",letterSpacing:2,textShadow:"0 2px 8px #25342d"}}>WATER SYSTEM · STILL LAKE</div>
  <div style={{position:"absolute",bottom:24,left:30,color:"#f3f0e5",font:"600 14px Arial",letterSpacing:1,textShadow:"0 2px 8px #25342d"}}>
   {body.boundary.points.length} SHORELINE CONTROL POINTS · WATER LEVEL {body.surfaceElevation.toFixed(2)}M · DEPTH {sample?.depth.toFixed(1)}M
  </div>
 </AbsoluteFill>;
};
