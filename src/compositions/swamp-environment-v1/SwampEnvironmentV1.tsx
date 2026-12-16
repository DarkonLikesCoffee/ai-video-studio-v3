import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {SWAMP_CONFIG} from "./swamp-config.ts";
import {generateSwampWorld,type SwampWorld} from "./swamp-world.ts";
import {buildSwampAssetPlacements,type SwampAssetBatches,type ReedInstance,type LogInstance,type KneeInstance,type TwistedTreeInstance} from "./swamp-asset-placement.ts";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch.tsx";
import catalogueJson from "../../shared/assets/catalogue.json";
import assetManifest from "./assets.json";
import {assertForestConfigValid} from "../forest-environment-v1/forest-config-validation.ts";

type PreparedSwamp={world:SwampWorld;batches:SwampAssetBatches;counts:{trees:number;ground:number;reeds:number;logs:number}};
const catalogueIds=new Set(Object.keys(catalogueJson)),compositionAssetIds=new Set(assetManifest.assets);
const prepareSwamp=():PreparedSwamp=>{
 assertForestConfigValid(SWAMP_CONFIG,{catalogueIds,compositionAssetIds});
 const world=generateSwampWorld(),batches=buildSwampAssetPlacements(world);
 return {world,batches,counts:{trees:world.placements.filter(p=>p.layer==="canopy").length,ground:world.placements.filter(p=>p.layer==="understory").length,reeds:batches.reeds.length,logs:batches.logs.length}};
};

const BASINS=[
 {x:-19,z:-10,sx:15.5,sz:12.5,r:-.22},{x:20,z:9,sx:17.5,sz:14.5,r:.2},{x:4,z:43,sx:20,sz:8.5,r:-.08},
 {x:-42,z:42,sx:8.5,sz:13.5,r:.35},{x:43,z:-40,sx:9,sz:8,r:-.6},{x:-48,z:-34,sx:7,sz:10,r:.1},{x:39,z:41,sx:7,sz:11,r:.5},{x:-4,z:4,sx:6.5,sz:5.5,r:0}
];
const Ground:React.FC<{world:SwampWorld}>=({world})=>{
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(140,140,230,230);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color("#5a6849"),high=new THREE.Color("#344b36"),deep=new THREE.Color("#253a2f"),mud=new THREE.Color("#49372b");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);p.setY(i,world.heightAt(x,z));const d=world.densityAt(x,z);
   const c=low.clone().lerp(high,THREE.MathUtils.smoothstep(d,.12,.76));c.lerp(deep,THREE.MathUtils.smoothstep(d,.72,.98)*.38);
   c.lerp(mud,THREE.MathUtils.clamp(.12+(Math.sin(x*.13+z*.17)*.45+Math.cos(x*.17-z*.11)*.4)*.055,0,.24));
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
 },[world]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>;
};
const Water:React.FC<{world:SwampWorld}>=({world})=>{
 const surfaces=useMemo(()=>BASINS.map(b=>{
  const shape=new THREE.Shape(),n=72;
  for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,w=1+.075*Math.sin(3*a+b.r)+.045*Math.cos(5*a-b.r),x=Math.cos(a)*b.sx*w,z=Math.sin(a)*b.sz*w;i===0?shape.moveTo(x,z):shape.lineTo(x,z);}shape.closePath();
  const g=new THREE.ShapeGeometry(shape,5),p=g.attributes.position as THREE.BufferAttribute,c=Math.cos(b.r),s=Math.sin(b.r);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i),wx=b.x+x*c-z*s,wz=b.z+x*s+z*c;p.setXYZ(i,wx,world.heightAt(wx,wz)+.12,wz);}
  g.computeVertexNormals();return g;
 }),[world]);
 return <group>{surfaces.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color={i%3===0?"#496e67":"#3f665e"} roughness={0.78} metalness={0} transparent opacity={0.94} side={THREE.DoubleSide}/></mesh>)}</group>;
};
const MudEdges:React.FC<{world:SwampWorld}>=({world})=>{
 const meshes=useMemo(()=>BASINS.map(b=>{
  const vertices:number[]=[],indices:number[]=[],segments=72;
  for(let i=0;i<=segments;i++){
   const a=i/segments*Math.PI*2,w=1+.075*Math.sin(3*a+b.r)+.045*Math.cos(5*a-b.r);
   const c=Math.cos(b.r),s=Math.sin(b.r);
   for(const radius of [1,1.16]){
    const x=Math.cos(a)*b.sx*w*radius,z=Math.sin(a)*b.sz*w*radius,wx=b.x+x*c-z*s,wz=b.z+x*s+z*c;
    vertices.push(wx,world.heightAt(wx,wz)+.07,wz);
   }
   if(i<segments){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:"#59402f",roughness:1,side:THREE.DoubleSide}));mesh.receiveShadow=true;return mesh;
 }),[world]);
 return <group>{meshes.map((m,i)=><primitive key={i} object={m}/>)}</group>;
};
const Channel:React.FC<{world:SwampWorld}>=({world})=>{
 const geo=useMemo(()=>{
  const c=SWAMP_CONFIG.world.corridor,v:number[]=[],idx:number[]=[];
  for(let i=0;i<=c.segments;i++){const z=c.startZ+i*(c.endZ-c.startZ)/c.segments,center=world.pathCenterAt(z)+world.pathEdgeOffsetAt(z),half=world.pathHalfWidthAt(z);
   for(const x of [center-half,center+half])v.push(x,world.heightAt(x,z)+.14,z);
   if(i<c.segments){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g;
 },[world]);
 return <mesh geometry={geo}><meshStandardMaterial color="#40675e" roughness={.74} side={THREE.DoubleSide}/></mesh>;
};

const Reeds:React.FC<{items:ReedInstance[]}>=({items})=>{
 const meshes=useMemo(()=>{
  const stalk=new THREE.CylinderGeometry(.025,.055,2.25,5,1),head=new THREE.CapsuleGeometry(.055,.24,3,5),leaf=new THREE.ConeGeometry(.075,1.35,4,1);
  const a=new THREE.InstancedMesh(stalk,new THREE.MeshStandardMaterial({color:"#75834c",roughness:.9}),items.length*3);
  const b=new THREE.InstancedMesh(head,new THREE.MeshStandardMaterial({color:"#75533b",roughness:1}),items.length*2);
  const c=new THREE.InstancedMesh(leaf,new THREE.MeshStandardMaterial({color:"#526c43",roughness:1}),items.length*3),o=new THREE.Object3D();
  items.forEach((it,i)=>{const [x,y,z]=it.position;for(let j=0;j<3;j++){
   const angle=it.rotation+j*2.35;o.position.set(x+Math.cos(angle)*.16*it.scale,y+1.05*it.scale,z+Math.sin(angle)*.16*it.scale);
   o.rotation.set(Math.sin(angle)*.08,angle,Math.cos(angle)*.08);o.scale.setScalar(it.scale);o.updateMatrix();a.setMatrixAt(i*3+j,o.matrix);
   o.position.set(x+Math.cos(angle)*.26*it.scale,y+.75*it.scale,z+Math.sin(angle)*.26*it.scale);o.rotation.set(.2*Math.cos(angle),angle,.75*Math.sin(angle));o.updateMatrix();c.setMatrixAt(i*3+j,o.matrix);
   if(j<2){o.position.set(x,y+2.18*it.scale,z);o.rotation.set(.08,angle,.12);o.updateMatrix();b.setMatrixAt(i*2+j,o.matrix);}
  }});
  a.instanceMatrix.needsUpdate=true;b.instanceMatrix.needsUpdate=true;c.instanceMatrix.needsUpdate=true;
  return [a,b,c];
 },[items]);
 return <group>{meshes.map((m,i)=><primitive key={i} object={m}/>)}</group>;
};
const FallenLogs:React.FC<{items:LogInstance[]}>=({items})=>{
 const group=useMemo(()=>{
  const group=new THREE.Group(),trunk=new THREE.CylinderGeometry(.22,.3,1,7,3),branchGeo=new THREE.CylinderGeometry(.05,.12,.58,5,1);
  const bark=new THREE.MeshStandardMaterial({color:"#4b382c",roughness:1}),cut=new THREE.MeshStandardMaterial({color:"#b49a70",roughness:1});
  for(const it of items){const root=new THREE.Group(),m=new THREE.Mesh(trunk,bark);m.rotation.z=Math.PI/2;m.position.y=.23*it.scale;m.scale.set(1.7*it.scale,it.scale,it.scale);m.castShadow=true;root.add(m);
   for(const dir of [-1,1]){const e=new THREE.Mesh(new THREE.CircleGeometry(.21,7),cut);e.rotation.y=dir*Math.PI/2;e.position.set(dir*.85*it.scale,.23*it.scale,0);root.add(e);}
   if(it.branch){const twig=new THREE.Mesh(branchGeo,bark);twig.position.set(.13*it.scale,.48*it.scale,.08*it.scale);twig.rotation.z=-.8;twig.rotation.y=.5;root.add(twig);}
   root.position.set(...it.position);root.rotation.y=it.rotation;group.add(root);
  }return group;
 },[items]);
 return <primitive object={group}/>;
};
const CypressKnees:React.FC<{items:KneeInstance[]}>=({items})=>{
 const mesh=useMemo(()=>{const g=new THREE.InstancedMesh(new THREE.ConeGeometry(.22,1.45,6,2),new THREE.MeshStandardMaterial({color:"#73563d",roughness:1}),items.length),o=new THREE.Object3D();
  items.forEach((it,i)=>{o.position.set(...it.position);o.position.y+=.64*it.scale;o.rotation.set(.05,it.rotation,.12*Math.sin(it.rotation*2));o.scale.setScalar(it.scale);o.updateMatrix();g.setMatrixAt(i,o.matrix);});
  g.instanceMatrix.needsUpdate=true;return g;
 },[items]);
 return <primitive object={mesh}/>;
};
const TwistedTrees:React.FC<{items:TwistedTreeInstance[]}>=({items})=>{
 const group=useMemo(()=>{
  const g=new THREE.Group();
  const bark=new THREE.MeshStandardMaterial({color:"#594737",roughness:1});
  const rootMat=new THREE.MeshStandardMaterial({color:"#4c3b2e",roughness:1});
  const leafGeo=new THREE.DodecahedronGeometry(1,0);
  const leafMats=["#40583d","#526846","#64774a","#718052"].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  for(let i=0;i<items.length;i++){
   const item=items[i]!,tree=new THREE.Group(),height=(7.1+(i%5)*.62)*item.scale;
   const lean=Math.sin(i*12.73)*.48*item.scale,twist=Math.sin(i*5.17)*.24;
   const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,0),
    new THREE.Vector3(lean*.16,height*.28,twist*.18),
    new THREE.Vector3(lean*.65,height*.68,twist),
    new THREE.Vector3(lean,height,twist*1.35)
   ]);
   const trunk=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.2*item.scale,6,false),bark);
   trunk.castShadow=true;tree.add(trunk);
   for(let j=0;j<3;j++){
    const angle=j*Math.PI*2/3+i*.72;
    const rootCurve=new THREE.CatmullRomCurve3([
     new THREE.Vector3(0,.14*item.scale,0),
     new THREE.Vector3(Math.cos(angle)*.34*item.scale,.24*item.scale,Math.sin(angle)*.34*item.scale),
     new THREE.Vector3(Math.cos(angle)*1.05*item.scale,.035*item.scale,Math.sin(angle)*1.05*item.scale)
    ]);
    const root=new THREE.Mesh(new THREE.TubeGeometry(rootCurve,7,.055*item.scale,5,false),rootMat);
    tree.add(root);
   }
   const crown=[
    [lean,height-.58*item.scale,twist],
    [lean+1.05*item.scale,height-1.18*item.scale,.18*item.scale],
    [lean-.94*item.scale,height-1.1*item.scale,-.2*item.scale],
    [lean+.12*item.scale,height+.35*item.scale,-.62*item.scale],
   ];
   crown.forEach(([x,y,z],j)=>{
    const leaf=new THREE.Mesh(leafGeo,leafMats[(i+j)%leafMats.length]!);
    leaf.position.set(x!,y!,z!);
    leaf.rotation.set(.16*Math.sin(i+j),j*1.4+i*.31,.18*Math.cos(j+i));
    leaf.scale.set((1.0+(j%2)*.22)*item.scale,(.55+(j%3)*.1)*item.scale,(.72+(j%2)*.14)*item.scale);
    tree.add(leaf);
   });
   tree.position.set(...item.position);tree.rotation.y=item.rotation;g.add(tree);
  }
  return g;
 },[items]);
 return <primitive object={group}/>;
};
const CatalogueAssets:React.FC<{batches:SwampAssetBatches}>=({batches})=><>{batches.catalogue.map(b=><EnvironmentAssetBatch key={b.id} id={b.id} instances={b.instances}/>)}</>;
const Camera:React.FC<{index:number}>=({index})=>{
 const {camera}=useThree(),view=SWAMP_CONFIG.presentation.camera.views[Math.min(index,2)]!;
 camera.position.set(...view.position);camera.up.set(0,1,0);camera.lookAt(...view.target);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=view.fov;camera.updateProjectionMatrix();}camera.updateMatrixWorld();return null;
};
const Scene:React.FC<{prepared:PreparedSwamp;viewIndex:number}>=({prepared,viewIndex})=>{
 const a=SWAMP_CONFIG.presentation.atmosphere,l=SWAMP_CONFIG.presentation.lighting;
 return <ThreeCanvas width={1920} height={1080} camera={{position:SWAMP_CONFIG.presentation.camera.initialPosition,fov:SWAMP_CONFIG.presentation.camera.initialFov,near:SWAMP_CONFIG.presentation.camera.near,far:SWAMP_CONFIG.presentation.camera.far}}>
  <color attach="background" args={[a.background]}/><fog attach="fog" args={[a.fogColor,a.fogNear,a.fogFar]}/>
  <hemisphereLight args={[l.hemisphereSky,l.hemisphereGround,l.hemisphereIntensity]}/><ambientLight intensity={l.ambientIntensity}/>
  <directionalLight position={l.keyPosition} intensity={l.keyIntensity} color={l.keyColor} castShadow/>
  <directionalLight position={l.fillPosition} intensity={l.fillIntensity} color={l.fillColor}/>
  <Ground world={prepared.world}/><MudEdges world={prepared.world}/><Water world={prepared.world}/><Channel world={prepared.world}/>
  <CatalogueAssets batches={prepared.batches}/><Reeds items={prepared.batches.reeds}/><FallenLogs items={prepared.batches.logs}/>
  <CypressKnees items={prepared.batches.knees}/><TwistedTrees items={prepared.batches.twistedTrees}/>
  <Camera index={viewIndex}/>
 </ThreeCanvas>;
};
export const SwampEnvironmentV1:React.FC=()=>{
 const prepared=useMemo(prepareSwamp,[]),frame=useCurrentFrame(),index=Math.min(frame,2),view=SWAMP_CONFIG.presentation.camera.views[index]!;
 return <AbsoluteFill style={{background:SWAMP_CONFIG.presentation.atmosphere.background}}>
  <Scene prepared={prepared} viewIndex={index}/>
  <div style={{position:"absolute",top:24,left:30,color:"#f0ead4",font:"700 21px Arial",letterSpacing:2,textShadow:"0 2px 7px #1a2a20"}}>THE SUNKEN MARSH · {view.name}</div>
  <div style={{position:"absolute",bottom:22,left:30,color:"#d8e0cb",font:"600 14px Arial",textShadow:"0 2px 6px #18251d"}}>{prepared.counts.trees} TREES · {prepared.counts.ground} UNDERSTORY PLACEMENTS · {prepared.counts.reeds} REED CLUMPS · {prepared.counts.logs} FALLEN LOGS</div>
 </AbsoluteFill>;
};
