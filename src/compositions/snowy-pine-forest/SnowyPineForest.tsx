import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {generateForestWorld} from "../forest-environment-v1/forest-world";
import {buildForestAssetPlacements} from "../forest-environment-v1/forest-asset-placement";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch";
import {SNOWY_PINE_CONFIG} from "./snowy-pine-config";
import {validateForestConfig} from "../forest-environment-v1/forest-config-validation";
import catalogueJson from "../../shared/assets/catalogue.json";
import assetManifest from "./assets.json";

const catalogueIds=new Set(Object.keys(catalogueJson));
const manifestIds=new Set(assetManifest.assets);
const prepare=()=>{
  const errors=validateForestConfig(SNOWY_PINE_CONFIG,{catalogueIds,compositionAssetIds:manifestIds});
  if(errors.length) throw new Error("SnowyPineForest validation: "+errors.join(" | "));
  const world=generateForestWorld(SNOWY_PINE_CONFIG);
  const batches=buildForestAssetPlacements(world,SNOWY_PINE_CONFIG);
  return {world,batches,treeIds:new Set(SNOWY_PINE_CONFIG.assets.coniferModels)};
};
const SnowGround:React.FC<{world:ReturnType<typeof generateForestWorld>}> = ({world})=>{
  const settings=SNOWY_PINE_CONFIG.presentation.ground;
  const geometry=useMemo(()=>{
    const g=new THREE.PlaneGeometry(settings.size[0],settings.size[1],settings.segments[0],settings.segments[1]);
    g.rotateX(-Math.PI/2);
    const p=g.attributes.position as THREE.BufferAttribute;
    const colors:number[]=[];
    const snow=new THREE.Color("#e5edf0");
    const blueShade=new THREE.Color("#b5c8cf");
    const shadowSnow=new THREE.Color("#d0dce1");
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=world.heightAt(x,z);
      p.setY(i,y);
      const density=world.densityAt(x,z);
      const variation=THREE.MathUtils.clamp((density-.25)*.36,0,.24);
      const shade=blueShade.clone().lerp(shadowSnow,THREE.MathUtils.smoothstep(density,.3,.85));
      shade.lerp(snow,0.62+variation);
      const softDrift=(Math.sin(x*.075+z*.051)+Math.cos(z*.062-x*.044))*.018;
      shade.offsetHSL(0,0,softDrift);
      colors.push(shade.r,shade.g,shade.b);
    }
    g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  },[settings,world]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const SnowPath:React.FC<{world:ReturnType<typeof generateForestWorld>}> = ({world})=>{
  const settings=SNOWY_PINE_CONFIG.world.corridor;
  const geometry=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[];
    for(let i=0;i<=settings.segments;i++){
      const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
      const center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z),edge=world.pathEdgeOffsetAt(z);
      const left=center-half+edge,right=center+half+edge;
      vertices.push(left,world.heightAt(left,z)+settings.surfaceOffset,z,right,world.heightAt(right,z)+settings.surfaceOffset,z);
      if(i<settings.segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
  },[settings,world]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#c5d2d6" roughness={1} side={THREE.DoubleSide}/></mesh>;
};
const WinterCamera:React.FC=()=>{
  const {camera}=useThree();
  const view=SNOWY_PINE_CONFIG.presentation.camera.views[0]!;
  camera.position.set(...view.position);camera.up.set(0,1,0);camera.lookAt(...view.target);
  if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
  camera.updateMatrixWorld();return null;
};
const Snowfall:React.FC=()=>{
  const count=240;
  const geometry=useMemo(()=>{
    const positions:number[]=[];
    for(let i=0;i<count;i++){
      const x=Math.sin(i*127.1)*34;
      const y=2+((i*37.7)%27);
      const z=-55+((i*19.3)%82);
      positions.push(x,y,z);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    return g;
  },[]);
  return <points geometry={geometry}><pointsMaterial color="#f7fbff" size={0.075} transparent opacity={0.82}/></points>;
};
const Scene:React.FC<{data:ReturnType<typeof prepare>}> = ({data})=>{
  const a=SNOWY_PINE_CONFIG.presentation.atmosphere,l=SNOWY_PINE_CONFIG.presentation.lighting,c=SNOWY_PINE_CONFIG.presentation.camera;
  return <ThreeCanvas width={1920} height={1080} camera={{position:c.initialPosition,fov:c.initialFov,near:c.near,far:c.far}}>
    <color attach="background" args={[a.background]}/>
    <fog attach="fog" args={[a.fogColor,a.fogNear,a.fogFar]}/>
    <hemisphereLight args={[l.hemisphereSky,l.hemisphereGround,l.hemisphereIntensity]}/>
    <ambientLight intensity={l.ambientIntensity}/>
    <directionalLight position={l.keyPosition} intensity={l.keyIntensity} color={l.keyColor} castShadow/>
    <directionalLight position={l.fillPosition} intensity={l.fillIntensity} color={l.fillColor}/>
    <SnowGround world={data.world}/><SnowPath world={data.world}/>
    {data.batches.map(batch=><EnvironmentAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}
    <Snowfall/><WinterCamera/>
  </ThreeCanvas>;
};
export const SnowyPineForest:React.FC=()=>{
  const data=useMemo(prepare,[]);
  const treeCount=data.batches.filter(b=>data.treeIds.has(b.id)).reduce((sum,b)=>sum+b.instances.length,0);
  const groundCount=data.batches.reduce((sum,b)=>sum+b.instances.length,0)-treeCount;
  return <AbsoluteFill style={{background:SNOWY_PINE_CONFIG.presentation.atmosphere.background}}>
    <Scene data={data}/>
    <div style={{position:"absolute",top:24,left:30,color:"#f8fbfd",font:"700 22px Arial",letterSpacing:1.5,textShadow:"0 2px 8px #2b414c"}}>
      SNOWY PINE FOREST · WINTER ENVIRONMENT
    </div>
    <div style={{position:"absolute",bottom:24,left:30,color:"#f8fbfd",font:"600 16px Arial",textShadow:"0 2px 8px #2b414c"}}>
      {treeCount} PINE TREES · {groundCount} FOREST FLOOR MODELS · SHARED SCATTER LAYER
    </div>
  </AbsoluteFill>;
};
