import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createRiverTerrainAdapter} from "../../shared/world/water-river-terrain.ts";
import type {RiverDefinition} from "../../shared/world/water-world.ts";
import {RiverWaterSurface} from "../../shared/three/environment/RiverWaterSurface.tsx";
import {RiverTerrainMesh} from "../../shared/three/environment/RiverTerrainMesh.tsx";

const straightRiver:RiverDefinition={
 id:"phase-3-straight-sloped-review",kind:"river",
 centerline:[
  {x:-42,z:0,waterSurfaceElevation:8.6,width:5,bedDepth:2.4},
  {x:-30,z:0,waterSurfaceElevation:7.6,width:6,bedDepth:2.5},
  {x:-18,z:0,waterSurfaceElevation:6.4,width:7,bedDepth:2.7},
  {x:-6,z:0,waterSurfaceElevation:5.2,width:6,bedDepth:2.5},
 ],
 bankWidth:6,bankTransitionWidth:18,maxBankSlope:100,
};
const curvedRiver:RiverDefinition={
 id:"phase-3-curved-sloped-review",kind:"river",
 centerline:[
  {x:8,z:-32,waterSurfaceElevation:8.4,width:4.8,bedDepth:2.4},
  {x:17,z:-25,waterSurfaceElevation:7.3,width:5.5,bedDepth:2.5},
  {x:27,z:-24,waterSurfaceElevation:6.1,width:7.2,bedDepth:2.8},
  {x:36,z:-14,waterSurfaceElevation:4.9,width:5.2,bedDepth:2.4},
 ],
 bankWidth:6,bankTransitionWidth:18,maxBankSlope:100,
};
const terrainHeightAt=()=>11.5;
const adapterOptions={terrainGradientBound:0,validationGridSpacing:.25,maxValidationSamples:250000,geometry:{maxSampleSpacing:2,maxMiterRatio:2.5}};
const straightAdapter=createRiverTerrainAdapter(straightRiver,terrainHeightAt,adapterOptions);
const curvedAdapter=createRiverTerrainAdapter(curvedRiver,terrainHeightAt,adapterOptions);
const meshConfig=(adapter:typeof straightAdapter)=>{
 const bounds=adapter.meshRequirements.requiredBounds;
 const spacing=adapter.meshRequirements.maximumGridSpacing*.45;
 return{bounds,segmentsX:Math.ceil((bounds.maxX-bounds.minX)/spacing),segmentsZ:Math.ceil((bounds.maxZ-bounds.minZ)/spacing)};
};
const straightMesh=meshConfig(straightAdapter),curvedMesh=meshConfig(curvedAdapter);
const views=[
 {name:"STRAIGHT RIVER · ELEVATED OVERVIEW",subtitle:"A clear longitudinal fall from source to outlet; variable channel width",from:[-10,42,42] as [number,number,number],target:[-24,6,0] as [number,number,number],fov:43},
 {name:"STRAIGHT RIVER · LOW DOWNSTREAM OBLIQUE",subtitle:"The water surface visibly falls from the upstream reach toward the outlet",from:[-50,14,8] as [number,number,number],target:[-8,6,0] as [number,number,number],fov:45},
 {name:"CURVED RIVER · ELEVATED BEND",subtitle:"Sloped water follows the validated S-shaped channel footprint",from:[56,40,22] as [number,number,number],target:[23,6,-23] as [number,number,number],fov:45},
 {name:"CHANNEL EDGE · CLOSE-UP",subtitle:"Water surface, wetted boundary, variable width and bed clearance",from:[27,16,-3] as [number,number,number],target:[25,6,-23] as [number,number,number],fov:48},
];
const Camera:React.FC=()=>{
 const frame=useCurrentFrame(),{camera}=useThree(),view=views[Math.min(3,frame)]!;
 camera.position.set(...view.from);camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.near=.1;camera.far=240;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>{
 const frame=useCurrentFrame(),curved=frame>=2,adapter=curved?curvedAdapter:straightAdapter,config=curved?curvedMesh:straightMesh;
 return <>
  <color attach="background" args={["#b9c9c4"]}/>
  <fog attach="fog" args={["#b9c9c4",95,190]}/>
  <hemisphereLight args={["#e4eee8","#4c5542",1.25]}/>
  <ambientLight intensity={.32}/>
  <directionalLight position={[-38,58,28]} intensity={2.25} color="#ffe7c4"/>
  <directionalLight position={[32,24,-34]} intensity={.62} color="#b9d8e6"/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.2,0]} receiveShadow>
   <planeGeometry args={[240,240]}/>
   <meshStandardMaterial color="#59634d" roughness={1}/>
  </mesh>
  <RiverTerrainMesh adapter={adapter} config={config} color="#788b60" roughness={.96}/>
  <RiverWaterSurface geometry={adapter.geometry} maxTriangleEdge={.75} color="#258ca9" roughness={.72} metalness={0} opacity={1}/>
  <Camera/>
 </>;
};
export const RiverPhase3Review:React.FC=()=>{
 const frame=useCurrentFrame(),view=views[Math.min(3,frame)]!;
 return <AbsoluteFill style={{background:"#b9c9c4"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:view.from,fov:view.fov,near:.1,far:240}}>
   <Scene/>
  </ThreeCanvas>
  <div style={{position:"absolute",top:28,left:34,color:"#f5f2e9",font:"700 24px Arial",letterSpacing:2,textShadow:"0 2px 8px #1c3028"}}>
   PHASE 3 · LONGITUDINALLY SLOPED RIVER SURFACE
  </div>
  <div style={{position:"absolute",top:68,left:36,color:"#f5f2e9",font:"600 16px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>
   {view.name} · {view.subtitle}
  </div>
  <div style={{position:"absolute",bottom:26,left:34,display:"flex",gap:22,color:"#f5f2e9",font:"600 15px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>
   <span>GREEN: PHASE 2 ADAPTED TERRAIN / RIVERBED</span>
   <span style={{color:"#8de2ee"}}>BLUE: PROFILE-DRIVEN WATER SURFACE</span>
   <span>1920 × 1080</span>
  </div>
 </AbsoluteFill>;
};
