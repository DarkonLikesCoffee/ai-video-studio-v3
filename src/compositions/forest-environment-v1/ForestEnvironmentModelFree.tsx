import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {generateForestWorld} from "./forest-world";

const world=generateForestWorld();
const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(112,112,150,150);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const open=new THREE.Color("#71806a"),dense=new THREE.Color("#294633"),soil=new THREE.Color("#62513b");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=world.heightAt(x,z);p.setY(i,y);
   const density=world.densityAt(x,z);
   const patch=(Math.sin(x*.31+z*.22)+Math.sin(z*.17-x*.27)+Math.sin(x*.73-z*.45)*.28)*.5;
   const c=open.clone().lerp(dense,THREE.MathUtils.clamp((density-.25)*.88+patch*.08,0,1));
   const soilAmount=THREE.MathUtils.clamp((Math.sin(x*.14-z*.19)+Math.cos(z*.11+x*.16))*.08+.08,0,.2);
   c.lerp(soil,soilAmount);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const Path:React.FC=()=>{
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[],segments=180;
  for(let i=0;i<=segments;i++){
   const z=-55+i*110/segments,center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z);
   const wobble=Math.sin(z*.31)*.22+Math.cos(z*.17)*.14;
   const left=center-half+wobble,right=center+half+wobble;
   vertices.push(left,world.heightAt(left,z)+.055,z,right,world.heightAt(right,z)+.055,z);
   if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry}><meshStandardMaterial color="#66513d" roughness={1} side={THREE.DoubleSide}/></mesh>;
};
// Debug markers show abstract placement candidates, not rendered assets.
const PlacementDebug:React.FC=()=>{
 const geometry=useMemo(()=>{
  const positions:number[]=[],colors:number[]=[];
  for(const point of world.placements){
   positions.push(point.x,point.y+(point.layer==="canopy"?.18:.08),point.z);
   const c=new THREE.Color(point.layer==="canopy"?"#d5e5a1":"#e7c77b");
   colors.push(c.r,c.g,c.b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));return g;
 },[]);
 return <points geometry={geometry}><pointsMaterial size={.34} vertexColors sizeAttenuation/></points>;
};
const VIEWS=[
 {position:[0,8,24] as [number,number,number],target:[0,1,-18] as [number,number,number],fov:48},
 {position:[0,28,58] as [number,number,number],target:[0,0,-12] as [number,number,number],fov:58},
 {position:[0,78,4] as [number,number,number],target:[0,0,-12] as [number,number,number],fov:54,top:true},
 {position:[42,38,42] as [number,number,number],target:[0,1,-18] as [number,number,number],fov:55}
] as const;
const Camera:React.FC=()=>{
 const {camera}=useThree(),frame=useCurrentFrame(),view=VIEWS[Math.min(frame,VIEWS.length-1)]!;
 camera.position.set(...view.position);camera.up.set(0,1,0);if("top" in view&&view.top)camera.up.set(0,0,-1);
 camera.lookAt(...view.target);if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=> <ThreeCanvas width={1920} height={1080} camera={{position:[0,8,24],fov:48,near:.1,far:180}}>
 <color attach="background" args={["#a7bbb4"]}/><fog attach="fog" args={["#a7bbb4",55,125]}/>
 <hemisphereLight args={["#e0e9e3","#283a2c",1.3]}/><ambientLight intensity={.35}/>
 <directionalLight position={[-28,42,18]} intensity={2} color="#ffe4bd" castShadow/>
 <directionalLight position={[24,18,-34]} intensity={.5} color="#b9d1db"/>
 <Ground/><Path/><PlacementDebug/><Camera/>
</ThreeCanvas>;
export const ForestEnvironmentModelFree:React.FC=()=>{
 const frame=useCurrentFrame();
 const labels=["GROUND + DENSITY MAP","WORLD DISTRIBUTION · WIDE","TOP-DOWN DISTRIBUTION","ELEVATED WORLD VIEW"];
 const canopy=world.placements.filter(p=>p.layer==="canopy").length;
 const understory=world.placements.length-canopy;
 return <AbsoluteFill style={{background:"#a7bbb4"}}>
  <Scene/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>
   MODEL-FREE FOREST WORLD · {labels[Math.min(frame,3)]}
  </div>
  <div style={{position:"absolute",bottom:22,left:28,color:"#fff",font:"600 15px Arial",textShadow:"0 2px 6px #15251c"}}>
   {canopy} CANOPY CANDIDATES · {understory} UNDERSTORY CANDIDATES · NO GLTF ASSETS
  </div>
 </AbsoluteFill>;
};
