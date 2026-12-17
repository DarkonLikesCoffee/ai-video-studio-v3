import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {DEFAULT_FOREST_CONFIG,type ForestConfig} from "./forest-config";
import {FOREST_CONFIG_PRESETS} from "./forest-presets";
import {generateForestWorld,type ForestWorld} from "./forest-world";
import {buildForestAssetPlacements,type ForestAssetBatchData} from "./forest-asset-placement";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch";
import catalogueJson from "../../shared/assets/catalogue.json";
import assetManifest from "./assets.json";
import {assertForestConfigValid} from "./forest-config-validation";
import {WaterSurface} from "../../shared/three/environment/WaterSurface.tsx";

type PreparedForest={
  world:ForestWorld;
  assetBatches:ForestAssetBatchData[];
  groundFocus:[number,number,number];
  counts:{trees:number;understory:number;grass:number;rocks:number};
};
const catalogueIds=new Set(Object.keys(catalogueJson));
const compositionAssetIds=new Set(assetManifest.assets);
const prepareForest=(config:ForestConfig):PreparedForest=>{
  assertForestConfigValid(config,{catalogueIds,compositionAssetIds});
  const world=generateForestWorld(config);
  const assetBatches=buildForestAssetPlacements(world,config);
  const canopyPoints=world.placements.filter(point=>point.layer==="canopy");
  const groundPoints=world.placements.filter(point=>point.layer==="understory");
  const score=(candidate:{x:number;z:number})=>{
    let nearbyGround=0,nearestTree=Infinity;
    for(const point of groundPoints){const dx=point.x-candidate.x,dz=point.z-candidate.z;if(dx*dx+dz*dz<25)nearbyGround++;}
    for(const tree of canopyPoints){const dx=tree.x-candidate.x,dz=tree.z-candidate.z;nearestTree=Math.min(nearestTree,Math.hypot(dx,dz));}
    return nearbyGround+Math.min(nearestTree,6)*1.15;
  };
  const focus=groundPoints.length
    ?groundPoints.reduce((best,point)=>score(point)>score(best)?point:best)
    :{x:0,z:0};
  return {
    world,
    assetBatches,
    groundFocus:[focus.x,world.heightAt(focus.x,focus.z)+.04,focus.z],
    counts:{
      trees:canopyPoints.length,
      understory:groundPoints.length,
      grass:assetBatches.filter(batch=>batch.id.includes("grass-")).reduce((sum,batch)=>sum+batch.instances.length,0),
      rocks:assetBatches.filter(batch=>batch.id.includes("rock-")||batch.id.includes("pebble-")).reduce((sum,batch)=>sum+batch.instances.length,0),
    },
  };
};

const Ground:React.FC<{config:ForestConfig;world:ForestWorld}> = ({config,world})=>{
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
 },[settings,world]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

const Path:React.FC<{config:ForestConfig;world:ForestWorld}> = ({config,world})=>{
 const settings=config.world.corridor;
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=settings.segments;i++){
   const z=settings.startZ+i*(settings.endZ-settings.startZ)/settings.segments;
   const center=world.pathCenterAt(z),half=world.pathHalfWidthAt(z);
   const wobble=world.pathEdgeOffsetAt(z);
   const left=center-half+wobble,right=center+half+wobble;
   vertices.push(left,world.heightAt(left,z)+settings.surfaceOffset,z,right,world.heightAt(right,z)+settings.surfaceOffset,z);
   if(i<settings.segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[settings,world]);
 return <mesh geometry={geometry}><meshStandardMaterial color={config.presentation.path.color} roughness={1} side={THREE.DoubleSide}/></mesh>;
};

const Forest:React.FC<{config:ForestConfig;prepared:PreparedForest;hideTrees:boolean}> = ({config,prepared,hideTrees})=>{
 const treeModelIds=new Set([...config.assets.deciduousModels,...config.assets.coniferModels]);
 const paletteTintedTreeIds=new Set(config.assets.deciduousModels);
 const batches=hideTrees?prepared.assetBatches.filter(batch=>!treeModelIds.has(batch.id)):prepared.assetBatches;
 return <>{batches.map(batch=><EnvironmentAssetBatch
   key={batch.id}
   id={batch.id}
   instances={batch.instances}
   tintFoliage={paletteTintedTreeIds.has(batch.id)}
 />)}</>;
};

const Camera:React.FC<{config:ForestConfig;prepared:PreparedForest;viewIndex:number}> = ({config,prepared,viewIndex})=>{
 const {camera}=useThree();
 const views=config.presentation.camera.views;
 const view=views[Math.min(viewIndex,views.length-1)]!;
 const offset=view.groundViewOffset??[0,0,0];
 const position:[number,number,number]=view.groundFocus
  ?[prepared.groundFocus[0]+offset[0],prepared.groundFocus[1]+offset[1],prepared.groundFocus[2]+offset[2]]
  :view.position;
 const target:[number,number,number]=view.groundFocus?prepared.groundFocus:[view.target[0],view.target[1]+(prepared.world.heightAt(view.target[0],view.target[2])-prepared.world.baseHeightAt(view.target[0],view.target[2])),view.target[2]];
 camera.position.set(...position);camera.up.set(0,1,0);if(view.top)camera.up.set(0,0,-1);
 camera.lookAt(...target);if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};

const ForestScene:React.FC<{config:ForestConfig;prepared:PreparedForest;viewIndex:number}> = ({config,prepared,viewIndex})=>{
 const atmosphere=config.presentation.atmosphere,lighting=config.presentation.lighting,camera=config.presentation.camera;
 const view= camera.views[Math.min(viewIndex,camera.views.length-1)]!;
 return <ThreeCanvas width={1920} height={1080} camera={{position:camera.initialPosition,fov:camera.initialFov,near:camera.near,far:camera.far}}>
  <color attach="background" args={[atmosphere.background]}/>
  <fog attach="fog" args={[atmosphere.fogColor,atmosphere.fogNear,atmosphere.fogFar]}/>
  <hemisphereLight args={[lighting.hemisphereSky,lighting.hemisphereGround,lighting.hemisphereIntensity]}/>
  <ambientLight intensity={lighting.ambientIntensity}/>
  <directionalLight position={lighting.keyPosition} intensity={lighting.keyIntensity} color={lighting.keyColor} castShadow/>
  <directionalLight position={lighting.fillPosition} intensity={lighting.fillIntensity} color={lighting.fillColor}/>
  <Ground config={config} world={prepared.world}/>
  <Path config={config} world={prepared.world}/>
  <Forest config={config} prepared={prepared} hideTrees={Boolean(view.groundFocus)}/>
  {config.water?.bodies.map(body=><WaterSurface key={body.id} body={body} color="#347c84" roughness={.25} metalness={.1} opacity={1} shorelineSegments={2}/>)}
  <Camera config={config} prepared={prepared} viewIndex={viewIndex}/>
 </ThreeCanvas>;
};

const Counts:React.FC<{counts:PreparedForest["counts"]}> = ({counts})=><div style={{position:"absolute",bottom:22,left:28,color:"#fff",font:"600 15px Arial",textShadow:"0 2px 6px #15251c"}}>
 {counts.trees} TREES · {counts.understory} GROUND ASSETS · {counts.grass} GRASS · {counts.rocks} ROCKS / PEBBLES
</div>;

export const ForestEnvironmentWithConfig:React.FC<{config:ForestConfig;title:string}> = ({config,title})=>{
 const prepared=useMemo(()=>prepareForest(config),[config]);
 const frame=useCurrentFrame(),views=config.presentation.camera.views;
 const viewIndex=Math.min(frame,views.length-1);
 const atmosphere=config.presentation.atmosphere;
 return <AbsoluteFill style={{background:atmosphere.background}}>
  <ForestScene config={config} prepared={prepared} viewIndex={viewIndex}/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>
   {title} · {views[viewIndex]!.name}
  </div>
  <Counts counts={prepared.counts}/>
 </AbsoluteFill>;
};

export const ForestEnvironmentV1:React.FC=()=>(
 <ForestEnvironmentWithConfig config={DEFAULT_FOREST_CONFIG} title="FOREST ENVIRONMENT"/>
);

/** Three-frame A/B/C comparison: one unchanged camera view, three different configs. */
export const ForestConfigurationShowcase:React.FC=()=>{
 const preparedPresets=useMemo(()=>FOREST_CONFIG_PRESETS.map(preset=>({...preset,prepared:prepareForest(preset.config)})),[]);
 const frame=useCurrentFrame();
 const index=Math.min(frame,preparedPresets.length-1);
 const preset=preparedPresets[index]!;
 const atmosphere=preset.config.presentation.atmosphere;
 // Use the same wide camera angle for all presets so only configuration changes.
 const wideViewIndex=Math.max(0,preset.config.presentation.camera.views.findIndex(view=>view.name==="WIDE FOREST VIEW"));
 return <AbsoluteFill style={{background:atmosphere.background}}>
  <ForestScene config={preset.config} prepared={preset.prepared} viewIndex={wideViewIndex}/>
  <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 22px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>
   CONFIG TEST · {preset.name}
  </div>
  <Counts counts={preset.prepared.counts}/>
 </AbsoluteFill>;
};
