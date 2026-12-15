import React,{useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {AssetModel} from "../../shared/assets/AssetModel";
import {createSeededRandom} from "../../shared/three/core/seeded-random";

const TREE_IDS=[
 "stylized-nature/common-tree-1","stylized-nature/common-tree-2","stylized-nature/common-tree-3",
 "stylized-nature/common-tree-4","stylized-nature/common-tree-5","stylized-nature/pine-1","stylized-nature/pine-2",
] as const;
const BUSH_ID="stylized-nature/bush-common";
type Tree={id:string;x:number;y:number;z:number;scale:number;rotation:number};
type Bush={x:number;y:number;z:number;scale:number;rotation:number};

const groundHeight=(x:number,z:number)=>{
 const broad=Math.sin(x*.075+z*.035)*.42+Math.sin(z*.09-x*.045)*.28;
 const mound=Math.exp(-((x-25)**2+(z+28)**2)/850)*1.3+Math.exp(-((x+30)**2+(z+18)**2)/950)*1.1;
 return broad+mound;
};
const makeTrees=():Tree[]=>{
 const random=createSeededRandom(45129);
 const centers=[
  [-34,-34,18],[-18,-52,17],[2,-58,16],[24,-48,19],[39,-25,17],
  [-39,-3,15],[-22,10,13],[25,8,15],[41,12,13],[-35,27,13],[34,29,14],[-9,-34,12],[12,-22,11],
 ] as const;
 const result:Tree[]=[];
 centers.forEach(([cx,cz,radius],cluster)=>{
  const count=cluster<5?17:cluster<9?12:9;
  for(let i=0;i<count;i++){
   const angle=random()*Math.PI*2,distance=Math.sqrt(random())*radius;
   const x=cx+Math.cos(angle)*distance,z=cz+Math.sin(angle)*distance;
   if(((x-1)**2/75)+((z+13)**2/95)<1) continue;
   result.push({id:TREE_IDS[Math.floor(random()*TREE_IDS.length)]!,x,y:groundHeight(x,z)-.06,z,scale:.82+random()*.48,rotation:random()*Math.PI*2});
  }
 });
 return result;
};
const makeBushes=():Bush[]=>{
 const random=createSeededRandom(9811),result:Bush[]=[];
 for(let i=0;i<38;i++){
  const side=random()>.5?1:-1,x=side*(8+random()*30),z=-25+random()*45;
  if((x*x/90)+((z+13)**2/115)<1) continue;
  result.push({x,y:groundHeight(x,z),z,scale:.48+random()*.5,rotation:random()*Math.PI*2});
 }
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
 return <mesh geometry={geometry} position={[0,0,-12]} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};
const Forest:React.FC=()=>{
 const trees=useMemo(makeTrees,[]),bushes=useMemo(makeBushes,[]);
 return <>
  {trees.map((tree,i)=><AssetModel key={i} id={tree.id} position={[tree.x,tree.y,tree.z]} rotation={[0,tree.rotation,0]} scale={tree.scale}/>)}
  {bushes.map((bush,i)=><AssetModel key={"b"+i} id={BUSH_ID} position={[bush.x,bush.y,bush.z]} rotation={[0,bush.rotation,0]} scale={bush.scale}/>)}
 </>;
};
const Camera:React.FC=()=>{
 const {camera}=useThree();camera.position.set(0,4.2,23);camera.lookAt(0,5,-24);camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=> <ThreeCanvas width={1920} height={1080} camera={{position:[0,4.2,23],fov:43,near:.1,far:150}}>
 <color attach="background" args={["#9db8b4"]}/><fog attach="fog" args={["#9db8b4",48,112]}/>
 <hemisphereLight args={["#dce9e4","#263a2c",1.25]}/><ambientLight intensity={.32}/>
 <directionalLight position={[-28,42,18]} intensity={2.15} color="#ffe4bd" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/>
 <directionalLight position={[24,18,-34]} intensity={.55} color="#b9d1db"/>
 <Ground/><Forest/><Camera/>
</ThreeCanvas>;
export const ForestEnvironmentV1:React.FC=()=> <AbsoluteFill style={{background:"#9db8b4"}}>
 <Scene/>
 <div style={{position:"absolute",top:22,left:28,color:"#fff",font:"700 20px Arial",letterSpacing:1.5,textShadow:"0 2px 6px #15251c"}}>FOREST ENVIRONMENT · STATIC COMPOSITION TEST</div>
</AbsoluteFill>;
