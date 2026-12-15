import React,{useEffect,useMemo} from "react";
import {useFrame,useLoader} from "@react-three/fiber";
import {staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/addons/loaders/GLTFLoader.js";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import catalogueJson from "./catalogue.json";

type CatalogueAsset={
 id:string;
 pack:string;
 modelFile:string;
 category:string;
 animationNames:string[];
 pivotOffsetMeters:[number,number,number];
 facing:[number,number];
 facingSource:"skeleton"|"gltf-convention";
};
const catalogue=catalogueJson as unknown as Record<string,CatalogueAsset>;
export type AssetModelProps={
 id:string;
 position?:[number,number,number];
 /** Scene-space direction the asset's front should face. Required for animals, characters and vehicles. */
 heading?:[number,0,number];
 /** Euler rotation for non-directional props only. */
 rotation?:[number,number,number];
 scale?:number|[number,number,number];
 animation?:string;
};

/** Loads a catalogue GLTF/GLB, aligns its measured bounds to a ground-centred pivot, and resolves heading from catalogue facing metadata. */
export const AssetModel:React.FC<AssetModelProps>=({
 id,position=[0,0,0],heading,rotation=[0,0,0],scale=1,animation
})=>{
 const asset=catalogue[id];
 if(!asset) throw new Error("Unknown AssetModel id: "+id);
 const directional=["animal","character","vehicle"].includes(asset.category);
 if(directional&&!heading) throw new Error("Asset "+id+" is directional and requires heading=[x,0,z]; do not use hand-authored yaw angles.");
 if(directional&&(rotation[0]!==0||rotation[1]!==0||rotation[2]!==0)) throw new Error("Asset "+id+" is directional; use heading instead of rotation.");
 let yaw=rotation[1];
 if(heading){
  const headingLength=Math.hypot(heading[0],heading[2]);
  if(headingLength<1e-8) throw new Error("Asset "+id+" received a zero horizontal heading.");
  const targetYaw=Math.atan2(heading[0],heading[2]);
  const facingYaw=Math.atan2(asset.facing[0],asset.facing[1]);
  yaw=targetYaw-facingYaw;
 }
 const resolvedRotation:[number,number,number]=[rotation[0],yaw,rotation[2]];
 const url=staticFile("assets/"+asset.pack+"/"+asset.modelFile);
 const gltf=useLoader(GLTFLoader,url) as GLTF;
 const object=useMemo(()=>clone(gltf.scene),[gltf.scene]);
 const mixer=useMemo(()=>{
  if(!animation) return null;
  const clip=gltf.animations.find(candidate=>candidate.name===animation);
  if(!clip) throw new Error("Asset "+id+" has no animation named \""+animation+"\". Available: "+gltf.animations.map(item=>item.name).join(", "));
  const next=new THREE.AnimationMixer(object);
  next.clipAction(clip).play();
  return next;
 },[animation,gltf.animations,id,object]);
 const frame=useCurrentFrame();
 const {fps}=useVideoConfig();
 useFrame(()=>{if(mixer)mixer.setTime(frame/fps);});
 useEffect(()=>()=>{mixer?.stopAllAction();},[mixer]);
 return <group position={position} rotation={resolvedRotation} scale={scale}>
  <group position={asset.pivotOffsetMeters}><primitive object={object}/></group>
 </group>;
};
