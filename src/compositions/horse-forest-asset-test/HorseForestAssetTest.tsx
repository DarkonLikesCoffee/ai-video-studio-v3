import React,{useMemo} from "react";
import {AbsoluteFill,interpolate,useCurrentFrame} from "remotion";
import {useFrame,useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import {createSeededRandom} from "../../shared/three/core/seeded-random";

export const HORSE_FOREST_DURATION=360;
const smooth=(t:number)=>{const u=THREE.MathUtils.clamp(t,0,1);return u*u*(3-2*u);};
const horseAt=(frame:number):[number,number,number]=>[
  interpolate(frame,[0,359],[-2.8,2.2],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}),
  0,
  1.05+Math.sin(frame/90)*0.12
];
type TreePlacement={id:string;position:[number,number,number];rotation:number;scale:number};
const treePlacements:TreePlacement[]=(()=>{
 const random=createSeededRandom(191204);
 const ids=["stylized-nature/pine-1","stylized-nature/pine-2","stylized-nature/pine-3","stylized-nature/pine-4","stylized-nature/pine-5","stylized-nature/common-tree-1","stylized-nature/common-tree-3","stylized-nature/common-tree-5"];
 return Array.from({length:58},(_,i)=>{
  const side=random()>.5?1:-1;
  const z=-30+random()*42;
  const x=side*(4.7+random()*8.5);
  return {id:ids[Math.floor(random()*ids.length)]!,position:[x,0,z],rotation:random()*Math.PI*2,scale:1.15+random()*1.25};
 });
})();
const groundHeight=(x:number,z:number)=>0.05+Math.sin(z*.12+x*.21)*.07+Math.sin(x*.47-z*.2)*.035;
const ForestTrees:React.FC=()=> <>{treePlacements.map((tree,i)=>
 <AssetModel key={i} id={tree.id} position={[tree.position[0],groundHeight(tree.position[0],tree.position[2]),tree.position[2]]} rotation={[0,tree.rotation,0]} scale={tree.scale}/>
)}</>;
const Understory:React.FC=()=>{
 const random=createSeededRandom(7742);
 const plants=useMemo(()=>Array.from({length:74},(_,i)=>{
  const side=random()>.5?1:-1;
  const z=-24+random()*37;
  const x=side*(2.5+random()*8.4);
  const choice=i%5;
  return {id:choice===0?"stylized-nature/bush-common-flowers":choice===1?"stylized-nature/fern-1":choice===2?"stylized-nature/mushroom-common":choice===3?"stylized-nature/bush-common":"stylized-nature/fern-1",position:[x,groundHeight(x,z),z] as [number,number,number],rotation:random()*Math.PI*2,scale:.34+random()*.62};
 }),[]);
 return <>{plants.map((plant,i)=><AssetModel key={i} id={plant.id} position={plant.position} rotation={[0,plant.rotation,0]} scale={plant.scale}/>)}</>;
};
const Ground:React.FC=()=>{
 const leaves=useMemo(()=>{
  const random=createSeededRandom(341);
  return Array.from({length:280},()=>({x:(random()-.5)*8.4,z:-25+random()*44,s:.025+random()*.075,r:random()*Math.PI}));
 },[]);
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.12,-4]}>
   <planeGeometry args={[9.6,55,48,150]}/>
   <meshStandardMaterial color="#554b38" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.065,-4]}>
   <planeGeometry args={[4.7,55,1,100]}/>
   <meshStandardMaterial color="#8b7553" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.045,-4]}>
   <planeGeometry args={[3.5,55,1,100]}/>
   <meshStandardMaterial color="#a18a62" roughness={1}/>
  </mesh>
  {leaves.map((leaf,i)=><mesh key={i} position={[leaf.x,-.032,leaf.z]} rotation={[0,leaf.r,0]} scale={[leaf.s,1,leaf.s*1.6]}>
   <circleGeometry args={[1,5]}/><meshStandardMaterial color={i%3===0?"#9a8055":"#635c3f"} roughness={1}/>
  </mesh>)}
  <mesh position={[0,.045,-16]} rotation={[0,0,0]}>
   <boxGeometry args={[.07,.05,30]}/><meshBasicMaterial color="#d7b777" transparent opacity={.55}/>
  </mesh>
 </group>;
};
const Sunbeams:React.FC=()=> <group>
 {[-7,-3,1,5,9].map((x,i)=><mesh key={i} position={[x,5,-12-i*1.5]} rotation={[0,0,-.24+i*.055]}>
  <cylinderGeometry args={[.025,.42,12,8,1,true]}/>
  <meshBasicMaterial color="#ffd28b" transparent opacity={.075} depthWrite={false}/>
 </mesh>)}
</group>;
const CameraRig:React.FC=()=>{
 const frame=useCurrentFrame();
 const {camera}=useThree();
 useFrame(()=>{
  const t=frame/359;
  const horse=horseAt(frame);
  const x=THREE.MathUtils.lerp(1.7,-.1,t);
  const y=THREE.MathUtils.lerp(3.1,2.3,t);
  const z=THREE.MathUtils.lerp(8.7,7.5,t);
  camera.position.set(x,y,z);
  camera.lookAt(horse[0]+.1,1.75,horse[2]-.5);
 });
 return null;
};
const Horse:React.FC=()=>{
 const frame=useCurrentFrame();
 const position=horseAt(frame);
 const yaw=-Math.PI/2;
 return <AssetModel id="animated-animals/horse" position={position} rotation={[0,yaw,0]} scale={.43} animation="Walk"/>;
};
export const HorseForestAssetTest:React.FC=()=>{
 const frame=useCurrentFrame();
 const fade=interpolate(frame,[0,12,347,359],[0,1,1,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
 return <AbsoluteFill style={{background:"#d9a968"}}>
  <div style={{position:"absolute",inset:0,opacity:.08,background:"linear-gradient(90deg, transparent, #fff2cf 48%, transparent)"}}/>
  {/* Lighting is deliberately warm and directional to read as first light through a canopy. */}
  <ThreeCanvas width={1920} height={1080} camera={{position:[1.7,3.1,8.7],fov:43,near:.1,far:110}}>
   <color attach="background" args={["#d7ad79"]}/>
   <fog attach="fog" args={["#d9b789",14,54]}/>
   <hemisphereLight args={["#e8f0df","#4d4532",1.3]}/>
   <ambientLight intensity={.38}/>
   <directionalLight position={[-10,13,-15]} intensity={3.5} color="#ffd28e"/>
   <directionalLight position={[7,7,5]} intensity={.8} color="#c0d6ed"/>
   <pointLight position={[-7,6,-13]} intensity={2.2} distance={28} color="#ffbf69"/>
   <Ground/>
   <ForestTrees/>
   <Understory/>
   <Sunbeams/>
   <Horse/>
   <CameraRig/>
  </ThreeCanvas>
  <AbsoluteFill style={{background:"#241c12",opacity:1-fade,pointerEvents:"none"}}/>
 </AbsoluteFill>;
};
