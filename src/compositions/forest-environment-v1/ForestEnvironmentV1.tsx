import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import {createSeededRandom} from "../../shared/three/core/seeded-random";

const TREE_IDS=[
 "stylized-nature/common-tree-1","stylized-nature/common-tree-2","stylized-nature/common-tree-3",
 "stylized-nature/common-tree-4","stylized-nature/common-tree-5","stylized-nature/pine-1","stylized-nature/pine-2",
] as const;
type Tree={id:string;x:number;y:number;z:number;scale:number;rotation:number};

const groundHeight=(x:number,z:number)=>{
 const broad=Math.sin(x*.075+z*.035)*.42+Math.sin(z*.09-x*.045)*.28;
 const mound=Math.exp(-((x-25)**2+(z+28)**2)/850)*1.3+Math.exp(-((x+30)**2+(z+18)**2)/950)*1.1;
 return broad+mound;
};
const makeTrees=():Tree[]=>{
 const random=createSeededRandom(45130);
 // Dense overlapping woodland clusters, including trees close to the camera.
 const centers=[
  // Near-camera framing clusters: deliberately outside the central walking line.
  [-17,5,10],[17,4,10],[-21,-9,9],[21,-8,9],
  // Midground groups overlap to read as continuous woodland.
  [-38,-28,18],[-18,-45,18],[4,-51,17],[27,-41,19],[43,-22,18],
  [-43,-2,17],[-27,14,16],[28,13,17],[45,21,16],
  // Far woodland closes the horizon while preserving a visible glade.
  [-40,37,17],[38,38,17],[-19,28,15],[20,28,15],
  [-13,0,13],[14,3,13],[-9,47,14],[10,49,14],
 ] as const;
 const result:Tree[]=[];
 centers.forEach(([cx,cz,radius],cluster)=>{
  const count=cluster<4?18:cluster<13?14:11;
  for(let i=0;i<count;i++){
   const angle=random()*Math.PI*2,distance=Math.sqrt(random())*radius;
   const x=cx+Math.cos(angle)*distance,z=cz+Math.sin(angle)*distance;
   // Preserve a narrow, gently winding sightline through the woodland.
   const pathX=Math.sin((z+12)*.075)*2.1;
   const pathWidth=z> -49 && z<24 ? 3.8 : 0;
   if(pathWidth && Math.abs(x-pathX)<pathWidth) continue;
   result.push({id:TREE_IDS[Math.floor(random()*TREE_IDS.length)]!,x,y:groundHeight(x,z)-.06,z,scale:.88+random()*.62,rotation:random()*Math.PI*2});
  }
 });
 return result;
};
const Ground:React.FC=()=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(112,112,150,150);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color("#344b36"),high=new THREE.Color("#60724b");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=groundHeight(x,z);p.setY(i,y);
   const patch=(Math.sin(x*.31+z*.22)+Math.sin(z*.17-x*.27))*.5;
   const c=low.clone().lerp(high,THREE.MathUtils.clamp(.35+patch*.16+y*.035,0,1));
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[]);
 return <mesh geometry={geometry} position={[0,0,0]} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const Forest:React.FC=()=>{
 const trees=useMemo(makeTrees,[]);
 return <>
  {trees.map((tree,i)=><AssetModel key={i} id={tree.id} position={[tree.x,tree.y,tree.z]} rotation={[0,tree.rotation,0]} scale={tree.scale}/>)}
 </>;
};
const CAMERA_VIEWS=[
 {name:"Original eye-level view",position:[0,4.1,13] as [number,number,number],target:[0,3.1,-22] as [number,number,number],fov:36},
 {name:"Wide view from a distance",position:[0,19,48] as [number,number,number],target:[0,5,-18] as [number,number,number],fov:58},
 {name:"Aerial view from above",position:[0,72,5] as [number,number,number],target:[0,0,-12] as [number,number,number],fov:54,topDown:true},
 {name:"Elevated diagonal view",position:[39,34,37] as [number,number,number],target:[0,2,-18] as [number,number,number],fov:52},
] as const;
const Camera:React.FC=()=>{
 const {camera}=useThree();const frame=useCurrentFrame();const view=CAMERA_VIEWS[Math.min(frame,CAMERA_VIEWS.length-1)]!;
 camera.position.set(...view.position);camera.up.set(0,1,0);
 if("topDown" in view && view.topDown) camera.up.set(0,0,-1);
 camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}
 camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=> <ThreeCanvas width={1920} height={1080} camera={{position:[0,4.1,13],fov:36,near:.1,far:150}}>
 <color attach="background" args={["#9db8b4"]}/><fog attach="fog" args={["#9db8b4",48,112]}/>
 <hemisphereLight args={["#dce9e4","#263a2c",1.25]}/><ambientLight intensity={.32}/>
 <directionalLight position={[-28,42,18]} intensity={2.15} color="#ffe4bd" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/>
 <directionalLight position={[24,18,-34]} intensity={.55} color="#b9d1db"/>
 <Ground/><Forest/><Camera/>
</ThreeCanvas>;
export const ForestEnvironmentV1:React.FC=()=> <AbsoluteFill style={{background:"#9db8b4"}}>
 <Scene/>
 <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>FOREST ENVIRONMENT · {["ORIGINAL EYE-LEVEL VIEW","WIDE DISTANT VIEW","AERIAL TOP-DOWN VIEW","ELEVATED DIAGONAL VIEW"][Math.min(useCurrentFrame(),3)]}</div>
</AbsoluteFill>;
