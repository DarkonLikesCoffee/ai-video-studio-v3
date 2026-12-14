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
  Math.sin(frame/52)*0.08,
  0,
  interpolate(frame,[0,359],[5,-17],{extrapolateLeft:"clamp",extrapolateRight:"clamp"})
];
type TreePlacement={id:string;position:[number,number,number];rotation:number;scale:number};
const treePlacements:TreePlacement[]=(()=>{
 const random=createSeededRandom(191204);
 const ids=["stylized-nature/pine-1","stylized-nature/pine-2","stylized-nature/pine-3","stylized-nature/pine-4","stylized-nature/pine-5","stylized-nature/common-tree-1","stylized-nature/common-tree-3","stylized-nature/common-tree-5"];
 return Array.from({length:58},(_,i)=>{
  const side=random()>.5?1:-1;
  const z=-30+random()*42;
  const x=side*(7.2+random()*5.5);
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
  const x=side*(4.8+random()*5.8);
  const choice=i%5;
  return {id:choice===0?"stylized-nature/bush-common-flowers":choice===1?"stylized-nature/fern-1":choice===2?"stylized-nature/mushroom-common":choice===3?"stylized-nature/bush-common":"stylized-nature/fern-1",position:[x,groundHeight(x,z),z] as [number,number,number],rotation:random()*Math.PI*2,scale:.34+random()*.62};
 }),[]);
 return <>{plants.map((plant,i)=><AssetModel key={i} id={plant.id} position={plant.position} rotation={[0,plant.rotation,0]} scale={plant.scale}/>)}</>;
};
const Ground:React.FC=()=>{
 const leaves=useMemo(()=>{
  const random=createSeededRandom(341);
  return Array.from({length:520},()=>({
   x:(random()-.5)*25,z:-28+random()*52,s:.035+random()*.095,r:random()*Math.PI,color:random()
  }));
 },[]);
 return <group>
  {/* One continuous forest floor: overlapping planes caused the old striped, sandy look. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.12,-4]}>
   <planeGeometry args={[28,62,1,1]}/>
   <meshStandardMaterial color="#293b2d" roughness={1}/>
  </mesh>
  {/* A single narrow earth track recedes into the forest. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.075,-4]}>
   <planeGeometry args={[3.6,62,1,1]}/>
   <meshStandardMaterial color="#594a36" roughness={1}/>
  </mesh>
  {leaves.map((leaf,i)=><mesh key={i} position={[leaf.x,-.045,leaf.z]}
   rotation={[-Math.PI/2,0,leaf.r]} scale={[leaf.s,leaf.s*1.65,1]}>
   <circleGeometry args={[1,6]}/>
   <meshStandardMaterial color={leaf.color>.72?"#9a8055":leaf.color>.35?"#756746":"#45543a"} roughness={1}/>
  </mesh>)}
  {Array.from({length:38},(_,i)=>{
   const x=Math.sin(i*17.3)*1.45,z=-27+i*.62;
   return <mesh key={"stone-"+i} position={[x,-.035,z]} rotation={[0,i*.73,0]} scale={[.09+(i%3)*.035,.035,.07]}>
    <dodecahedronGeometry args={[1,0]}/>
    <meshStandardMaterial color={i%2?"#665b45":"#81745a"} roughness={1}/>
   </mesh>;
  })}
 </group>;
};
const Sunbeams:React.FC=()=> <group>
 <mesh position={[-2.8,7.2,-25]} scale={[2.1,2.1,.35]}>
  <sphereGeometry args={[1,24,16]}/>
  <meshBasicMaterial color="#ffd18a" transparent opacity={.78}/>
 </mesh>
 {[-6,-3,0,3,6].map((x,i)=><mesh key={i} position={[x,4.7,-13-i*1.5]} rotation={[0,0,-.24+i*.055]}>
  <cylinderGeometry args={[.035,.5,15,8,1,true]}/>
  <meshBasicMaterial color="#ffcf83" transparent opacity={.045} depthWrite={false}/>
 </mesh>)}
</group>;
const CameraRig:React.FC=()=>{
 const frame=useCurrentFrame();
 const {camera}=useThree();
 useFrame(()=>{
  const horse=horseAt(frame);
  // Follow from behind and to the side as the horse walks deeper into the forest.
  camera.position.set(2.2,3.15,horse[2]+7.2);
  camera.lookAt(horse[0],1.25,horse[2]-2.4);
 });
 return null;
};
const Horse:React.FC=()=>{
 const frame=useCurrentFrame();
 const position=horseAt(frame);
 return <AssetModel id="animated-animals/horse" position={position} rotation={[0,Math.PI/2,0]} scale={.72} animation="Walk"/>;
};
export const HorseForestAssetTest:React.FC=()=>{
 const frame=useCurrentFrame();
 const fade=interpolate(frame,[0,12,347,359],[0,1,1,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
 return <AbsoluteFill style={{background:"#78836a"}}>
  <div style={{position:"absolute",inset:0,opacity:.08,background:"linear-gradient(90deg, transparent, #fff2cf 48%, transparent)"}}/>
  {/* Lighting is deliberately warm and directional to read as first light through a canopy. */}
  <ThreeCanvas width={1920} height={1080} camera={{position:[1.7,3.1,8.7],fov:43,near:.1,far:110}}>
   <color attach="background" args={["#a5a17b"]}/>
   <fog attach="fog" args={["#8b9878",18,62]}/>
   <hemisphereLight args={["#d9e5d0","#263326",1.05]}/>
   <ambientLight intensity={.24}/>
   <directionalLight position={[-10,13,-20]} intensity={2.5} color="#ffd18b"/>
   <directionalLight position={[7,7,5]} intensity={1.05} color="#9bb6a0"/>
   <pointLight position={[-3,7,-22]} intensity={3.1} distance={42} color="#ffbd6b"/>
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
