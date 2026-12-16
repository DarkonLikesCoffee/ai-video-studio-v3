import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {createWaterWorldFields,createWaterTerrainHeightAt,type WaterBodyDefinition} from "../../shared/world/water-world.ts";
import {scatterLayer} from "../../shared/world/scatter.ts";
import {WaterSurface} from "../../shared/three/environment/WaterSurface.tsx";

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
const ellipse=(id:string,cx:number,cz:number,rx:number,rz:number,kind:WaterBodyDefinition["kind"],surface:number,bed:number,seed:number):WaterBodyDefinition=>{
 const points=Array.from({length:64},(_,i)=>{
  const a=i/64*Math.PI*2;
  const r=1+.075*Math.sin(3*a+seed)+.035*Math.cos(5*a-seed*.7)+.018*Math.sin(9*a+seed*.4);
  return{x:cx+Math.cos(a)*rx*r,z:cz+Math.sin(a)*rz*r};
 });
 return{id,kind,surfaceElevation:surface,bedElevation:bed,boundary:{kind:"polygon",points},hydrology:{regime:"still",connections:[]}};
};
const channel=(id:string,points:{x:number;z:number}[],width:number,surface:number,bed:number):WaterBodyDefinition=>{
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p.x,0,p.z)),false,"centripetal");
 const path=curve.getPoints((points.length-1)*8),left:{x:number;z:number}[]=[],right:{x:number;z:number}[]=[];
 path.forEach((p,i)=>{
  const before=path[Math.max(0,i-1)]!,after=path[Math.min(path.length-1,i+1)]!;
  const dx=after.x-before.x,dz=after.z-before.z,len=Math.hypot(dx,dz)||1;
  const taper=.84+.16*Math.sin(Math.PI*i/(path.length-1));
  const w=width*taper*(.96+.04*Math.sin(i*.19));
  left.push({x:p.x-dz/len*w,z:p.z+dx/len*w});
  right.push({x:p.x+dz/len*w,z:p.z-dx/len*w});
 });
 return{id,kind:"swamp",surfaceElevation:surface,bedElevation:bed,boundary:{kind:"polygon",points:[...left,...right.reverse()]},hydrology:{regime:"still",connections:[]}};
};
const swampChannel=channel("swamp-main-channel",[
 {x:-43,z:-29},{x:-32,z:-22},{x:-23,z:-17},{x:-17,z:-7},{x:-7,z:-3},{x:1,z:5},{x:13,z:8},{x:19,z:18},{x:31,z:22},{x:43,z:34}
],3.7,.92,-.45);
const oceanCoast=(()=>{
 const coast=Array.from({length:25},(_,i)=>{
  const z=-50+i*(100/24);
  return{x:-10+3.1*Math.sin(z*.105)+1.2*Math.sin(z*.27),z};
 });
 const points=[...coast,{x:62,z:50},{x:62,z:-50}];
 return{id:"open-ocean",kind:"ocean" as const,surfaceElevation:1.1,bedElevation:-5.2,boundary:{kind:"polygon" as const,points},hydrology:{regime:"tidal" as const,connections:[]}};
})();
const VARIATIONS=[
 {id:"crystal",label:"01 · CRYSTAL-CLEAR SPRING",kind:"lake" as const,bodies:[ellipse("spring-pool",-8,0,18,14,"lake",1.55,-2.7,.4)],color:"#79cbd0",roughness:.09,metalness:.03,opacity:.64,shore:"#b8c5a0",trees:70,reeds:120,reedBand:3.8,detail:"none" as const},
 {id:"deep",label:"02 · DEEP GLACIAL LAKE",kind:"lake" as const,bodies:[ellipse("deep-lake",-2,0,34,11,"lake",1.55,-7.8,1.3)],color:"#123b62",roughness:.2,metalness:.12,opacity:1,shore:"#a49b79",trees:66,reeds:90,reedBand:2.8,detail:"none" as const},
 {id:"swamp",label:"03 · SHALLOW SWAMP & MARSH",kind:"swamp" as const,bodies:[swampChannel,ellipse("swamp-pool-west",-27,-25,8,5,"swamp",.92,-.45,2.1),ellipse("swamp-pool-east",28,30,9,6,"swamp",.92,-.45,3.2),ellipse("swamp-pool-north",5,-29,6,4,"swamp",.92,-.45,4.1)],color:"#263b2b",roughness:.94,metalness:0,opacity:1,shore:"#75634a",trees:48,reeds:270,reedBand:7.5,detail:"swamp" as const},
 {id:"ocean",label:"04 · OPEN COASTAL OCEAN",kind:"ocean" as const,bodies:[oceanCoast],color:"#087fa7",roughness:.2,metalness:.06,opacity:.98,shore:"#d5c49a",trees:38,reeds:45,reedBand:2.2,detail:"waves" as const},
] as const;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const variationAt=(frame:number)=>VARIATIONS[Math.min(Math.max(0,frame),VARIATIONS.length-1)]!;
const worldFor=(variation:typeof VARIATIONS[number])=>{
 const water=createWaterWorldFields({bodies:[...variation.bodies],shorelineBand:variation.reedBand});
 const terrainHeight=createWaterTerrainHeightAt(water,(x,z)=>fields.heightAt(x,z),variation.id==="swamp"?5.8:4.5);
 const trees=scatterLayer(fields,{count:variation.trees,attempts:10000,seed:7712,cellSize:2.5,neighbourCells:3,minimumSpacing:3.3,densityAcceptance:{mode:"fixed",probability:.94},corridorClearance:0,heightOffset:0,placementRadius:1.1,excludeAt:(x,z)=>water.signedShoreDistanceAt(x,z)>-5.2});
 const reeds=scatterLayer(fields,{count:variation.reeds,attempts:24000,seed:1942,cellSize:.65,neighbourCells:2,minimumSpacing:.72,densityAcceptance:{mode:"fixed",probability:1},corridorClearance:0,heightOffset:0,placementRadius:.18,excludeAt:(x,z)=>{const d=water.signedShoreDistanceAt(x,z);return !(d<-.35&&d>-variation.reedBand);}});
 return{water,terrainHeight,trees,reeds};
};
const WORLD_BY_VARIATION=VARIATIONS.map(worldFor);
const Ground:React.FC<{index:number;shoreColor:string;isSwamp:boolean}>=({index,shoreColor,isSwamp})=>{
 const {terrainHeight,water}=WORLD_BY_VARIATION[index]!;
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(96,84,220,192);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color(isSwamp?"#343d30":"#40563f"),high=new THREE.Color(isSwamp?"#66704b":"#697c53");
  const moss=new THREE.Color("#82836a"),soil=new THREE.Color(isSwamp?"#554333":"#685441"),silt=new THREE.Color(shoreColor);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
   const d=water.signedShoreDistanceAt(x,z),density=fields.densityAt(x,z);
   const variation=.5+.5*Math.sin(x*.13+Math.sin(z*.09)*1.8)*Math.cos(z*.12-x*.03);
   const c=low.clone().lerp(high,smooth(.2,.8,density));
   c.lerp(moss,smooth(.25,.95,variation)*.2);
   if(isSwamp){c.lerp(soil,smooth(-8,-.25,d)*.66);c.lerp(silt,smooth(-.4,2.2,d)*.32);}
   else{c.lerp(soil,smooth(-3,-.2,d)*.4);c.lerp(silt,smooth(-.3,2.4,d)*.42);}
   colors.push(c.r,c.g,c.b);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[index,shoreColor,isSwamp,terrainHeight,water]);
 return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>;
};
const Vegetation:React.FC<{index:number}>=({index})=>{
 const {trees,reeds,terrainHeight}=WORLD_BY_VARIATION[index]!;
 const instances=useMemo(()=>{
  const trunkGeometry=new THREE.CylinderGeometry(.13,.22,2.3,7),lowerGeometry=new THREE.ConeGeometry(1.05,3,8),upperGeometry=new THREE.ConeGeometry(.78,2.55,8),reedGeometry=new THREE.CylinderGeometry(.025,.055,1,5);
  const trunks=new THREE.InstancedMesh(trunkGeometry,new THREE.MeshStandardMaterial({color:"#fff",roughness:1}),trees.length);
  const lower=new THREE.InstancedMesh(lowerGeometry,new THREE.MeshStandardMaterial({color:"#fff",roughness:1}),trees.length);
  const upper=new THREE.InstancedMesh(upperGeometry,new THREE.MeshStandardMaterial({color:"#fff",roughness:1}),trees.length);
  const reedStems=new THREE.InstancedMesh(reedGeometry,new THREE.MeshStandardMaterial({color:"#fff",roughness:.9}),reeds.length*3);
  const dummy=new THREE.Object3D();
  trees.forEach((p,i)=>{
   const ground=terrainHeight(p.x,p.z),height=3.9+(.5+.5*Math.sin(p.x*3.1+p.z))*2.2,radius=.78+(.5+.5*Math.cos(p.z*2.7))*.32;
   dummy.position.set(p.x,ground+height*.24,p.z);dummy.rotation.set(0,Math.sin(p.x+p.z)*.18,0);dummy.scale.set(radius,height/4,radius);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x,ground+height*.68,p.z);dummy.scale.set(radius*1.08,height/4,radius*1.08);dummy.updateMatrix();lower.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x,ground+height*1.02,p.z);dummy.scale.set(radius*.82,height/4*.88,radius*.82);dummy.updateMatrix();upper.setMatrixAt(i,dummy.matrix);
   const shade=.78+.22*(.5+.5*Math.sin(p.x*2+p.z));
   trunks.setColorAt(i,new THREE.Color("#73573c").multiplyScalar(shade));lower.setColorAt(i,new THREE.Color(index===2?"#344a32":"#38563b").multiplyScalar(shade));upper.setColorAt(i,new THREE.Color(index===2?"#52633a":"#496b45").multiplyScalar(shade));
  });
  let ri=0;
  reeds.forEach(p=>{for(let j=0;j<3;j++){
   const a=p.x*17+p.z*11+j*2.094,off=.1+.09*((Math.sin(a*3)+1)*.5),x=p.x+Math.cos(a)*off,z=p.z+Math.sin(a)*off;
   const ground=terrainHeight(x,z),height=.75+(.5+.5*Math.sin(p.x*9+p.z*7+j*3))*.9;
   dummy.position.set(x,ground+height*.5,z);dummy.rotation.set(.08*Math.sin(a),0,.17*Math.cos(a));dummy.scale.set(1,height,1);dummy.updateMatrix();reedStems.setMatrixAt(ri,dummy.matrix);
   reedStems.setColorAt(ri,new THREE.Color(j===0?"#87905a":j===1?"#6f8050":"#a09a62"));ri++;
  }});
  trunks.instanceMatrix.needsUpdate=true;lower.instanceMatrix.needsUpdate=true;upper.instanceMatrix.needsUpdate=true;reedStems.instanceMatrix.needsUpdate=true;
  return{trunks,lower,upper,reedStems};
 },[index,trees,reeds,terrainHeight]);
 return <group><primitive object={instances.trunks}/><primitive object={instances.lower}/><primitive object={instances.upper}/><primitive object={instances.reedStems}/></group>;
};
const SurfaceDetails:React.FC<{index:number}>=({index})=>{
 const v=VARIATIONS[index]!,{water}=WORLD_BY_VARIATION[index]!;
 const waves=useMemo(()=>{
  if(v.detail!=="waves")return null;
  const geometry=new THREE.BoxGeometry(1.7,.025,.055),material=new THREE.MeshStandardMaterial({color:"#a4e0e5",roughness:.4,transparent:true,opacity:.42});
  const candidates:THREE.Object3D[]=[];
  for(let x=-8;x<49;x+=3.8)for(let z=-38;z<39;z+=3.2)if(water.isWaterAt(x,z)){
   const d=new THREE.Object3D();d.position.set(x,1.17,z);d.rotation.y=Math.sin(x*.21+z*.13)*.32;d.scale.set(.55+.45*(.5+.5*Math.sin(x+z)),1,1);d.updateMatrix();candidates.push(d);
  }
  const mesh=new THREE.InstancedMesh(geometry,material,candidates.length);candidates.forEach((d,i)=>mesh.setMatrixAt(i,d.matrix));mesh.instanceMatrix.needsUpdate=true;return mesh;
 },[index,water,v.detail]);
 const pads=useMemo(()=>{
  if(v.detail!=="swamp")return null;
  const geometry=new THREE.CircleGeometry(1,8);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshStandardMaterial({color:"#536b3c",roughness:1,side:THREE.DoubleSide});
  const positions:THREE.Object3D[]=[];
  for(let x=-40;x<42;x+=2.4)for(let z=-38;z<39;z+=2.7)if(water.isWaterAt(x,z)&&Math.sin(x*2.3+z*1.7)>.82){
   const o=new THREE.Object3D();o.position.set(x,.96,z);o.rotation.y=Math.sin(x+z);const s=.34+.36*(.5+.5*Math.cos(x*3-z));o.scale.set(s,s,s);o.updateMatrix();positions.push(o);
  }
  const mesh=new THREE.InstancedMesh(geometry,material,positions.length);positions.forEach((p,i)=>mesh.setMatrixAt(i,p.matrix));mesh.instanceMatrix.needsUpdate=true;return mesh;
 },[index,water,v.detail]);
 return <>{waves?<primitive object={waves}/>:null}{pads?<primitive object={pads}/>:null}</>;
};
const Camera:React.FC=()=>{
 const {camera}=useThree();camera.position.set(0,100,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=48;camera.updateProjectionMatrix();}camera.updateMatrixWorld();return null;
};
const Scene:React.FC=()=>{
 const index=Math.min(Math.max(0,useCurrentFrame()),VARIATIONS.length-1),v=VARIATIONS[index]!;
 return <><color attach="background" args={["#aabbb5"]}/><fog attach="fog" args={["#aabbb5",72,155]}/>
  <hemisphereLight args={["#e1e9df","#354536",1.35]}/><ambientLight intensity={.32}/>
  <directionalLight position={[-30,45,20]} intensity={2.15} color="#ffe5c4" castShadow/><directionalLight position={[28,22,-32]} intensity={.55} color="#bad4d6"/>
  <Ground index={index} shoreColor={v.shore} isSwamp={index===2}/><Vegetation index={index}/>
  {v.bodies.map(body=><WaterSurface key={body.id} body={body} color={v.color} roughness={v.roughness} metalness={v.metalness} opacity={v.opacity} shorelineSegments={2}/>)}
  <SurfaceDetails index={index}/><Camera/>
 </>;
};
export const LakesideWaterV1:React.FC=()=>{
 const frame=useCurrentFrame(),index=Math.min(Math.max(0,frame),VARIATIONS.length-1),v=VARIATIONS[index]!;
 const world=WORLD_BY_VARIATION[index]!;
 return <AbsoluteFill style={{background:"#aabbb5"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:[0,100,0],up:[0,0,-1],fov:48,near:.1,far:240}}><Scene/></ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f0e5",font:"700 23px Arial",letterSpacing:2,textShadow:"0 2px 8px #25342d"}}>WATER ENVIRONMENT STUDY · {v.label}</div>
  <div style={{position:"absolute",bottom:24,left:30,color:"#f3f0e5",font:"600 14px Arial",letterSpacing:1,textShadow:"0 2px 8px #25342d"}}>
   {v.bodies.length} WATER BODY{v.bodies.length===1?"":"IES"} · {v.kind.toUpperCase()} · {world.trees.length} LAND TREES · {world.reeds.length} SHORE REEDS · VIEW {index+1}/4
  </div>
 </AbsoluteFill>;
};
