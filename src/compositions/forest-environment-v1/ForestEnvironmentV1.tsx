import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {generateForestWorld} from "./forest-world";
import {buildForestAssetPlacements} from "./forest-asset-placement";
import {ForestAssetBatch} from "./ForestAssetBatch";

const world=generateForestWorld();
const assetBatches=buildForestAssetPlacements(world);
const canopyPoints=world.placements.filter(point=>point.layer==="canopy");
const groundPoints=world.placements.filter(point=>point.layer==="understory");
const groundInspectionScore=(candidate:{x:number;z:number})=>{
  let nearbyGround=0,nearestTree=Infinity;
  for(const point of groundPoints){const dx=point.x-candidate.x,dz=point.z-candidate.z;if(dx*dx+dz*dz<25)nearbyGround++;}
  for(const tree of canopyPoints){const dx=tree.x-candidate.x,dz=tree.z-candidate.z;nearestTree=Math.min(nearestTree,Math.hypot(dx,dz));}
  return nearbyGround+Math.min(nearestTree,6)*1.15;
};
const groundFocusPoint=groundPoints.reduce((best,point)=>groundInspectionScore(point)>groundInspectionScore(best)?point:best);
const groundFocus:[number,number,number]=[groundFocusPoint.x,world.heightAt(groundFocusPoint.x,groundFocusPoint.z)+.04,groundFocusPoint.z];
const counts={
  trees:world.placements.filter(point=>point.layer==="canopy").length,
  understory:world.placements.filter(point=>point.layer==="understory").length,
  grass:assetBatches.filter(batch=>batch.id.includes("grass-")).reduce((sum,batch)=>sum+batch.instances.length,0),
  rocks:assetBatches.filter(batch=>batch.id.includes("rock-")||batch.id.includes("pebble-")).reduce((sum,batch)=>sum+batch.instances.length,0),
};

const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(160,160,220,220);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const clearing=new THREE.Color("#71806a"),woodland=new THREE.Color("#3b5940"),deep=new THREE.Color("#2e4935"),soil=new THREE.Color("#62513b");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=world.heightAt(x,z);p.setY(i,y);
   const density=world.densityAt(x,z);
   const c=clearing.clone().lerp(woodland,THREE.MathUtils.smoothstep(density,.08,.82));
   c.lerp(deep,THREE.MathUtils.smoothstep(density,.78,.99)*.28);
   const soilAmount=THREE.MathUtils.clamp((Math.sin(x*.14-z*.19)+Math.cos(z*.11+x*.16))*.055+.055,0,.14);
   c.lerp(soil,soilAmount);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const Path:React.FC=()=>{
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[],segments=280;
  for(let i=0;i<=segments;i++){
   const z=-78+i*156/segments,center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z);
   const wobble=Math.sin(z*.31)*.22+Math.cos(z*.17)*.14;
   const left=center-half+wobble,right=center+half+wobble;
   vertices.push(left,world.heightAt(left,z)+.075,z,right,world.heightAt(right,z)+.075,z);
   if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry}><meshStandardMaterial color="#66513d" roughness={1} side={THREE.DoubleSide}/></mesh>;
};
const Forest:React.FC=()=>{
 const frame=useCurrentFrame();
 const batches=frame===4?assetBatches.filter(batch=>!batch.id.includes("common-tree-")&&!batch.id.includes("pine-")):assetBatches;
 return <>{batches.map(batch=><ForestAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}</>;
};
const VIEWS=[
 {name:"GROUND-LEVEL VIEW",position:[0,13,35] as [number,number,number],target:[0,-5,-22] as [number,number,number],fov:45},
 {name:"WIDE FOREST VIEW",position:[0,36,68] as [number,number,number],target:[0,0,-10] as [number,number,number],fov:46},
 {name:"AERIAL DISTRIBUTION",position:[0,90,4] as [number,number,number],target:[0,0,-12] as [number,number,number],fov:38,top:true},
 {name:"ELEVATED DIAGONAL VIEW",position:[46,43,54] as [number,number,number],target:[0,1,-18] as [number,number,number],fov:38},
 {name:"GROUND ASSET DISTRIBUTION · TREES HIDDEN",position:[groundFocus[0]-6,groundFocus[1]+14,groundFocus[2]+9] as [number,number,number],target:groundFocus,fov:44}
] as const;
const Camera:React.FC=()=>{
 const {camera}=useThree(),frame=useCurrentFrame(),view=VIEWS[Math.min(frame,VIEWS.length-1)]!;
 camera.position.set(...view.position);camera.up.set(0,1,0);if("top" in view&&view.top)camera.up.set(0,0,-1);
 camera.lookAt(...view.target);if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=> <ThreeCanvas width={1920} height={1080} camera={{position:[0,13,35],fov:45,near:.1,far:260}}>
 <color attach="background" args={["#a7bbb4"]}/><fog attach="fog" args={["#a7bbb4",75,185]}/>
 <hemisphereLight args={["#e0e9e3","#283a2c",1.3]}/><ambientLight intensity={.35}/>
 <directionalLight position={[-28,42,18]} intensity={2} color="#ffe4bd" castShadow/>
 <directionalLight position={[24,18,-34]} intensity={.5} color="#b9d1db"/>
 <Ground/><Path/><Forest/><Camera/>
</ThreeCanvas>;
export const ForestEnvironmentV1:React.FC=()=>{
 const frame=useCurrentFrame();
 return <AbsoluteFill style={{background:"#a7bbb4"}}>
  <Scene/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>
   FOREST ENVIRONMENT · {VIEWS[Math.min(frame,VIEWS.length-1)]!.name}
  </div>
  <div style={{position:"absolute",bottom:22,left:28,color:"#fff",font:"600 15px Arial",textShadow:"0 2px 6px #15251c"}}>
   {counts.trees} TREES · {counts.understory} GROUND ASSETS · {counts.grass} GRASS · {counts.rocks} ROCKS / PEBBLES
  </div>
 </AbsoluteFill>;
};
