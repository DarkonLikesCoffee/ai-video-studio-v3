import React from "react";
import {AbsoluteFill,interpolate,useCurrentFrame} from "remotion";
import {useFrame,useThree} from "@react-three/fiber";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import catalogueJson from "../../shared/assets/catalogue.json";
import {GroundPlane,ThreeScene} from "../../shared/three-scene";

export const TINY_TOWN_DURATION=360;
type CameraAngle="animated"|"front"|"side"|"elevated";
type AssetMetadata={sizeMeters:[number,number,number];boundsMeters:{min:[number,number,number];max:[number,number,number]}};
const catalogue=catalogueJson as unknown as Record<string,AssetMetadata>;
const wall=catalogue["medieval-village/wall-plaster-straight"]!;
const doorWall=catalogue["medieval-village/wall-plaster-door-round"]!;
const windowWall=catalogue["medieval-village/wall-plaster-window-wide-flat"]!;
const roof=catalogue["medieval-village/roof-round-tiles-4x4"]!;
const dormer=catalogue["medieval-village/roof-dormer-round-tile"]!;
const gable=catalogue["medieval-village/roof-front-brick4"]!;
const door=catalogue["medieval-village/door-2-round"]!;
const wallLength=wall.sizeMeters[0];
const wallHeight=wall.sizeMeters[1];
const halfWall=wallLength/2;
const houseHalfSpan=wallLength;
const roofLift=wallHeight;
const frontDoorX=-houseHalfSpan+doorWall.sizeMeters[0]/2;
const frontWindowX=frontDoorX+doorWall.sizeMeters[0]/2+windowWall.sizeMeters[0]/2;
const gableScale:[number,number,number]=[1,roof.sizeMeters[1]/gable.sizeMeters[1],1];

const House:React.FC<{position:[number,number,number]}> =({position})=>(
 <group position={position}>
  {/* Two measured modules close the rear wall; adjoining side walls use the same measured span. */}
  <AssetModel id="medieval-village/wall-plaster-straight" position={[-halfWall,0,-houseHalfSpan]}/>
  <AssetModel id="medieval-village/wall-plaster-straight" position={[halfWall,0,-houseHalfSpan]}/>
  <AssetModel id="medieval-village/wall-plaster-straight" position={[-houseHalfSpan,0,-halfWall]} rotation={[0,Math.PI/2,0]}/>
  <AssetModel id="medieval-village/wall-plaster-straight" position={[-houseHalfSpan,0,halfWall]} rotation={[0,Math.PI/2,0]}/>
  <AssetModel id="medieval-village/wall-plaster-straight" position={[houseHalfSpan,0,-halfWall]} rotation={[0,-Math.PI/2,0]}/>
  <AssetModel id="medieval-village/wall-plaster-straight" position={[houseHalfSpan,0,halfWall]} rotation={[0,-Math.PI/2,0]}/>
  {/* The door and window panels are the two front modules, so there is no open front wall. */}
  <AssetModel id="medieval-village/wall-plaster-door-round" position={[frontDoorX,0,houseHalfSpan]}/>
  <AssetModel id="medieval-village/wall-plaster-window-wide-flat" position={[frontWindowX,0,houseHalfSpan]}/>
  {/* Fit the actual round door into its wall opening using the catalogue ground pivot. */}
  <AssetModel id="medieval-village/door-2-round" position={[frontDoorX,0,houseHalfSpan]}/>
  {/* Gable end infill: height is derived from the roof and the imported gable dimensions. */}
  <AssetModel id="medieval-village/roof-front-brick4" position={[0,roofLift,houseHalfSpan]} scale={gableScale}/>
  <AssetModel id="medieval-village/roof-front-brick4" position={[0,roofLift,-houseHalfSpan]} rotation={[0,Math.PI,0]} scale={gableScale}/>
  {/* The roof is grounded at the measured wall top; its width provides a data-derived overhang. */}
  <AssetModel id="medieval-village/roof-round-tiles-4x4" position={[0,roofLift,0]}/>
  <AssetModel id="medieval-village/roof-dormer-round-tile"
   position={[0.55,roofLift+roof.sizeMeters[1]*0.27,roof.sizeMeters[2]*0.22]}
   scale={Math.min(0.42,wallLength/dormer.sizeMeters[0]*0.42)}/>
 </group>
);

const StreetLayer:React.FC=()=>(
 <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.035,0]}>
   <planeGeometry args={[26,20]}/><meshStandardMaterial color="#b49a76" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.015,2.4]}>
   <planeGeometry args={[4.2,15]}/><meshStandardMaterial color="#74614f" roughness={1}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.005,2.4]}>
   <planeGeometry args={[0.07,15]}/><meshStandardMaterial color="#ddc9a7" roughness={1}/>
  </mesh>
 </group>
);
const VillageFoliage:React.FC=()=>(
 <>
  <AssetModel id="stylized-nature/pine-1" position={[-8,0,1.2]} scale={0.82}/>
  <AssetModel id="stylized-nature/pine-1" position={[7.2,0,-6.8]} scale={0.92}/>
  <AssetModel id="stylized-nature/bush-common-flowers" position={[-6.4,0,4]} scale={0.7}/>
  <AssetModel id="stylized-nature/bush-common-flowers" position={[5.1,0,4.6]} scale={0.8}/>
  <AssetModel id="stylized-nature/rock-medium-1" position={[-4.2,0,4.4]} scale={0.72}/>
 </>
);

const TownHud:React.FC=()=>{
 const frame=useCurrentFrame();
 const pulse=0.78+Math.sin(frame/11)*0.12;
 const scan=(frame*4)%500;
 return <div style={{position:"absolute",inset:0,pointerEvents:"none",color:"#f8f2e7",fontFamily:"Arial,sans-serif"}}>
  <div style={{position:"absolute",left:64,top:50,fontSize:14,fontWeight:700,letterSpacing:4,textShadow:"0 2px 8px rgba(20,35,42,.35)"}}>ASSET LIBRARY <span style={{color:"#f0be71"}}>/ V1 FIELD TEST</span></div>
  <div style={{position:"absolute",left:64,top:88,fontSize:44,fontWeight:800,letterSpacing:1,textShadow:"0 3px 22px rgba(20,35,42,.42)"}}>TINY TOWN</div>
  <div style={{position:"absolute",left:64,top:148,textAlign:"left",fontSize:12,lineHeight:1.55,fontWeight:700,letterSpacing:2,color:"#263a42",textShadow:"0 1px 3px rgba(255,255,255,.25)"}}><div>12 CURATED ASSETS</div><div style={{opacity:pulse}}>3 PACKS · VERIFIED CC0</div></div>
  <div style={{position:"absolute",left:64,bottom:56,width:500,height:2,background:"rgba(35,49,54,.25)"}}><div style={{height:2,width:scan,maxWidth:500,background:"#b66f43"}}/></div>
  <div style={{position:"absolute",left:64,bottom:72,fontSize:13,fontWeight:700,letterSpacing:2,color:"#34464b",textShadow:"0 1px 3px rgba(255,255,255,.35)"}}>MEDIEVAL VILLAGE · STYLIZED NATURE · ANIMATED ANIMALS</div>
  <div style={{position:"absolute",right:64,bottom:56,fontSize:12,fontWeight:700,letterSpacing:2,color:"#34464b"}}>REMOTION / THREE.JS / GLTF</div>
 </div>;
};

const foxPosition=(frame:number):[number,number,number]=>[
 interpolate(frame,[0,100,250,359],[-3.4,-2,2.2,3.4],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}),
 0,
 3.05+Math.sin(frame/18)*0.12
];
const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
type CameraKey={frame:number;position:[number,number,number];target:[number,number,number]};
const cameraKeys:CameraKey[]=[
 {frame:0,position:[12,8.2,15.2],target:[0,1.7,-0.8]},
 {frame:125,position:[9.6,6.8,12.5],target:[0,1.55,0]},
 {frame:200,position:[5.6,4.1,8.8],target:[0.3,1.05,2.1]},
 {frame:275,position:[4.8,3.7,8.1],target:[1.5,0.95,2.8]},
 {frame:359,position:[7.2,5.5,11.8],target:[0.3,1.5,-0.6]}
];
const cameraAt=(frame:number,keys:CameraKey[])=>{
 let index=0;
 while(index<keys.length-2&&frame>keys[index+1]!.frame)index++;
 const a=keys[index]!,b=keys[index+1]!;
 const t=smooth((frame-a.frame)/(b.frame-a.frame));
 const mix=(x:number,y:number)=>x+(y-x)*t;
 return {
  position:a.position.map((v,i)=>mix(v,b.position[i]!)) as [number,number,number],
  target:a.target.map((v,i)=>mix(v,b.target[i]!)) as [number,number,number]
 };
};
const TinyTownCamera:React.FC<{angle:CameraAngle}> =({angle})=>{
 const frame=useCurrentFrame();
 const {camera}=useThree();
 useFrame(()=>{
  if(angle==="front"){camera.position.set(0,8.4,22);camera.lookAt(0,2.3,-2.3);}
  else if(angle==="side"){camera.position.set(20,8.5,-2.5);camera.lookAt(0,2.3,-2.5);}
  else if(angle==="elevated"){camera.position.set(11,16,16);camera.lookAt(0,2.2,-2.5);}
  else{
   const pose=cameraAt(frame,cameraKeys);
   const focus=interpolate(frame,[0,120,175,270,359],[0,0,1,0.45,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
   const fox=foxPosition(frame);
   const target=new THREE.Vector3(...pose.target).lerp(new THREE.Vector3(fox[0],0.85,fox[2]),focus);
   camera.position.set(...pose.position);
   camera.lookAt(target);
  }
 });
 return null;
};

export const TinyTown:React.FC<{cameraAngle?:CameraAngle}> =({cameraAngle="animated"})=>{
 const frame=useCurrentFrame();
 const fox=foxPosition(frame);
 return <AbsoluteFill style={{background:"#9eb9c4"}}>
  <ThreeScene background="#9eb9c4" defaultLighting={false} cameraFrom={[12,8.2,15.2]} cameraAnimation={false} cameraFov={40} durationInFrames={TINY_TOWN_DURATION}>
   <hemisphereLight args={["#e2efff","#6e563b",1.25]}/>
   <directionalLight position={[7,12,8]} intensity={2.1}/>
   <directionalLight position={[-6,7,-4]} intensity={0.65} color="#c2dbe5"/>
   <GroundPlane color="#b49a76" width={30} depth={22}/>
   <StreetLayer/>
   <House position={[-5.2,0,-2.7]}/>
   <House position={[3.2,0,-4.1]}/>
   <VillageFoliage/>
   <AssetModel id="medieval-village/prop-wagon" position={[3.7,0,3.6]} rotation={[0,-0.25,0]} scale={0.75}/>
   <AssetModel id="animated-animals/fox" position={fox} rotation={[0,Math.PI/2,0]} scale={0.36} animation="Walk"/>
   <TinyTownCamera angle={cameraAngle}/>
  </ThreeScene>
  {cameraAngle==="animated"?<TownHud/>:null}
 </AbsoluteFill>;
};
