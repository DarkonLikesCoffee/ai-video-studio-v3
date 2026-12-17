import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createRiverTerrainAdapter} from "../../shared/world/water-river-terrain.ts";
import type {RiverDefinition} from "../../shared/world/water-world.ts";
import {RiverTerrainMesh} from "../../shared/three/environment/RiverTerrainMesh.tsx";

const river:RiverDefinition={
 id:"phase-2-visual-review-river",kind:"river",
 centerline:[
  {x:-24,z:-36,waterSurfaceElevation:6.4,width:6.2,bedDepth:2.0},
  {x:-22,z:-20,waterSurfaceElevation:6.4,width:6.8,bedDepth:2.1},
  {x:-10,z:-8,waterSurfaceElevation:6.4,width:7.5,bedDepth:2.3},
  {x:12,z:-8,waterSurfaceElevation:6.4,width:8.0,bedDepth:2.5},
  {x:20,z:8,waterSurfaceElevation:6.4,width:7.2,bedDepth:2.6},
  {x:20,z:25,waterSurfaceElevation:6.4,width:6.4,bedDepth:2.8},
  {x:8,z:38,waterSurfaceElevation:6.4,width:5.8,bedDepth:2.7},
 ],
 bankWidth:7,bankTransitionWidth:18,maxBankSlope:14,
};
const terrainHeightAt=(x:number,z:number)=>
 10.8+1.7*Math.sin(.032*x+.018*z)+1.05*Math.cos(.021*x-.041*z)+.45*Math.sin(.07*z+.013*x);
const adapter=createRiverTerrainAdapter(river,terrainHeightAt,{
 terrainGradientBound:.15,validationGridSpacing:1,maxValidationSamples:250000,
 geometry:{maxSampleSpacing:2,maxMiterRatio:2.5},
});
const meshConfig={
 bounds:{minX:-58,maxX:50,minZ:-72,maxZ:62},
 segmentsX:110,segmentsZ:134,
};

const waterGeometry=()=>{
 const contour=adapter.geometry.footprint.map(p=>new THREE.Vector2(p.x,p.z));
 const triangles=THREE.ShapeUtils.triangulateShape(contour,[]);
 const positions=new Float32Array(contour.length*3);
 contour.forEach((p,i)=>{positions[i*3]=p.x;positions[i*3+1]=6.4;positions[i*3+2]=p.y;});
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 geometry.setIndex(triangles.flat());
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 return geometry;
};

const views=[
 {name:"ELEVATED OVERVIEW",subtitle:"Complete channel crossing the surrounding rolling terrain",from:[79,78,91] as [number,number,number],target:[-3,5,1] as [number,number,number],fov:43},
 {name:"GROUND LEVEL",subtitle:"Water reference surface and both banks in perspective",from:[-36,10,-27] as [number,number,number],target:[-15,5,-12] as [number,number,number],fov:58},
 {name:"BANK / BED CLOSE-UP",subtitle:"Transparent water reference reveals the carved bed and shoulder",from:[24,14,-1] as [number,number,number],target:[11,5,-8] as [number,number,number],fov:48},
 {name:"TIGHT BEND",subtitle:"Inner miter and outer bevel through the 90-degree turn",from:[36,21,22] as [number,number,number],target:[18,5,10] as [number,number,number],fov:49},
 {name:"RIVER TERMINAL",subtitle:"Closed channel cap and finite bank / terrain apron",from:[-25,14,-61] as [number,number,number],target:[-24,5,-36] as [number,number,number],fov:52},
];

const Camera:React.FC=()=>{
 const frame=useCurrentFrame();
 const {camera}=useThree();
 const view=views[Math.min(views.length-1,Math.max(0,frame))]!;
 camera.position.set(...view.from);
 camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.near=.1;camera.far=260;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();
 return null;
};

const RiverWaterReference:React.FC=()=>{
 const geometry=useMemo(waterGeometry,[]);
 return <mesh geometry={geometry} renderOrder={2}>
  <meshStandardMaterial color="#278caa" roughness={.24} metalness={.08} transparent opacity={.62} depthWrite={false} side={THREE.DoubleSide}/>
 </mesh>;
};

const Scene:React.FC=()=>{
 const view=views[Math.min(views.length-1,Math.max(0,useCurrentFrame()))]!;
 return <>
  <color attach="background" args={["#b9c9c4"]}/>
  <fog attach="fog" args={["#b9c9c4",95,190]}/>
  <hemisphereLight args={["#e4eee8","#4c5542",1.25]}/>
  <ambientLight intensity={.32}/>
  <directionalLight position={[-38,58,28]} intensity={2.25} color="#ffe7c4"/>
  <directionalLight position={[32,24,-34]} intensity={.62} color="#b9d8e6"/>
  <RiverTerrainMesh adapter={adapter} config={meshConfig} color="#71845b" roughness={.96}/>
  <RiverWaterReference/>
  <Camera/>
 </>;
};

export const RiverTerrainReview:React.FC=()=>{
 const view=views[Math.min(views.length-1,Math.max(0,useCurrentFrame()))]!;
 return <AbsoluteFill style={{background:"#b9c9c4"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:view.from,fov:view.fov,near:.1,far:260}}>
   <Scene/>
  </ThreeCanvas>
  <div style={{position:"absolute",top:28,left:34,color:"#f5f2e9",font:"700 24px Arial",letterSpacing:2,textShadow:"0 2px 8px #1c3028"}}>
   PHASE 2 · RIVER TERRAIN VISUAL REVIEW
  </div>
  <div style={{position:"absolute",top:68,left:36,color:"#f5f2e9",font:"600 16px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>
   {view.name} · {view.subtitle}
  </div>
  <div style={{position:"absolute",bottom:26,left:34,display:"flex",gap:22,color:"#f5f2e9",font:"600 15px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>
   <span>GREEN: ADAPTER-CARVED TERRAIN</span>
   <span style={{color:"#8de2ee"}}>BLUE: WATER-LEVEL REFERENCE · Y=6.40M</span>
   <span>1920 × 1080</span>
  </div>
 </AbsoluteFill>;
};
