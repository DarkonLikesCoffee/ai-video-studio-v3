import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {DEFAULT_FOREST_CONFIG} from "./forest-config";
import {generateForestWorld} from "./forest-world";
import {buildForestAssetPlacements} from "./forest-asset-placement";
import {ForestAssetBatch} from "./ForestAssetBatch";

const config=DEFAULT_FOREST_CONFIG;
const world=generateForestWorld(config);
const assetBatches=buildForestAssetPlacements(world,config);
const canopyPoints=world.placements.filter(point=>point.layer==="canopy");
const groundPoints=world.placements.filter(point=>point.layer==="understory");
const groundInspectionScore=(candidate:{x:number;z:number})=>{
  let nearbyGround=0,nearestTree=Infinity;
  for(const point of groundPoints){const dx=point.x-candidate.x,dz=point.z-candidate.z;if(dx*dx+dz*dz<25)nearbyGround++;}
  for(const tree of canopyPoints){const dx=tree.x-candidate.x,dz=tree.z-candidate.z;nearestTree=Math.min(nearestTree,Math.hypot(dx,dz));}
  return nearbyGround+Math.min(nearestTree,6)*1.15;
};
const groundFocusPoint=groundPoints.length>0?groundPoints.reduce((best,point)=>groundInspectionScore(point)>groundInspectionScore(best)?point:best):{x:0,z:0};
const groundFocus:[number,number,number]=[groundFocusPoint.x,world.heightAt(groundFocusPoint.x,groundFocusPoint.z)+.04,groundFocusPoint.z];
const counts={
  trees:canopyPoints.length,
  understory:groundPoints.length,
  grass:assetBatches.filter(batch=>batch.id.includes("grass-")).reduce((sum,batch)=>sum+batch.instances.length,0),
  rocks:assetBatches.filter(batch=>batch.id.includes("rock-")||batch.id.includes("pebble-")).reduce((sum,batch)=>sum+batch.instances.length,0),
};

const Ground:React.FC=()=>{
 const settings=config.presentation.ground;
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(settings.size[0],settings.size[1],settings.segments[0],settings.segments[1]);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const clearing=new THREE.Color(settings.clearingColor),woodland=new THREE.Color(settings.woodlandColor);
  const deep=new THREE.Color(settings.deepWoodlandColor),soil=new THREE.Color(settings.soilColor);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=world.heightAt(x,z);p.setY(i,y);
   const density=world.densityAt(x,z);
   const c=clearing.clone().lerp(woodland,THREE.MathUtils.smoothstep(density,settings.woodlandBlendRange[0],settings.woodlandBlendRange[1]));
   c.lerp(deep,THREE.MathUtils.smoothstep(density,settings.deepBlendRange[0],settings.deepBlendRange[1])*settings.deepBlendStrength);
   const soilNoise=settings.soilWaves.reduce((sum,wave)=>{
    const angle=x*(wave.xFrequency??0)+z*wave.zFrequency+(wave.phase??0);
    return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
   },0);
   const soilAmount=THREE.MathUtils.clamp(soilNoise*settings.soilVariationScale+settings.soilVariationOffset,0,settings.soilVariationMax);
   c.lerp(soil,soilAmount);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const Path:React.FC=()=>{
 const settings=config.world.path;
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=settings.segments;i++){
   const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
   const center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z);
   const wobble=settings.edgeWaves.reduce((sum,wave)=>{
    const angle=z*wave.frequency+wave.phase;
    return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
   },0);
   const left=center-half+wobble,right=center+half+wobble;
   vertices.push(left,world.heightAt(left,z)+settings.surfaceOffset,z,right,world.heightAt(right,z)+settings.surfaceOffset,z);
   if(i<settings.segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry}><meshStandardMaterial color={config.presentation.path.color} roughness={1} side={THREE.DoubleSide}/></mesh>;
};
const Forest:React.FC=()=>{
 const frame=useCurrentFrame();
 const diagnosticFrame=config.presentation.camera.views.findIndex(view=>view.groundFocus);
 const treeModelIds=new Set([...config.placement.assets.deciduousModels,...config.placement.assets.coniferModels]);
 const batches=frame===diagnosticFrame?assetBatches.filter(batch=>!treeModelIds.has(batch.id)):assetBatches;
 return <>{batches.map(batch=><ForestAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}</>;
};
const VIEWS=config.presentation.camera.views;
const Camera:React.FC=()=>{
 const {camera}=useThree(),frame=useCurrentFrame(),view=VIEWS[Math.min(frame,VIEWS.length-1)]!;
 const offset=view.groundViewOffset??[0,0,0];
 const position:[number,number,number]=view.groundFocus
  ?[groundFocus[0]+offset[0],groundFocus[1]+offset[1],groundFocus[2]+offset[2]]
  :view.position;
 const target=view.groundFocus?groundFocus:view.target;
 camera.position.set(...position);camera.up.set(0,1,0);if(view.top)camera.up.set(0,0,-1);
 camera.lookAt(...target);if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>{
 const atmosphere=config.presentation.atmosphere,lighting=config.presentation.lighting,camera=config.presentation.camera;
 return <ThreeCanvas width={1920} height={1080} camera={{position:camera.initialPosition,fov:camera.initialFov,near:camera.near,far:camera.far}}>
  <color attach="background" args={[atmosphere.background]}/>
  <fog attach="fog" args={[atmosphere.fogColor,atmosphere.fogNear,atmosphere.fogFar]}/>
  <hemisphereLight args={[lighting.hemisphereSky,lighting.hemisphereGround,lighting.hemisphereIntensity]}/>
  <ambientLight intensity={lighting.ambientIntensity}/>
  <directionalLight position={lighting.keyPosition} intensity={lighting.keyIntensity} color={lighting.keyColor} castShadow/>
  <directionalLight position={lighting.fillPosition} intensity={lighting.fillIntensity} color={lighting.fillColor}/>
  <Ground/><Path/><Forest/><Camera/>
 </ThreeCanvas>;
};
export const ForestEnvironmentV1:React.FC=()=>{
 const frame=useCurrentFrame();
 const atmosphere=config.presentation.atmosphere;
 return <AbsoluteFill style={{background:atmosphere.background}}>
  <Scene/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>
   FOREST ENVIRONMENT · {VIEWS[Math.min(frame,VIEWS.length-1)]!.name}
  </div>
  <div style={{position:"absolute",bottom:22,left:28,color:"#fff",font:"600 15px Arial",textShadow:"0 2px 6px #15251c"}}>
   {counts.trees} TREES · {counts.understory} GROUND ASSETS · {counts.grass} GRASS · {counts.rocks} ROCKS / PEBBLES
  </div>
 </AbsoluteFill>;
};
