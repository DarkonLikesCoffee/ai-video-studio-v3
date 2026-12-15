import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import catalogueJson from "../../shared/assets/catalogue.json";
import assetManifest from "./assets.json";
import {assertForestConfigValid} from "../forest-environment-v1/forest-config-validation";
import {generateForestWorld,type ForestWorld} from "../forest-environment-v1/forest-world";
import {buildForestAssetPlacements,type ForestAssetBatchData} from "../forest-environment-v1/forest-asset-placement";
import {ForestAssetBatch} from "../forest-environment-v1/ForestAssetBatch";
import {DESERT_CONFIG} from "./desert-config";

type PreparedDesert={world:ForestWorld;batches:ForestAssetBatchData[];rocks:number};
const catalogueIds=new Set(Object.keys(catalogueJson));
const manifestIds=new Set(assetManifest.assets);

const prepareDesert=():PreparedDesert=>{
  assertForestConfigValid(DESERT_CONFIG,{catalogueIds,compositionAssetIds:manifestIds});
  const world=generateForestWorld(DESERT_CONFIG);
  const batches=buildForestAssetPlacements(world,DESERT_CONFIG);
  return {
    world,
    batches,
    rocks:batches.reduce((total,batch)=>total+batch.instances.length,0),
  };
};

const DuneGround:React.FC<{world:ForestWorld}> = ({world})=>{
  const settings=DESERT_CONFIG.presentation.ground;
  const geometry=useMemo(()=>{
    const mesh=new THREE.PlaneGeometry(settings.size[0],settings.size[1],settings.segments[0],settings.segments[1]);
    mesh.rotateX(-Math.PI/2);
    const positions=mesh.attributes.position as THREE.BufferAttribute;
    const colors:number[]=[];
    const sand=new THREE.Color(settings.clearingColor);
    const rocky=new THREE.Color(settings.woodlandColor);
    const darkRock=new THREE.Color(settings.deepWoodlandColor);
    const soil=new THREE.Color(settings.soilColor);
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),z=positions.getZ(i);
      positions.setY(i,world.heightAt(x,z));
      const density=world.densityAt(x,z);
      const color=sand.clone().lerp(rocky,THREE.MathUtils.smoothstep(density,settings.woodlandBlendRange[0],settings.woodlandBlendRange[1]));
      color.lerp(darkRock,THREE.MathUtils.smoothstep(density,settings.deepBlendRange[0],settings.deepBlendRange[1])*settings.deepBlendStrength);
      const variation=settings.soilWaves.reduce((sum,wave)=>{
        const angle=x*(wave.xFrequency??0)+z*wave.zFrequency+(wave.phase??0);
        return sum+wave.amplitude*(wave.shape==="sin"?Math.sin(angle):Math.cos(angle));
      },0);
      const soilAmount=THREE.MathUtils.clamp(variation*settings.soilVariationScale+settings.soilVariationOffset,0,settings.soilVariationMax);
      color.lerp(soil,soilAmount);
      colors.push(color.r,color.g,color.b);
    }
    mesh.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  },[settings,world]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const DryWash:React.FC<{world:ForestWorld}> = ({world})=>{
  const settings=DESERT_CONFIG.world.path;
  const geometry=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[];
    for(let i=0;i<=settings.segments;i++){
      const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
      const center=world.pathCenterAt(z)+world.pathEdgeOffsetAt(z);
      const half=world.pathHalfWidthAt(z);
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
  return <mesh geometry={geometry}><meshStandardMaterial color={DESERT_CONFIG.presentation.path.color} roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const DesertCamera:React.FC=()=>{
  const {camera}=useThree();
  const view=DESERT_CONFIG.presentation.camera.views[0]!;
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

const DesertAssets:React.FC<{batches:ForestAssetBatchData[]}> = ({batches})=>
  <>{batches.map(batch=><ForestAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}</>;

export const DesertEnvironmentV1:React.FC=()=>{
  const prepared=useMemo(prepareDesert,[]);
  const atmosphere=DESERT_CONFIG.presentation.atmosphere;
  return <AbsoluteFill style={{background:atmosphere.background}}>
    <ThreeCanvas width={1920} height={1080} camera={{
      position:DESERT_CONFIG.presentation.camera.initialPosition,
      fov:DESERT_CONFIG.presentation.camera.initialFov,
      near:DESERT_CONFIG.presentation.camera.near,
      far:DESERT_CONFIG.presentation.camera.far,
    }}>
      <color attach="background" args={[atmosphere.background]}/>
      <fog attach="fog" args={[atmosphere.fogColor,atmosphere.fogNear,atmosphere.fogFar]}/>
      <hemisphereLight args={[
        DESERT_CONFIG.presentation.lighting.hemisphereSky,
        DESERT_CONFIG.presentation.lighting.hemisphereGround,
        DESERT_CONFIG.presentation.lighting.hemisphereIntensity,
      ]}/>
      <ambientLight intensity={DESERT_CONFIG.presentation.lighting.ambientIntensity}/>
      <directionalLight
        position={DESERT_CONFIG.presentation.lighting.keyPosition}
        intensity={DESERT_CONFIG.presentation.lighting.keyIntensity}
        color={DESERT_CONFIG.presentation.lighting.keyColor}
        castShadow
      />
      <directionalLight
        position={DESERT_CONFIG.presentation.lighting.fillPosition}
        intensity={DESERT_CONFIG.presentation.lighting.fillIntensity}
        color={DESERT_CONFIG.presentation.lighting.fillColor}
      />
      <DuneGround world={prepared.world}/>
      <DryWash world={prepared.world}/>
      <DesertAssets batches={prepared.batches}/>
      <DesertCamera/>
    </ThreeCanvas>
    <div style={{
      position:"absolute",top:22,left:28,color:"#fff",
      font:"700 22px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #594226",
    }}>
      DESERT ENVIRONMENT · DUNES / ROCK PLACEMENT TEST
    </div>
    <div style={{
      position:"absolute",bottom:22,left:28,color:"#fff",
      font:"600 15px Arial",textShadow:"0 2px 6px #594226",
    }}>
      {prepared.rocks} ROCKS / PEBBLES · {prepared.world.placements.length} WORLD PLACEMENTS
    </div>
  </AbsoluteFill>;
};
