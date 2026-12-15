import React,{useMemo} from "react";
import {AbsoluteFill,staticFile,useCurrentFrame} from "remotion";
import {ThreeWebGPUCanvas} from "@remotion/three/webgpu";
import {useLoader,useThree} from "@react-three/fiber";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/addons/loaders/GLTFLoader.js";
import {TerrainGenerator} from "three/addons/generators/TerrainGenerator.js";
import {ForestGenerator} from "three/addons/generators/ForestGenerator.js";
import catalogueJson from "../../shared/assets/catalogue.json";
type Asset={id:string;pack:string;modelFile:string;sizeMeters:[number,number,number];pivotOffsetMeters:[number,number,number]};
const IDS=["stylized-nature/common-tree-1","stylized-nature/common-tree-2","stylized-nature/common-tree-3","stylized-nature/common-tree-4","stylized-nature/common-tree-5","stylized-nature/pine-1","stylized-nature/pine-2","stylized-nature/bush-common","stylized-nature/bush-common-flowers","stylized-nature/rock-medium-1","stylized-nature/grass-common-short","stylized-nature/grass-common-tall","stylized-nature/flower-3-group","stylized-nature/flower-4-group"] as const;
const cat=catalogueJson as unknown as Record<string,Asset>;
const assets=IDS.map(id=>{const a=cat[id];if(!a)throw new Error("Missing "+id);return a;});
const idx=Object.fromEntries(IDS.map((id,i)=>[id,i])) as Record<string,number>;
const riverX=(z:number)=>Math.sin(z*.055)*4.2+Math.sin(z*.13)*1.1;
const clearings=[[-17,-18,8],[18,-44,7],[-13,28,6]];
const inClearing=(x:number,z:number)=>clearings.some(([cx,cz,r])=>(x-cx!)**2+(z-cz!)**2<r!**2);
const rng=(seed:number)=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
type World={terrain:TerrainGenerator;ground:THREE.Group;trees:{m:THREE.Matrix4;v:number}[];plants:Record<string,THREE.Matrix4[]>;candidateCount:number};
const makeWorld=():World=>{
 const terrain=new TerrainGenerator({seed:20261215,size:130,segments:160,heightScale:17,frequency:.022,erosion:.55,valleyBias:.92,talusPasses:7});
 const ground=terrain.build();
 const forest=new ForestGenerator({seed:4317,count:3200,radius:1.35,height:4,minScale:.72,maxScale:1.48,altitudeMin:.04,altitudeMax:.92,minSlope:.18,densityFrequency:.021,from:0,to:1000,castShadow:false});
 forest.build(terrain);if(!forest.mesh)throw new Error("No generated forest mesh");
 const trees:World["trees"]=[],rand=rng(84021),mat=new THREE.Matrix4(),p=new THREE.Vector3();
 for(let i=0;i<forest.mesh.count;i++){forest.mesh.getMatrixAt(i,mat);mat.decompose(p,new THREE.Quaternion(),new THREE.Vector3());if(Math.abs(p.x-riverX(p.z))<5.4||inClearing(p.x,p.z)||terrain.sampleSlope(p.x,p.z)>.88)continue;trees.push({m:mat.clone(),v:Math.floor(rand()*7)});}
 const plants:Record<string,THREE.Matrix4[]>={};
 const add=(id:string,count:number,spread:number,min:number,max:number,margin:number)=>{
  const out:THREE.Matrix4[]=[],r=rng(991+IDS.indexOf(id as typeof IDS[number])*313);
  for(let i=0;i<count*3&&out.length<count;i++){const x=(r()-.5)*spread,z=(r()-.5)*spread;if(Math.abs(x-riverX(z))<margin||inClearing(x,z)||terrain.sampleSlope(x,z)>.9)continue;
   const s=min+r()*(max-min),yaw=r()*Math.PI*2,y=terrain.sampleHeight(x,z);
   out.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,0)),new THREE.Vector3(s,s,s)));
  }plants[id]=out;
 };
 add(IDS[7]!,125,112,.65,1.35,6.2);add(IDS[8]!,75,108,.55,1.1,6.2);add(IDS[9]!,64,120,.35,1,5.8);
 add(IDS[10]!,460,112,.35,.8,5.7);add(IDS[11]!,260,108,.35,.85,5.7);add(IDS[12]!,100,110,.3,.75,5.6);add(IDS[13]!,75,110,.3,.75,5.6);
 return {terrain,ground,trees,plants,candidateCount:forest.mesh.count};
};
const riverMesh=(terrain:TerrainGenerator)=>{
 const pos:number[]=[],col:number[]=[],ix:number[]=[],c=new THREE.Color();
 for(let i=0;i<=260;i++){const t=i/260,z=62-t*124,x=riverX(z),nx=riverX(z-.1),dx=nx-x,dz=-.1,len=Math.hypot(dx,dz)||1,px=-dz/len,pz=dx/len,w=2.15+Math.sin(t*Math.PI*5)*.22;
  for(let j=0;j<5;j++){const lane=j/2-1,xx=x+px*w*lane,zz=z+pz*w*lane;pos.push(xx,terrain.sampleHeight(x,z)+.16+Math.sin(z*.7+j)*.025,zz);c.set(["#376e78","#4b9296","#8ac4b2","#4b9296","#376e78"][j]!);col.push(c.r,c.g,c.b);if(i<260&&j<4){const a=i*5+j,b=a+5;ix.push(a,b,a+1,a+1,b,b+1);}}
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
 return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26,side:THREE.DoubleSide}));
};
const Models:React.FC<{world:World}>=({world})=>{
 const gltfs=useLoader(GLTFLoader,assets.map(a=>staticFile("assets/"+a.pack+"/"+a.modelFile))) as GLTF[];
 const group=useMemo(()=>{
  const root=new THREE.Group();
  const add=(id:string,matrices:THREE.Matrix4[],height:number)=>{
   const i=idx[id]!,a=assets[i]!,gltf=gltfs[i]!;gltf.scene.updateMatrixWorld(true);
   const sources:THREE.Mesh[]=[];gltf.scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)sources.push(m);});
   const fit=height>0?height/a.sizeMeters[1]:1,scale=new THREE.Matrix4().makeScale(fit,fit,fit),pivot=new THREE.Matrix4().makeTranslation(...a.pivotOffsetMeters);
   sources.forEach((source,k)=>{const mesh=new THREE.InstancedMesh(source.geometry,source.material,matrices.length);mesh.name=id+"-"+k;mesh.castShadow=true;mesh.receiveShadow=true;const local=pivot.clone().multiply(source.matrixWorld);matrices.forEach((m,j)=>mesh.setMatrixAt(j,m.clone().multiply(scale).multiply(local)));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);});
  };
  IDS.slice(0,7).forEach((id,v)=>add(id,world.trees.filter(t=>t.v===v).map(t=>t.m),4.7));
  Object.entries(world.plants).forEach(([id,m])=>add(id,m,0));return root;
 },[gltfs,world]);
 return <primitive object={group}/>;
};
const Camera:React.FC<{terrain:TerrainGenerator}>=({terrain})=>{const f=useCurrentFrame(),{camera}=useThree(),t=f/179,z=35-t*68,x=riverX(z)+Math.sin(t*Math.PI*2)*2.1,y=terrain.sampleHeight(x,z)+13-t*2.5;camera.position.set(x,y,z);camera.lookAt(riverX(z-24),terrain.sampleHeight(riverX(z-24),z-24)+4,z-24);camera.updateMatrixWorld();return null;};
const WorldScene:React.FC=()=>{const w=useMemo(makeWorld,[]),river=useMemo(()=>riverMesh(w.terrain),[w]);return <>
 <color attach="background" args={["#a9c8d2"]}/><fog attach="fog" args={["#a9c8d2",58,155]}/>
 <hemisphereLight args={["#e6f4ff","#526244",1.3]}/><ambientLight intensity={.45}/>
 <directionalLight position={[-45,70,30]} intensity={2.2} color="#ffe2b7" castShadow/><directionalLight position={[45,35,-60]} intensity={.75} color="#bdd8ff"/>
 <primitive object={w.ground}/><primitive object={river}/><Models world={w}/><Camera terrain={w.terrain}/>
 </>;};
export const ThreeGeneratorForestShowcase:React.FC=()=> <AbsoluteFill style={{background:"#a9c8d2"}}>
 <ThreeWebGPUCanvas width={1920} height={1080} camera={{position:[0,24,55],fov:48,near:.1,far:300}} style={{width:"100%",height:"100%"}}><WorldScene/></ThreeWebGPUCanvas>
 <div style={{position:"absolute",top:24,left:30,color:"#fff",font:"700 24px Arial",textShadow:"0 2px 6px #20352f"}}>PROCEDURAL FOREST — OFFICIAL THREE.JS GENERATORS + OUR ASSET LIBRARY</div>
 </AbsoluteFill>;
