import React from "react";
import {AbsoluteFill} from "remotion";
import {useFrame,useThree} from "@react-three/fiber";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import {ThreeScene} from "../../shared/three-scene";

export type ForestView="wide"|"mid"|"low";
export const AUTUMN_FOREST_DURATION=90;

const treeRows=[
 {id:"ultimate-stylized-nature-may-2022/maple-tree-1",position:[-5.3,0,-3] as [number,number,number],scale:1.02},
 {id:"ultimate-stylized-nature-may-2022/maple-tree-3",position:[5.3,0,-5] as [number,number,number],scale:0.94},
 {id:"ultimate-stylized-nature-may-2022/birch-tree-2",position:[-4.1,0,-10] as [number,number,number],scale:0.9},
 {id:"ultimate-stylized-nature-may-2022/maple-tree-5",position:[4.2,0,-13] as [number,number,number],scale:0.9},
 {id:"ultimate-stylized-nature-may-2022/birch-tree-4",position:[-6.1,0,-18] as [number,number,number],scale:1.08},
 {id:"ultimate-stylized-nature-may-2022/maple-tree-2",position:[6.2,0,-21] as [number,number,number],scale:0.9},
 {id:"ultimate-stylized-nature-may-2022/birch-tree-1",position:[-4.5,0,-26] as [number,number,number],scale:0.85},
 {id:"ultimate-stylized-nature-may-2022/maple-tree-1",position:[4.5,0,-30] as [number,number,number],scale:0.84},
 {id:"stylized-nature/pine-1",position:[-7.5,0,-13] as [number,number,number],scale:1.35},
 {id:"stylized-nature/pine-1",position:[7.4,0,-25] as [number,number,number],scale:1.42},
 {id:"stylized-nature/pine-1",position:[-6.8,0,-34] as [number,number,number],scale:1.25},
 {id:"stylized-nature/pine-1",position:[6.8,0,-38] as [number,number,number],scale:1.3}
] as const;

const understory=[
 {id:"ultimate-stylized-nature-may-2022/bush-large-flowers",position:[-4.3,0,1.8] as [number,number,number],scale:1.05},
 {id:"ultimate-stylized-nature-may-2022/bush-large",position:[4.4,0,0.8] as [number,number,number],scale:0.95},
 {id:"ultimate-stylized-nature-may-2022/bush-flowers",position:[-5.3,0,-3.2] as [number,number,number],scale:0.88},
 {id:"ultimate-stylized-nature-may-2022/bush-small-flowers",position:[5.3,0,-4.2] as [number,number,number],scale:0.9},
 {id:"ultimate-stylized-nature-may-2022/bush",position:[-3.7,0,-6.5] as [number,number,number],scale:0.85},
 {id:"ultimate-stylized-nature-may-2022/bush-small",position:[3.8,0,-8] as [number,number,number],scale:0.9},
 {id:"ultimate-stylized-nature-may-2022/flower-1-clump",position:[-2.8,0,3.8] as [number,number,number],scale:1.15},
 {id:"ultimate-stylized-nature-may-2022/flower-2-clump",position:[2.8,0,3.2] as [number,number,number],scale:1.35},
 {id:"ultimate-stylized-nature-may-2022/flower-3-clump",position:[-4.4,0,-0.5] as [number,number,number],scale:1.1},
 {id:"ultimate-stylized-nature-may-2022/flower-4-clump",position:[4.4,0,-1.7] as [number,number,number],scale:0.95},
 {id:"ultimate-stylized-nature-may-2022/flower-5-clump",position:[-2.5,0,-7.8] as [number,number,number],scale:1.2},
 {id:"ultimate-stylized-nature-may-2022/grass-large",position:[-3.8,0,5.1] as [number,number,number],scale:1.8},
 {id:"ultimate-stylized-nature-may-2022/grass-large",position:[3.8,0,4.7] as [number,number,number],scale:1.7},
 {id:"ultimate-stylized-nature-may-2022/grass-small",position:[-2.2,0,5.4] as [number,number,number],scale:2.1},
 {id:"ultimate-stylized-nature-may-2022/grass-small",position:[2.2,0,5.8] as [number,number,number],scale:1.9}
] as const;

const ForestGround:React.FC=()=>(
 <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.12,-13]}>
   <planeGeometry args={[42,58]}/><meshStandardMaterial color="#48513a" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.055,-14]}>
   <planeGeometry args={[4.5,54]}/><meshStandardMaterial color="#806246" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.035,-14]}>
   <planeGeometry args={[3.1,54]}/><meshStandardMaterial color="#9d7951" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.025,-14]}>
   <planeGeometry args={[0.06,54]}/><meshStandardMaterial color="#d2b37c" roughness={1}/>
  </mesh>
 </group>
);

const ForestCamera:React.FC<{view:ForestView}> =({view})=>{
 const {camera}=useThree();
 useFrame(()=>{
  const poses={
   wide:{position:[18,12,24] as [number,number,number],target:[0,4,-15] as [number,number,number],fov:48},
   mid:{position:[9.5,7.2,13] as [number,number,number],target:[0,4.2,-9] as [number,number,number],fov:42},
   low:{position:[3.8,2.1,10.5] as [number,number,number],target:[0,3.1,-13] as [number,number,number],fov:43}
  }[view];
  camera.position.set(...poses.position);
  camera.lookAt(...poses.target);
  if(camera instanceof THREE.PerspectiveCamera) camera.fov=poses.fov;
  camera.updateProjectionMatrix();
 });
 return null;
};

const ForestEnvironment:React.FC<{view:ForestView}> =({view})=>(
 <ThreeScene background="#8fa9b4" fog="#8fa9b4" fogNear={18} fogFar={78} cameraAnimation={false} defaultLighting={false} cameraFov={46}>
  <hemisphereLight args={["#d7e5ed","#473a2b",1.25]}/>
  <ambientLight intensity={0.28}/>
  <directionalLight position={[-10,13,7]} intensity={2.25} color="#ffd19a"/>
  <directionalLight position={[8,9,-14]} intensity={0.72} color="#a8c8df"/>
  <pointLight position={[-4,7,-10]} intensity={1.6} color="#ffbd78" distance={34}/>
  <ForestGround/>
  {treeRows.map((tree,index)=><AssetModel key={index} id={tree.id} position={tree.position} scale={tree.scale}/>)}
  {understory.map((plant,index)=><AssetModel key={index} id={plant.id} position={plant.position} scale={plant.scale}/>)}
  <AssetModel id="stylized-nature/rock-medium-1" position={[-2.9,0,1.7]} scale={0.8}/>
  <AssetModel id="stylized-nature/rock-medium-1" position={[2.8,0,-4.8]} scale={0.62}/>
  <ForestCamera view={view}/>
 </ThreeScene>
);

export const AutumnForestExplainer:React.FC<{view?:ForestView}> =({view="wide"})=>(
 <AbsoluteFill style={{background:"#8fa9b4"}}>
  <ForestEnvironment view={view}/>
 </AbsoluteFill>
);
