import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch";
import catalogueJson from "../../shared/assets/catalogue.json";
import {assertForestConfigValid} from "../forest-environment-v1/forest-config-validation";
import {generateForestWorld,type ForestWorld} from "../forest-environment-v1/forest-world";
import {buildForestAssetPlacements,type ForestAssetBatchData} from "../forest-environment-v1/forest-asset-placement";
import {JAPANESE_BAMBOO_FOREST_CONFIG} from "./japanese-bamboo-forest-config";
import type {ForestConfig} from "../forest-environment-v1/forest-config.ts";
import assetManifest from "./assets.json";

type PreparedBambooForest={world:ForestWorld;batches:ForestAssetBatchData[];canopyClusters:Array<{position:[number,number,number];rotation:number}>;insideCamera:{position:[number,number,number];target:[number,number,number]};counts:{bamboo:number;backgroundTrees:number;ground:number;canopyLeaves:number}};
const catalogueIds=new Set(Object.keys(catalogueJson));
const manifestIds=new Set(assetManifest.assets);
const prepare=(config:ForestConfig):PreparedBambooForest=>{
 assertForestConfigValid(config,{catalogueIds,compositionAssetIds:manifestIds});
 const world=generateForestWorld(config);
 const batches=buildForestAssetPlacements(world,config);
 const bambooIds=new Set(config.assets.deciduousModels);
 const backgroundIds=new Set(config.assets.coniferModels);
 const bambooBatches=batches.filter(batch=>bambooIds.has(batch.id));
 const bambooCount=bambooBatches.reduce((sum,batch)=>sum+batch.instances.length,0);
 const backgroundCount=batches.filter(batch=>backgroundIds.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);
 const groundCount=batches.filter(batch=>!bambooIds.has(batch.id)&&!backgroundIds.has(batch.id)).reduce((sum,batch)=>sum+batch.instances.length,0);

 // Derive overhead leaf clusters from existing tall bamboo placements; no new scatter pass.
 const canopyClusters=batches.filter(batch=>batch.id==="cube-world/bamboo").flatMap(batch=>
  batch.instances.map(stem=>({
   position:[stem.position[0],stem.position[1]+4.44*stem.scale-0.12,stem.position[2]] as [number,number,number],
   rotation:stem.rotation,
  }))
 );
 // Pick a deterministic camera position inside the grove, close to bamboo but outside stem collisions.
 const canopyPoints=world.placements.filter(point=>point.layer==="canopy");
 let best:{x:number;z:number;score:number}|undefined;
 for(let z=-62;z<=62;z+=4)for(let x=-82;x<=82;x+=4){
  if(world.isInsideCorridor(x,z,1.1))continue;
  let nearest=Infinity,nearby=0;
  for(const point of canopyPoints){
   const distance=Math.hypot(point.x-x,point.z-z);
   nearest=Math.min(nearest,distance);
   if(distance<10)nearby++;
  }
  if(nearest<2.8)continue;
  const score=nearby-Math.abs(nearest-3.8)*1.5;
  if(!best||score>best.score)best={x,z,score};
 }
 const cameraX=best?.x??-12,cameraZ=best?.z??8;
 const insideCamera={
  position:[cameraX,world.heightAt(cameraX,cameraZ)+3.5,cameraZ] as [number,number,number],
  target:[cameraX+3,world.heightAt(cameraX+3,cameraZ-18)+5,cameraZ-18] as [number,number,number],
 };
 return {
  world,batches,canopyClusters,insideCamera,
  counts:{bamboo:bambooCount,backgroundTrees:backgroundCount,ground:groundCount,canopyLeaves:canopyClusters.length*4},
 };
};

const Ground:React.FC<{config:ForestConfig;world:ForestWorld}>=({config,world})=>{
 const settings=config.presentation.ground;
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(settings.size[0],settings.size[1],settings.segments[0],settings.segments[1]);
  g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const clearing=new THREE.Color(settings.clearingColor),woodland=new THREE.Color(settings.woodlandColor);
  const deep=new THREE.Color(settings.deepWoodlandColor),soil=new THREE.Color(settings.soilColor);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=world.heightAt(x,z);p.setY(i,y);
   const density=world.densityAt(x,z);
   const c=clearing.clone().lerp(woodland,THREE.MathUtils.smoothstep(density,settings.woodlandBlendRange[0],settings.woodlandBlendRange[1]));
   c.lerp(deep,THREE.MathUtils.smoothstep(density,settings.deepBlendRange[0],settings.deepBlendRange[1])*settings.deepBlendStrength);
   const noise=settings.soilWaves.reduce((sum,wave)=>{
    const angle=x*(wave.xFrequency??0)+z*wave.zFrequency+(wave.phase??0);
    return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
   },0);
   const amount=THREE.MathUtils.clamp(noise*settings.soilVariationScale+settings.soilVariationOffset,0,settings.soilVariationMax);
   c.lerp(soil,amount);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[settings,world]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const Path:React.FC<{config:ForestConfig;world:ForestWorld}>=({config,world})=>{
 const settings=config.world.corridor;
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=settings.segments;i++){
   const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
   const center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z),edge=world.pathEdgeOffsetAt(z);
   const left=center-half+edge,right=center+half+edge;
   vertices.push(left,world.heightAt(left,z)+settings.surfaceOffset,z,right,world.heightAt(right,z)+settings.surfaceOffset,z);
   if(i<settings.segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[settings,world]);
 return <mesh geometry={geometry}><meshStandardMaterial color={config.presentation.path.color} roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const BambooCanopy:React.FC<{clusters:PreparedBambooForest["canopyClusters"]}>=({clusters})=>{
 const mesh=useMemo(()=>{
  const geometry=new THREE.SphereGeometry(1,10,6);
  const material=new THREE.MeshBasicMaterial({color:"#ffffff"});
  const leaves=new THREE.InstancedMesh(geometry,material,clusters.length*4);
  leaves.castShadow=false;leaves.receiveShadow=false;
  const position=new THREE.Vector3(),scale=new THREE.Vector3();
  const quaternion=new THREE.Quaternion(),euler=new THREE.Euler(),matrix=new THREE.Matrix4();
  const palette=["#648f4c","#78a65a","#83ad60","#557e42"].map(color=>new THREE.Color(color));
  let index=0;
  for(const cluster of clusters){
   for(let leaf=0;leaf<4;leaf++){
    const angle=cluster.rotation+leaf*Math.PI/2;
    position.set(cluster.position[0]+Math.cos(angle)*0.48,cluster.position[1]+(leaf%2)*0.1,cluster.position[2]+Math.sin(angle)*0.48);
    euler.set((leaf%2===0?0.12:-0.1),angle,(leaf%2===0?0.08:-0.08));quaternion.setFromEuler(euler);
    scale.set(1.05+(leaf%2)*0.18,0.24,0.48+(leaf%2)*0.08);
    matrix.compose(position,quaternion,scale);
    leaves.setMatrixAt(index,matrix);
    leaves.setColorAt(index,palette[(index+leaf)%palette.length]!);
    index++;
   }
  }
  leaves.instanceMatrix.needsUpdate=true;
  if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
  leaves.computeBoundingSphere();
  return leaves;
 },[clusters]);
 return <primitive object={mesh}/>;
};

const Scene:React.FC<{config:ForestConfig;prepared:PreparedBambooForest;viewIndex:number}>=({config,prepared,viewIndex})=>{
 const {camera}=useThree();
 const view=config.presentation.camera.views[Math.min(viewIndex,config.presentation.camera.views.length-1)]!;
 const cameraPosition=viewIndex===1?prepared.insideCamera.position:view.position;
 const cameraTarget=viewIndex===1?prepared.insideCamera.target:view.target;
 camera.position.set(...cameraPosition);
 camera.up.set(0,1,0);
 if(view.top)camera.up.set(0,0,-1);
 camera.lookAt(...cameraTarget);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();
 const lighting=config.presentation.lighting,atmosphere=config.presentation.atmosphere;
 return <group>
  <color attach="background" args={[atmosphere.background]}/>
  <fog attach="fog" args={[atmosphere.fogColor,atmosphere.fogNear,atmosphere.fogFar]}/>
  <hemisphereLight args={[lighting.hemisphereSky,lighting.hemisphereGround,lighting.hemisphereIntensity]}/>
  <ambientLight intensity={lighting.ambientIntensity}/>
  <directionalLight position={lighting.keyPosition} intensity={lighting.keyIntensity} color={lighting.keyColor} castShadow/>
  <directionalLight position={lighting.fillPosition} intensity={lighting.fillIntensity} color={lighting.fillColor}/>
  <Ground config={config} world={prepared.world}/>
  <Path config={config} world={prepared.world}/>
  {prepared.batches.map(batch=><EnvironmentAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}
  <BambooCanopy clusters={prepared.canopyClusters}/>
 </group>;
};

export const JapaneseBambooForest:React.FC=()=>{
 const config=JAPANESE_BAMBOO_FOREST_CONFIG;
 const prepared=useMemo(()=>prepare(config),[]);
 const frame=useCurrentFrame();
 const viewIndex=Math.min(frame,config.presentation.camera.views.length-1);
 const view=config.presentation.camera.views[viewIndex]!;
 const atmosphere=config.presentation.atmosphere;
 return <AbsoluteFill style={{background:atmosphere.background}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:config.presentation.camera.initialPosition,fov:config.presentation.camera.initialFov,near:config.presentation.camera.near,far:config.presentation.camera.far}}>
   <Scene config={config} prepared={prepared} viewIndex={viewIndex}/>
  </ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f5e9",font:"700 21px Arial",letterSpacing:2,textShadow:"0 2px 8px #1a2c20"}}>
   JAPANESE BAMBOO FOREST · {view.name}
  </div>
  <div style={{position:"absolute",bottom:22,left:30,color:"#f3f5e9",font:"600 14px Arial",textShadow:"0 2px 7px #1a2c20"}}>
   {prepared.counts.bamboo} BAMBOO · {prepared.counts.canopyLeaves} CANOPY CLUSTERS · {prepared.counts.backgroundTrees} BACKGROUND TREES · {prepared.counts.ground} GROUND ASSETS
  </div>
 </AbsoluteFill>;
};
