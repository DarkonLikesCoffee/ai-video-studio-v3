import React from "react";
import {AbsoluteFill,interpolate,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {AssetModel} from "../../shared/assets/AssetModel";

export const ASSET_ORIENTATION_TEST_DURATION=120;
const TestStage:React.FC<{direction:"negative-z"|"positive-x"}>=({direction})=>{
 const frame=useCurrentFrame();
 const progress=interpolate(frame,[0,ASSET_ORIENTATION_TEST_DURATION-1],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
 const horsePosition:[number,number,number]=direction==="negative-z"?[-3,0,3-progress*6]:[-3+progress*6,0,3];
 const foxPosition:[number,number,number]=direction==="negative-z"?[3,0,3-progress*6]:[-3+progress*6,0,-3];
 const heading:[number,0,number]=direction==="negative-z"?[0,0,-1]:[1,0,0];
 return <>
  <color attach="background" args={["#a8b7ae"]}/>
  <fog attach="fog" args={["#a8b7ae",18,42]}/>
  <hemisphereLight args={["#e5f0e9","#465346",1.35]}/>
  <directionalLight position={[-5,10,7]} intensity={2.1}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}>
   <planeGeometry args={[20,20]}/>
   <meshStandardMaterial color="#52634d" roughness={1}/>
  </mesh>
  <AssetModel id="animated-animals/horse" position={horsePosition} heading={heading} scale={.48} animation="Walk"/>
  <AssetModel id="animated-animals/fox" position={foxPosition} heading={heading} scale={.62} animation="Walk"/>
 </>;
};
export const AssetOrientationTest:React.FC=()=>{
 return <AbsoluteFill style={{background:"#a8b7ae",fontFamily:"Arial,sans-serif"}}>
  <div style={{position:"absolute",top:0,left:0,width:"100%",height:"50%"}}>
   <ThreeCanvas width={1920} height={540} camera={{position:[0,5.2,-12],fov:42,near:.1,far:100}} style={{width:"100%",height:"100%"}}>
    <TestStage direction="negative-z"/>
   </ThreeCanvas>
   <div style={{position:"absolute",left:42,top:26,color:"#17231e",fontSize:24,fontWeight:800,letterSpacing:2}}>HORSE + FOX · TRAVEL −Z</div>
  </div>
  <div style={{position:"absolute",top:"50%",left:0,width:"100%",height:"50%"}}>
   <ThreeCanvas width={1920} height={540} camera={{position:[-12,5.2,0],fov:42,near:.1,far:100}} style={{width:"100%",height:"100%"}}>
    <TestStage direction="positive-x"/>
   </ThreeCanvas>
   <div style={{position:"absolute",left:42,top:26,color:"#17231e",fontSize:24,fontWeight:800,letterSpacing:2}}>HORSE + FOX · TRAVEL +X</div>
  </div>
 </AbsoluteFill>;
};
