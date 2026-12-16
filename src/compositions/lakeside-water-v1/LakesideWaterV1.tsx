import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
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
 excludeAt:(x,z)=>{const d=water.signedShoreDistanceAt(x,z);return !(d<-.35&&d> -3.5);},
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
   c.lerp(soil,1-smooth(-2.2,.7,d)*.58);
   c.lerp(silt,1-smooth(-.6,2.4,d)*.5);
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>;
};

const Vegetation:React.FC=()=>{
 const trunk=new THREE.CylinderGeometry(.13,.22,2.3,7);
 const crown=new THREE.ConeGeometry(1.05,3.8,8);
 const reedGeometry=new THREE.CylinderGeometry(.025,.055,1.15,5);
 const trunkMaterial=new THREE.MeshStandardMaterial({color:"#594632",roughness:1});
 const crownMaterial=new THREE.MeshStandardMaterial({color:"#344c35",roughness:1});
 const reedMaterial=new THREE.MeshStandardMaterial({color:"#7d8050",roughness:.9});
 return <group>
  {trees.map((p,i)=>{
   const h=2.8+(.5+.5*Math.sin(p.x*3.1+p.z))*2.2,r=.75+(.5+.5*Math.cos(p.z*2.7))* .35;
   return <group key={"tree-"+i} position={[p.x,terrainHeight(p.x,p.z),p.z]} scale={[r,h/4,r]}>
    <mesh geometry={trunk} material={trunkMaterial} position={[0,1.05,0]} castShadow/>
    <mesh geometry={crown} material={crownMaterial} position={[0,3.1,0]} castShadow/>
   </group>;
  })}
  {reeds.map((p,i)=>{
   const height=.65+(.5+.5*Math.sin(p.x*9+p.z*7))*.85;
   return <mesh key={"reed-"+i} geometry={reedGeometry} material={reedMaterial}
    position={[p.x,terrainHeight(p.x,p.z)+height*.5,p.z]}
    scale={[1,height,1]} rotation={[0,Math.sin(p.x*4+p.z)*.25,Math.sin(p.z*3)*.18]}/>;
  })}
 </group>;
};

const Camera:React.FC=()=>{
 const {camera}=useThree();camera.position.set(48,39,50);camera.lookAt(0,.1,0);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=39;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>(
 <>
  <color attach="background" args={["#aabbb5"]}/>
  <fog attach="fog" args={["#aabbb5",72,155]}/>
  <hemisphereLight args={["#e1e9df","#354536",1.35]}/>
  <ambientLight intensity={.32}/>
  <directionalLight position={[-30,45,20]} intensity={2.15} color="#ffe5c4" castShadow/>
  <directionalLight position={[28,22,-32]} intensity={.55} color="#bad4d6"/>
  <Ground/>
  <Vegetation/>
  <WaterSurface body={body} color="#347c84" roughness={.25} metalness={.1} opacity={1} shorelineSegments={1}/>
  <Camera/>
 </>
);
export const LakesideWaterV1:React.FC=()=>{
 const sample=water.sampleAt(0,0,(x,z)=>fields.heightAt(x,z));
 return <AbsoluteFill style={{background:"#aabbb5"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:[48,39,50],fov:39,near:.1,far:240}}><Scene/></ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f0e5",font:"700 23px Arial",letterSpacing:2,textShadow:"0 2px 8px #25342d"}}>WATER SYSTEM · WILLOWMERE</div>
  <div style={{position:"absolute",bottom:24,left:30,color:"#f3f0e5",font:"600 14px Arial",letterSpacing:1,textShadow:"0 2px 8px #25342d"}}>
   {body.boundary.points.length} SHORELINE SAMPLES · SURFACE {body.surfaceElevation.toFixed(2)}M · WATER DEPTH {sample?.waterDepth.toFixed(1)}M · {trees.length} LAND TREES · {reeds.length} SHORE REEDS
  </div>
 </AbsoluteFill>;
};
