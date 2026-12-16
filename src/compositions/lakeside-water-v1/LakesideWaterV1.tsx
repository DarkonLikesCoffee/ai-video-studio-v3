import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {createWaterWorldFields,createWaterTerrainHeightAt} from "../../shared/world/water-world.ts";
import {scatterLayer} from "../../shared/world/scatter.ts";
import {WaterSurface} from "../../shared/three/environment/WaterSurface.tsx";
import {LAKESIDE_WATER_CONFIG} from "./lakeside-water-system.ts";

const WORLD_CONFIG={
 bounds:{minX:-48,maxX:48,minZ:-42,maxZ:42},
 terrain:{
  ridges:[{amplitude:2.2,centerX:-30,zSlope:.04,widthSquared:100},{amplitude:2.7,centerX:31,zSlope:-.03,widthSquared:125}],
  hills:[{strength:3.2,centerX:-30,centerZ:-21,spreadX:17,spreadZ:15},{strength:3.8,centerX:32,centerZ:21,spreadX:18,spreadZ:16},{strength:2.4,centerX:-32,centerZ:25,spreadX:16,spreadZ:14}],
  depressions:[{strength:1.4,centerX:0,centerZ:0,spreadX:25,spreadZ:19}],
  rollingWaves:[{amplitude:.45,xFrequency:.04,zFrequency:.07,shape:"sin" as const},{amplitude:.32,xFrequency:-.06,zFrequency:.035,shape:"cos" as const}],
  detailWaves:[{amplitude:.08,xFrequency:.2,zFrequency:.17,shape:"sin" as const}],
 },
 density:{base:.5,waves:[],clusters:[],clearings:[],min:.1,max:.9},
 corridor:{startZ:-42,endZ:42,segments:80,centerOffset:0,centerWaves:[],halfWidthBase:1,widthWaves:[],edgeWaves:[],surfaceOffset:.05},
};
const fields=createEnvironmentWorldFields(WORLD_CONFIG);
const body=LAKESIDE_WATER_CONFIG.bodies[0]!;
const water=createWaterWorldFields(LAKESIDE_WATER_CONFIG);
const terrainHeight=createWaterTerrainHeightAt(water,(x,z)=>fields.heightAt(x,z),4.5);
const trees=scatterLayer(fields,{
 count:78,attempts:8000,seed:7712,cellSize:2.5,neighbourCells:3,
 minimumSpacing:3.3,densityAcceptance:{mode:"fixed",probability:.94},
 corridorClearance:0,heightOffset:0,placementRadius:1.1,
 excludeAt:(x,z)=>water.signedShoreDistanceAt(x,z)>-4.5,
});
const reeds=scatterLayer(fields,{
 count:190,attempts:18000,seed:1942,cellSize:.65,neighbourCells:2,
 minimumSpacing:.72,densityAcceptance:{mode:"fixed",probability:1},
 corridorClearance:0,heightOffset:0,placementRadius:.18,
 excludeAt:(x,z)=>{const d=water.signedShoreDistanceAt(x,z);return !(d<-.35&&d>-3.5);},
});
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};

const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(96,84,220,192);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color("#40563f"),high=new THREE.Color("#697c53");
  const moss=new THREE.Color("#82836a"),soil=new THREE.Color("#685441"),silt=new THREE.Color("#89775b");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
   const d=water.signedShoreDistanceAt(x,z),density=fields.densityAt(x,z);
   const variation=.5+.5*Math.sin(x*.13+Math.sin(z*.09)*1.8)*Math.cos(z*.12-x*.03);
   const c=low.clone().lerp(high,smooth(.2,.8,density));
   c.lerp(moss,smooth(.25,.95,variation)*.22);
   c.lerp(soil,smooth(-3,-.2,d)*.48);
   c.lerp(silt,smooth(-.3,1.8,d)*.28);
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>;
};

const Vegetation:React.FC=()=>{
 const instances=useMemo(()=>{
  const trunkGeometry=new THREE.CylinderGeometry(.13,.22,2.3,7);
  const lowerCrownGeometry=new THREE.ConeGeometry(1.05,3.0,8);
  const upperCrownGeometry=new THREE.ConeGeometry(.78,2.55,8);
  const reedGeometry=new THREE.CylinderGeometry(.025,.055,1,5);
  const trunkMaterial=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:1});
  const crownMaterial=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:1});
  const reedMaterial=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.9});
  const trunks=new THREE.InstancedMesh(trunkGeometry,trunkMaterial,trees.length);
  const lowerCrowns=new THREE.InstancedMesh(lowerCrownGeometry,crownMaterial,trees.length);
  const upperCrowns=new THREE.InstancedMesh(upperCrownGeometry,crownMaterial,trees.length);
  const reedStems=new THREE.InstancedMesh(reedGeometry,reedMaterial,reeds.length*3);
  const dummy=new THREE.Object3D();
  trees.forEach((p,i)=>{
   const ground=terrainHeight(p.x,p.z),height=3.9+(.5+.5*Math.sin(p.x*3.1+p.z))*2.2;
   const radius=.78+(.5+.5*Math.cos(p.z*2.7))*.32;
   dummy.position.set(p.x,ground+height*.24,p.z);dummy.rotation.set(0,Math.sin(p.x+p.z)*.18,0);dummy.scale.set(radius,height/4,radius);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x,ground+height*.68,p.z);dummy.rotation.set(0,Math.sin(p.x*1.7+p.z)*.4,0);dummy.scale.set(radius*1.08,height/4,radius*1.08);dummy.updateMatrix();lowerCrowns.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x,ground+height*1.02,p.z);dummy.rotation.set(0,Math.cos(p.z*1.3)*.35,0);dummy.scale.set(radius*.82,height/4*.88,radius*.82);dummy.updateMatrix();upperCrowns.setMatrixAt(i,dummy.matrix);
   const shade=.78+.22*(.5+.5*Math.sin(p.x*2+p.z));
   trunks.setColorAt(i,new THREE.Color("#73573c").multiplyScalar(shade));
   lowerCrowns.setColorAt(i,new THREE.Color("#38563b").multiplyScalar(shade));
   upperCrowns.setColorAt(i,new THREE.Color("#496b45").multiplyScalar(shade));
  });
  let reedIndex=0;
  reeds.forEach(p=>{
   for(let j=0;j<3;j++){
    const angle=p.x*17+p.z*11+j*2.094,offset=.1+.09*((Math.sin(angle*3)+1)*.5);
    const x=p.x+Math.cos(angle)*offset,z=p.z+Math.sin(angle)*offset;
    const ground=terrainHeight(x,z),height=.75+(.5+.5*Math.sin(p.x*9+p.z*7+j*3))*.9;
    dummy.position.set(x,ground+height*.5,z);dummy.rotation.set(.08*Math.sin(angle),0,.17*Math.cos(angle));dummy.scale.set(1,height,1);dummy.updateMatrix();reedStems.setMatrixAt(reedIndex,dummy.matrix);
    reedStems.setColorAt(reedIndex,new THREE.Color(j===0?"#87905a":j===1?"#6f8050":"#a09a62"));reedIndex++;
   }
  });
  trunks.instanceMatrix.needsUpdate=true;lowerCrowns.instanceMatrix.needsUpdate=true;upperCrowns.instanceMatrix.needsUpdate=true;reedStems.instanceMatrix.needsUpdate=true;
  return{trunks,lowerCrowns,upperCrowns,reedStems};
 },[]);
 return <group><primitive object={instances.trunks}/><primitive object={instances.lowerCrowns}/><primitive object={instances.upperCrowns}/><primitive object={instances.reedStems}/></group>;
};

const WATER_VARIATIONS=[
 {id:"crystal-clear",label:"01 · CRYSTAL-CLEAR WATER",color:"#72c9d0",roughness:.08,metalness:.04,opacity:.58},
 {id:"deep-lake",label:"02 · DEEP LAKE",color:"#123b62",roughness:.18,metalness:.2,opacity:1},
 {id:"swamp",label:"03 · SWAMP WATER",color:"#596345",roughness:.86,metalness:.02,opacity:.98},
 {id:"ocean",label:"04 · OCEAN WATER",color:"#1a9fc9",roughness:.16,metalness:.08,opacity:1},
] as const;
const variationAt=(frame:number)=>WATER_VARIATIONS[Math.min(Math.max(0,frame),WATER_VARIATIONS.length-1)]!;
const Camera:React.FC=()=>{
 const {camera}=useThree();
 // Overhead plan view: show the complete shoreline footprint and surrounding terrain.
 camera.position.set(0,100,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=48;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>{
 const variation=variationAt(useCurrentFrame());
 return (
 <>
  <color attach="background" args={["#aabbb5"]}/>
  <fog attach="fog" args={["#aabbb5",72,155]}/>
  <hemisphereLight args={["#e1e9df","#354536",1.35]}/>
  <ambientLight intensity={.32}/>
  <directionalLight position={[-30,45,20]} intensity={2.15} color="#ffe5c4" castShadow/>
  <directionalLight position={[28,22,-32]} intensity={.55} color="#bad4d6"/>
  <Ground/><Vegetation/>
  <WaterSurface body={body} color={variation.color} roughness={variation.roughness} metalness={variation.metalness} opacity={variation.opacity} shorelineSegments={1}/>
  <Camera/>
 </>
 );
};
export const LakesideWaterV1:React.FC=()=>{
 const frame=useCurrentFrame(),variation=variationAt(frame);
 const sample=water.sampleAt(0,0,terrainHeight);
 return <AbsoluteFill style={{background:"#aabbb5"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:[0,100,0],up:[0,0,-1],fov:48,near:.1,far:240}}><Scene/></ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f0e5",font:"700 23px Arial",letterSpacing:2,textShadow:"0 2px 8px #25342d"}}>WATER MATERIAL STUDY · {variation.label}</div>
  <div style={{position:"absolute",bottom:24,left:30,color:"#f3f0e5",font:"600 14px Arial",letterSpacing:1,textShadow:"0 2px 8px #25342d"}}>
   SHORELINE DETAIL · SURFACE {body.surfaceElevation.toFixed(2)}M · WATER DEPTH {sample?.waterDepth.toFixed(1)}M · {trees.length} LAND TREES · {reeds.length} SHORE REEDS · VARIATION {frame+1}/4
  </div>
 </AbsoluteFill>;
};
