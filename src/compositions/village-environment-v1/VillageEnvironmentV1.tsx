import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import catalogueJson from "../../shared/assets/catalogue.json";
import assetManifest from "./assets.json";
import type {EnvironmentAssetBatchData} from "../../shared/world/environment-asset-types";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch";
import {VILLAGE_CONFIG} from "./village-config";
import {generateVillageWorld,type VillageWorld} from "./village-world";
import {buildVillageAssetPlacements} from "./village-asset-placement";
import {assertVillageConfigValid} from "./village-config-validation";

type PreparedVillage={world:VillageWorld;batches:EnvironmentAssetBatchData[];lots:number;instances:number};
const catalogueIds=new Set(Object.keys(catalogueJson));
const manifestIds=new Set(assetManifest.assets);

const prepareVillage=():PreparedVillage=>{
  assertVillageConfigValid(VILLAGE_CONFIG,{catalogueIds,compositionAssetIds:manifestIds});
  const world=generateVillageWorld(VILLAGE_CONFIG);
  const batches=buildVillageAssetPlacements(world,VILLAGE_CONFIG);
  return {world,batches,lots:world.lots.length,instances:batches.reduce((sum,batch)=>sum+batch.instances.length,0)};
};

const VillageGround:React.FC<{world:VillageWorld}>=({world})=>{
  const settings=VILLAGE_CONFIG.presentation.ground;
  const geometry=useMemo(()=>{
    const mesh=new THREE.PlaneGeometry(settings.size[0],settings.size[1],settings.segments[0],settings.segments[1]);
    mesh.rotateX(-Math.PI/2);
    const positions=mesh.attributes.position as THREE.BufferAttribute;
    const colors:number[]=[];
    const field=new THREE.Color(settings.fieldColor);
    const lowland=new THREE.Color(settings.lowlandColor);
    const plaza=new THREE.Color(settings.plazaColor);
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),z=positions.getZ(i);
      positions.setY(i,world.heightAt(x,z));
      const density=world.densityAt(x,z);
      const color=field.clone().lerp(lowland,THREE.MathUtils.smoothstep(density,0.16,0.58));
      color.lerp(plaza,1-THREE.MathUtils.smoothstep(density,0.04,0.22)*0.28);
      colors.push(color.r,color.g,color.b);
    }
    mesh.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  },[settings,world]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const VillageStreet:React.FC<{world:VillageWorld}>=({world})=>{
  const settings=VILLAGE_CONFIG.world.corridor;
  const geometry=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[];
    for(let i=0;i<=settings.segments;i++){
      const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
      const center=world.corridorCenterAt(z)+world.corridorEdgeOffsetAt(z);
      const half=world.corridorHalfWidthAt(z);
      const left=center-half,right=center+half;
      vertices.push(left,world.heightAt(left,z)+settings.surfaceOffset,z);
      vertices.push(right,world.heightAt(right,z)+settings.surfaceOffset,z);
      if(i<settings.segments){
        const a=i*2,b=a+1,c=a+2,d=a+3;
        indices.push(a,c,b,b,c,d);
      }
    }
    const mesh=new THREE.BufferGeometry();
    mesh.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  },[settings,world]);
  return <mesh geometry={geometry}><meshStandardMaterial color={VILLAGE_CONFIG.presentation.street.color} roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const VillageCamera:React.FC=()=>{
  const {camera}=useThree();
  const view=VILLAGE_CONFIG.presentation.camera;
  camera.position.set(...view.position);
  camera.up.set(0,1,0);
  camera.lookAt(...view.target);
  if(camera instanceof THREE.PerspectiveCamera){
    camera.fov=view.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

const VillageAssets:React.FC<{batches:EnvironmentAssetBatchData[]}>=({batches})=>
  <>{batches.map(batch=><EnvironmentAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}</>;

export const VillageEnvironmentV1:React.FC=()=>{
  const prepared=useMemo(prepareVillage,[]);
  const atmosphere=VILLAGE_CONFIG.presentation.atmosphere;
  return <AbsoluteFill style={{background:atmosphere.background}}>
    <ThreeCanvas width={1920} height={1080} camera={{
      position:VILLAGE_CONFIG.presentation.camera.initialPosition,
      fov:VILLAGE_CONFIG.presentation.camera.initialFov,
      near:VILLAGE_CONFIG.presentation.camera.near,
      far:VILLAGE_CONFIG.presentation.camera.far,
    }}>
      <color attach="background" args={[atmosphere.background]}/>
      <fog attach="fog" args={[atmosphere.fogColor,atmosphere.fogNear,atmosphere.fogFar]}/>
      <hemisphereLight args={[
        VILLAGE_CONFIG.presentation.lighting.hemisphereSky,
        VILLAGE_CONFIG.presentation.lighting.hemisphereGround,
        VILLAGE_CONFIG.presentation.lighting.hemisphereIntensity,
      ]}/>
      <ambientLight intensity={VILLAGE_CONFIG.presentation.lighting.ambientIntensity}/>
      <directionalLight
        position={VILLAGE_CONFIG.presentation.lighting.keyPosition}
        intensity={VILLAGE_CONFIG.presentation.lighting.keyIntensity}
        color={VILLAGE_CONFIG.presentation.lighting.keyColor}
        castShadow
      />
      <directionalLight
        position={VILLAGE_CONFIG.presentation.lighting.fillPosition}
        intensity={VILLAGE_CONFIG.presentation.lighting.fillIntensity}
        color={VILLAGE_CONFIG.presentation.lighting.fillColor}
      />
      <VillageGround world={prepared.world}/>
      <VillageStreet world={prepared.world}/>
      <VillageAssets batches={prepared.batches}/>
      <VillageCamera/>
    </ThreeCanvas>
    <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 22px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #4b3b2b"}}>
      VILLAGE ENVIRONMENT · MODULAR BUILDING PLACEMENT TEST
    </div>
    <div style={{position:"absolute",bottom:22,left:28,color:"#fff",font:"600 15px Arial",textShadow:"0 2px 6px #4b3b2b"}}>
      {prepared.lots} HOUSE LOTS · {prepared.instances} MODEL INSTANCES · SHARED TERRAIN / STREET FIELDS
    </div>
  </AbsoluteFill>;
};
