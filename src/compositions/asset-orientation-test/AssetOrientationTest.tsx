import React from "react";
import {AbsoluteFill,interpolate,useCurrentFrame} from "remotion";
import {useFrame,useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AssetModel} from "../../shared/assets/AssetModel";

type Animal="horse"|"fox";
type Direction="negative-z"|"positive-x";
type Props={animal:Animal;direction:Direction};
export const ASSET_ORIENTATION_TEST_DURATION=120;
const TestCamera:React.FC<{direction:Direction}> =({direction})=>{
 const {camera}=useThree();
 useFrame(()=>{
  if(direction==="negative-z"){camera.position.set(0,5.2,-12);camera.lookAt(0,1.2,0);}
  else{camera.position.set(-12,5.2,0);camera.lookAt(0,1.2,0);}
 });
 return null;
};
export const AssetOrientationTest:React.FC<Props>=({animal,direction})=>{
 const frame=useCurrentFrame();
 const heading:[number,0,number]=direction==="negative-z"?[0,0,-1]:[1,0,0];
 const progress=interpolate(frame,[0,ASSET_ORIENTATION_TEST_DURATION-1],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
 const position:[number,number,number]=direction==="negative-z"
  ?[0,0,3-progress*6]
  :[-3+progress*6,0,0];
 const assetId="animated-animals/"+animal;
 const scale=animal==="horse"?.52:.72;
 return <AbsoluteFill style={{background:"#a8b7ae"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:direction==="negative-z"?[0,5.2,-12]:[-12,5.2,0],fov:38,near:.1,far:100}}>
   <color attach="background" args={["#a8b7ae"]}/>
   <fog attach="fog" args={["#a8b7ae",18,42]}/>
   <hemisphereLight args={["#e5f0e9","#465346",1.35]}/>
   <directionalLight position={[-5,10,7]} intensity={2.1}/>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}>
    <planeGeometry args={[20,20]}/>
    <meshStandardMaterial color="#52634d" roughness={1}/>
   </mesh>
   <AssetModel id={assetId} position={position} heading={heading} scale={scale} animation="Walk"/>
   <TestCamera direction={direction}/>
  </ThreeCanvas>
  <div style={{position:"absolute",left:52,top:42,color:"#17231e",fontFamily:"Arial,sans-serif",fontSize:30,fontWeight:800,letterSpacing:2}}>
   {animal.toUpperCase()} · HEADING {direction==="negative-z"?"−Z":"+X"}
  </div>
 </AbsoluteFill>;
};
