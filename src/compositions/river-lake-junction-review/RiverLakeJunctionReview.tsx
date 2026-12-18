import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {generateRiverGeometry} from "../../shared/world/water-river-geometry.ts";
import type {RiverDefinition,WaterBodyDefinition,WaterPoint} from "../../shared/world/water-world.ts";
import {createRiverLakeJunctionDescriptors} from "../../shared/world/water-world.ts";
import {createRiverLakeJunctionGeometry} from "../../shared/world/water-river-lake-junction.ts";

const makeReviewCase=(curved:boolean)=>{
 const river:RiverDefinition={
  id:curved?"phase-4-2-curved-river":"phase-4-2-straight-river",kind:"river",
  centerline:curved?[
   {x:-34,z:-12,waterSurfaceElevation:3,width:4,bedDepth:2},
   {x:-23,z:-12,waterSurfaceElevation:3,width:4.5,bedDepth:2},
   {x:-12,z:-7,waterSurfaceElevation:3,width:5.5,bedDepth:2},
   {x:0,z:0,waterSurfaceElevation:3,width:6,bedDepth:2},
  ]:[
   {x:-34,z:0,waterSurfaceElevation:3,width:4,bedDepth:2},
   {x:-18,z:0,waterSurfaceElevation:3,width:5,bedDepth:2},
   {x:0,z:0,waterSurfaceElevation:3,width:6,bedDepth:2},
  ],
  bankWidth:2,bankTransitionWidth:4,maxBankSlope:1,
 };
 const geometry=generateRiverGeometry(river,{maxSampleSpacing:2});
 const endpoint=geometry.centerline.length-1,a=geometry.leftBoundary[endpoint]!,b=geometry.rightBoundary[endpoint]!;
 const tangent=geometry.centerline[endpoint]!.tangent,lakeDirection={x:tangent.x,z:tangent.z};
 const extend=42,body:WaterBodyDefinition={
  id:curved?"phase-4-2-curved-lake":"phase-4-2-straight-lake",kind:"lake",surfaceElevation:3,bedElevation:1,
  boundary:{kind:"polygon",points:[a,b,{x:b.x+lakeDirection.x*extend,z:b.z+lakeDirection.z*extend},{x:a.x+lakeDirection.x*extend,z:a.z+lakeDirection.z*extend}]},
  hydrology:{regime:"still",connections:[]},
 };
 const config={bodies:[body],rivers:[river],riverGeometry:{maxSampleSpacing:2},riverLakeConnections:[{
  id:curved?"phase-4-2-curved-connection":"phase-4-2-straight-connection",riverId:river.id,lakeBodyId:body.id,
  riverEndpoint:"end" as const,lakeBoundaryPoint:{x:geometry.centerline[endpoint]!.x,z:geometry.centerline[endpoint]!.z},positionTolerance:.01
 }]};
 const descriptor=createRiverLakeJunctionDescriptors(config)[0]!;
 const junction=createRiverLakeJunctionGeometry({descriptor,riverGeometry:geometry,lakeBody:body,maxSeamSegmentLength:.5});
 return{geometry,body,junction};
};
const straight=makeReviewCase(false),curved=makeReviewCase(true);
const makeSurface=(points:readonly WaterPoint[],elevation:number,color:string)=>{
 const shape=points.map(p=>new THREE.Vector2(p.x,p.z)),faces=THREE.ShapeUtils.triangulateShape(shape,[]);
 const positions:number[]=[],indices:number[]=[];
 for(const p of points)positions.push(p.x,elevation,p.z);
 for(const face of faces){
  let a=face[0]!,b=face[1]!,c=face[2]!;
  const orient=(points[b]!.x-points[a]!.x)*(points[c]!.z-points[a]!.z)-(points[b]!.z-points[a]!.z)*(points[c]!.x-points[a]!.x);
  if(orient>0)[b,c]=[c,b]; // upward-facing X/Z winding
  indices.push(a,b,c);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 return{geometry,color};
};
const views=[
 {name:"TOP-DOWN JUNCTION",subtitle:"One authoritative seam; river and lake terminate at identical ordered vertices",from:[0,48,0] as [number,number,number],target:[0,3,0] as [number,number,number],up:[0,0,-1] as [number,number,number],fov:48,curved:false},
 {name:"ELEVATED STRAIGHT INLET",subtitle:"River-owned channel ends exactly at the lake-owned shoreline",from:[-20,28,30] as [number,number,number],target:[0,3,8] as [number,number,number],up:[0,1,0] as [number,number,number],fov:42,curved:false},
 {name:"CURVED INLET",subtitle:"The same seam contract follows a curved approach and variable-width terminal",from:[24,30,30] as [number,number,number],target:[-2,3,-2] as [number,number,number],up:[0,1,0] as [number,number,number],fov:43,curved:true},
 {name:"SHARED SEAM · CLOSE-UP",subtitle:"Yellow markers show the deterministic shared subdivision; no junction faces are generated",from:[-5,10,9] as [number,number,number],target:[0,3,0] as [number,number,number],up:[0,1,0] as [number,number,number],fov:34,curved:false},
];
const Camera:React.FC<{view:typeof views[number]}>=({view})=>{
 const {camera}=useThree();camera.position.set(...view.from);camera.up.set(...view.up);camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.near=.1;camera.far=240;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC<{view:typeof views[number]}>=({view})=>{
 const item=view.curved?curved:straight,riverSurface=React.useMemo(()=>makeSurface(item.geometry.footprint,3.015,"#238bb2"),[item]);
 const lakeSurface=React.useMemo(()=>makeSurface(item.body.boundary.points,3.01,"#267c85"),[item]);
 const seamOverlay=React.useMemo(()=>{
  const group=new THREE.Group(),vertices=item.junction.sharedSeam.vertices,material=new THREE.MeshBasicMaterial({color:"#fff13b"});
  for(let i=1;i<vertices.length;i++){
   const a=vertices[i-1]!,b=vertices[i]!,start=new THREE.Vector3(a.x,3.09,a.z),end=new THREE.Vector3(b.x,3.09,b.z);
   const delta=end.clone().sub(start),length=delta.length();
   if(length<=0)continue;
   const segment=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,length,8),material);
   segment.position.copy(start.add(end).multiplyScalar(.5));
   segment.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
   group.add(segment);
  }
  return group;
 },[item]);
 return <>
  <color attach="background" args={["#aabbb5"]}/><fog attach="fog" args={["#aabbb5",85,150]}/>
  <hemisphereLight args={["#e4eee8","#485744",1.3]}/><ambientLight intensity={.35}/>
  <directionalLight position={[-25,45,20]} intensity={2.1} color="#ffe7c4"/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,0,0]}><planeGeometry args={[150,150]}/><meshStandardMaterial color="#59634d" roughness={1}/></mesh>
  <mesh geometry={riverSurface.geometry}><meshStandardMaterial color={riverSurface.color} roughness={.7} side={THREE.DoubleSide}/></mesh>
  <mesh geometry={lakeSurface.geometry}><meshStandardMaterial color={lakeSurface.color} roughness={.55} side={THREE.DoubleSide}/></mesh>
  <primitive object={seamOverlay}/>
  {item.junction.sharedSeam.vertices.map((p,i)=><mesh key={i} position={[p.x,3.12,p.z]}><sphereGeometry args={[.075,12,8]}/><meshBasicMaterial color="#fff13b"/></mesh>)}
  <Camera view={view}/>
 </>;
};
export const RiverLakeJunctionReview:React.FC=()=>{
 const frame=useCurrentFrame(),view=views[Math.min(3,frame)]!;
 return <AbsoluteFill style={{background:"#aabbb5"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:view.from,fov:view.fov,near:.1,far:240}}><Scene view={view}/></ThreeCanvas>
  <div style={{position:"absolute",top:28,left:34,color:"#f5f2e9",font:"700 24px Arial",letterSpacing:2,textShadow:"0 2px 8px #1c3028"}}>PHASE 4.2 · SHARED RIVER–LAKE JUNCTION GEOMETRY</div>
  <div style={{position:"absolute",top:68,left:36,color:"#f5f2e9",font:"600 16px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>{view.name} · {view.subtitle}</div>
  <div style={{position:"absolute",bottom:26,left:34,display:"flex",gap:22,color:"#f5f2e9",font:"600 15px Arial",letterSpacing:1,textShadow:"0 2px 7px #1c3028"}}>
   <span style={{color:"#69c9f0"}}>BLUE: RIVER-OWNED</span><span style={{color:"#64c7b9"}}>TEAL: LAKE-OWNED</span><span style={{color:"#fff13b"}}>YELLOW: EXACT SHARED SEAM</span><span>1920 × 1080</span>
  </div>
 </AbsoluteFill>;
};
