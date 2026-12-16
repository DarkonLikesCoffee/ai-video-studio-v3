import React,{useMemo} from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createEnvironmentWorldFields} from "../../shared/world/environment-world.ts";
import {createWaterWorldFields,createWaterTerrainHeightAt,type WaterBodyDefinition} from "../../shared/world/water-world.ts";
import {scatterLayer} from "../../shared/world/scatter.ts";
import {createSeededRandom} from "../../shared/three/core/seeded-random.ts";
import {EnvironmentAssetBatch} from "../../shared/three/environment/EnvironmentAssetBatch.tsx";
import type {EnvironmentAssetInstance} from "../../shared/world/environment-asset-types.ts";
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
  const r=1+.13*Math.sin(3*a+seed)+.065*Math.cos(5*a-seed*.7)+.035*Math.sin(9*a+seed*.4)+.018*Math.cos(13*a+seed*.2);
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
// Minecraft-inspired swamp hydrology: broad, shallow pools and short connecting sloughs,
 // with irregular muddy islands between them rather than one dominant river.
const swampBodies:WaterBodyDefinition[]=[
 ellipse("swamp-pool-west",-33,-25,7.8,5.6,"swamp",.82,-.24,2.1),
 ellipse("swamp-pool-northwest",-15,-25,6.1,4.2,"swamp",.82,-.22,3.4),
 ellipse("swamp-pool-north",-1,-31,7.1,4.7,"swamp",.82,-.24,4.1),
 ellipse("swamp-pool-east",27,-23,8.2,5.8,"swamp",.82,-.24,5.2),
 ellipse("swamp-pool-centerwest",-27,1,7.2,5.1,"swamp",.82,-.2,6.3),
 ellipse("swamp-pool-center",0,1,8.8,6.1,"swamp",.82,-.24,7.4),
 ellipse("swamp-pool-centereast",29,5,7.1,5.2,"swamp",.82,-.22,8.5),
 ellipse("swamp-pool-southwest",-27,29,8.1,5.7,"swamp",.82,-.24,9.6),
 ellipse("swamp-pool-south",0,29,7.3,4.8,"swamp",.82,-.2,10.7),
 ellipse("swamp-pool-southeast",29,29,8.3,5.5,"swamp",.82,-.24,11.8),
 channel("swamp-sluice-west",[ {x:-43,z:-11},{x:-38,z:-8},{x:-34,z:-4},{x:-33,z:-1} ],1.15,.82,-.18),
 channel("swamp-sluice-east",[ {x:9,z:8},{x:14,z:11},{x:18,z:16},{x:20,z:20} ],1.05,.82,-.18)
];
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
 {id:"swamp",label:"03 · SHALLOW SWAMP & MARSH",kind:"swamp" as const,bodies:swampBodies,color:"#4c6a58",roughness:.72,metalness:0,opacity:.86,shore:"#75634a",trees:76,reeds:430,reedBand:6.5,detail:"swamp" as const},
 {id:"ocean",label:"04 · OPEN COASTAL OCEAN",kind:"ocean" as const,bodies:[oceanCoast],color:"#087fa7",roughness:.2,metalness:.06,opacity:.98,shore:"#d5c49a",trees:38,reeds:45,reedBand:2.2,detail:"waves" as const},
] as const;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const variationAt=(frame:number)=>VARIATIONS[Math.min(Math.max(0,frame),VARIATIONS.length-1)]!;
const worldFor=(variation:typeof VARIATIONS[number])=>{
 const water=createWaterWorldFields({bodies:[...variation.bodies],shorelineBand:variation.reedBand});
 const swampBase=(x:number,z:number)=>.14*Math.sin(x*.12+z*.035)+.11*Math.cos(z*.16-x*.055)+.06*Math.sin((x+z)*.27)+.22*Math.pow(Math.max(0,Math.sin(x*.19+z*.08)*Math.cos(z*.17-x*.11)),2)+.18*Math.exp(-((x+18)**2/115+(z-12)**2/75))+.16*Math.exp(-((x-17)**2/90+(z+11)**2/65));
 const terrainHeight=createWaterTerrainHeightAt(water,variation.id==="swamp"?swampBase:(x,z)=>fields.heightAt(x,z),variation.id==="swamp"?3.4:4.5);
 const treeCandidates=scatterLayer(fields,{count:variation.trees,attempts:24000,seed:7712,cellSize:2.5,neighbourCells:3,minimumSpacing:3.3,densityAcceptance:{mode:"fixed",probability:.94},corridorClearance:0,heightOffset:0,placementRadius:1.1,excludeAt:(x,z)=>variation.id==="swamp"?water.signedShoreDistanceAt(x,z)<-7:water.signedShoreDistanceAt(x,z)>-5.2});
 const trees=variation.id==="swamp"?treeCandidates.filter(p=>Math.sin(p.x*.115+p.z*.035)*Math.cos(p.z*.13-p.x*.055)+.32*Math.sin(p.x*.23-p.z*.16)>-.22):treeCandidates;
 const reedCandidates=scatterLayer(fields,{count:variation.reeds,attempts:52000,seed:1942,cellSize:.65,neighbourCells:2,minimumSpacing:.62,densityAcceptance:{mode:"fixed",probability:1},corridorClearance:0,heightOffset:0,placementRadius:.18,excludeAt:(x,z)=>{const d=water.signedShoreDistanceAt(x,z);return !(d<-.25&&d>-variation.reedBand);}});
 const reeds=variation.id==="swamp"?reedCandidates.filter(p=>Math.sin(p.x*.31+p.z*.12)*Math.cos(p.z*.27-p.x*.09)>.04):reedCandidates;
 const treeRandom=createSeededRandom(44217),treeGroups=new Map<string,EnvironmentAssetInstance[]>();
 const treeIds=["stylized-nature/common-tree-2","stylized-nature/common-tree-4"];
 for(const point of trees){
  const id=treeIds[Math.floor(treeRandom()*treeIds.length)]!,items=treeGroups.get(id)??[];
  const foliage=["#687b45","#77864b","#536b3e"][Math.floor(treeRandom()*3)]!;
  items.push({position:[point.x,terrainHeight(point.x,point.z)-.04,point.z],rotation:treeRandom()*Math.PI*2,scale:.88+treeRandom()*.48,foliageColor:foliage});
  treeGroups.set(id,items);
 }
 const swampTreeBatches=[...treeGroups.entries()].map(([id,instances])=>({id,instances}));
 return{water,terrainHeight,trees,reeds,swampTreeBatches};
};
const WORLD_BY_VARIATION=VARIATIONS.map(worldFor);
const Ground:React.FC<{index:number;shoreColor:string;isSwamp:boolean}>=({index,shoreColor,isSwamp})=>{
 const {terrainHeight,water}=WORLD_BY_VARIATION[index]!;
 const geometry=useMemo(()=>{
  const g=new THREE.PlaneGeometry(isSwamp?220:96,isSwamp?200:84,isSwamp?260:220,isSwamp?240:192);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute,colors:number[]=[];
  const low=new THREE.Color(isSwamp?"#424a35":"#40563f"),high=new THREE.Color(isSwamp?"#65704b":"#697c53");
  const moss=new THREE.Color(isSwamp?"#68734b":"#82836a"),soil=new THREE.Color(isSwamp?"#554536":"#685441"),silt=new THREE.Color(isSwamp?"#79694e":shoreColor),clay=new THREE.Color("#8a7957"),peat=new THREE.Color("#343f32");
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h);
   const d=water.signedShoreDistanceAt(x,z),density=fields.densityAt(x,z);
   const variation=.5+.5*Math.sin(x*.13+Math.sin(z*.09)*1.8)*Math.cos(z*.12-x*.03);
   const mottling=.5+.5*Math.sin(x*.31+Math.cos(z*.22)*2.4)*Math.cos(z*.27-x*.08);
   const c=low.clone().lerp(high,smooth(.2,.8,density));
   c.lerp(moss,smooth(.25,.95,variation)*.2);
   if(isSwamp){
    c.lerp(soil,smooth(-7,-.15,d)*(.46+.2*mottling));
    c.lerp(peat,smooth(.58,.94,mottling)*.24*(1-smooth(-.8,2.4,d)));
    c.lerp(silt,smooth(-.5,2.1,d)*.34);
    if(water.isWaterAt(x,z))c.lerp(clay,.22+.24*mottling);
    c.lerp(new THREE.Color("#3e4930"),Math.max(0,Math.sin(x*.19+z*.12)*Math.cos(z*.17-x*.09))*.18);
    c.lerp(new THREE.Color("#8a7955"),Math.max(0,Math.sin(x*.075-z*.11)*Math.cos(z*.09+x*.06))*.1);
   }else{c.lerp(soil,smooth(-3,-.2,d)*.4);c.lerp(silt,smooth(-.3,2.4,d)*.42);}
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
const SwampVegetation:React.FC=()=>{
 const {water,terrainHeight,reeds,swampTreeBatches}=WORLD_BY_VARIATION[2]!;
 const plants=useMemo(()=>{
  const common={attempts:28000,cellSize:1.2,neighbourCells:2,minimumSpacing:1.05,densityAcceptance:{mode:"fixed" as const,probability:1},corridorClearance:0,heightOffset:0,placementRadius:.42,excludeAt:(x:number,z:number)=>{const d=water.signedShoreDistanceAt(x,z);return !(d<-.45&&d>-7.5);}};
  const grass=scatterLayer(fields,{...common,count:220,seed:9182,minimumSpacing:.78});
  const ferns=scatterLayer(fields,{...common,count:52,seed:9183,minimumSpacing:1.75,cellSize:1.8,placementRadius:.8});
  const mushrooms=scatterLayer(fields,{...common,count:26,seed:9184,minimumSpacing:2.35,cellSize:2.4,placementRadius:.5});
  const batch=(id:string,points:typeof grass,min:number,max:number,seed:number)=>{
   const random=createSeededRandom(seed);
   return{id,instances:points.map(p=>({position:[p.x,terrainHeight(p.x,p.z),p.z] as [number,number,number],rotation:random()*Math.PI*2,scale:min+random()*(max-min)}))};
  };
  return[
   batch("stylized-nature/grass-common-tall",grass,.58,1.12,9185),
   batch("stylized-nature/fern-1",ferns,.3,.52,9186),
   batch("stylized-nature/mushroom-common",mushrooms,.7,1.25,9187),
  ];
 },[water,terrainHeight]);
 const seagrass=useMemo(()=>{
  const geometry=new THREE.ConeGeometry(.055,.78,5);
  const material=new THREE.MeshStandardMaterial({color:"#71845a",roughness:1,side:THREE.DoubleSide});
  const candidates:THREE.Object3D[]=[];
  const random=createSeededRandom(66127);
  for(let x=-42;x<=42;x+=2.65)for(let z=-36;z<=36;z+=2.85){
   const px=x+(random()-.5)*1.1,pz=z+(random()-.5)*1.1,body=water.bodyAt(px,pz);
   if(body&&body.surfaceElevation-(body.bedElevation??0)>=.48&&random()<.42){
    const bed=body.bedElevation??-.2,height=.48+random()*.42;
    for(let blade=0;blade<3;blade++){
     const angle=random()*Math.PI*2,offset=.09+random()*.08,o=new THREE.Object3D();
     o.position.set(px+Math.cos(angle)*offset,bed+height*.5,pz+Math.sin(angle)*offset);
     o.rotation.set(.12*Math.sin(angle),0,.12*Math.cos(angle));o.scale.set(.7+random()*.5,height/.78,.7+random()*.5);o.updateMatrix();candidates.push(o);
    }
   }
  }
  const mesh=new THREE.InstancedMesh(geometry,material,candidates.length);
  candidates.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new THREE.Color(["#667d4d","#7c8e5a","#526d4b"][i%3]!));});
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;return mesh;
 },[water,terrainHeight]);
 const vines=useMemo(()=>{
  const count=swampTreeBatches.reduce((sum,b)=>sum+b.instances.length,0)*4;
  const geometry=new THREE.CylinderGeometry(.018,.032,1,5);
  const material=new THREE.MeshStandardMaterial({color:"#526c39",roughness:1});
  const mesh=new THREE.InstancedMesh(geometry,material,count),dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),start=new THREE.Vector3(),end=new THREE.Vector3(),dir=new THREE.Vector3();
  const random=createSeededRandom(44218);let index=0;
  for(const batch of swampTreeBatches)for(const tree of batch.instances){
   const [x,y,z]=tree.position,scale=tree.scale;
   for(let j=0;j<4;j++){
    const angle=tree.rotation+j*Math.PI*.5+(random()-.5)*.45,radius=.85*scale;
    start.set(x+Math.cos(angle)*radius,y+(5.8+random()*.7)*scale,z+Math.sin(angle)*radius);
    end.set(x+Math.cos(angle)*(radius+.18),y+(1.9+random()*1.8)*scale,z+Math.sin(angle)*(radius+.18));
    dir.subVectors(end,start);dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());dummy.scale.set(1,dir.length(),1);dummy.updateMatrix();mesh.setMatrixAt(index++,dummy.matrix);
   }
  }
  mesh.count=index;mesh.instanceMatrix.needsUpdate=true;return mesh;
 },[swampTreeBatches]);
 const lilyPads=useMemo(()=>{
  const shape=new THREE.Shape(),r=1,start=.52,end=Math.PI*2-.52;
  shape.moveTo(0,0);shape.lineTo(r*Math.cos(start),r*Math.sin(start));shape.absarc(0,0,r,start,end,false);shape.lineTo(0,0);shape.closePath();
  const geometry=new THREE.ShapeGeometry(shape,16);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshStandardMaterial({color:"#748b4b",roughness:.92,side:THREE.DoubleSide});
  const candidates:THREE.Object3D[]=[];
  const random=createSeededRandom(77831);
  for(let x=-42;x<=42;x+=2.8)for(let z=-36;z<=36;z+=2.9){
   const px=x+(random()-.5)*1.3,pz=z+(random()-.5)*1.3;
   if(water.isWaterAt(px,pz)&&random()<.48){
    const o=new THREE.Object3D(),s=.68+random()*.55;
    o.position.set(px,.864+random()*.018,pz);o.rotation.y=random()*Math.PI*2;o.scale.set(s,s,s);o.updateMatrix();candidates.push(o);
   }
  }
  const mesh=new THREE.InstancedMesh(geometry,material,candidates.length);
  candidates.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new THREE.Color(["#718448","#82924e","#62763f"][i%3]!));});
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;return mesh;
 },[water]);
 const cattails=useMemo(()=>{
  const random=createSeededRandom(9917),perPoint=2,count=reeds.length*perPoint;
  const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.035,1,5),new THREE.MeshStandardMaterial({color:"#657747",roughness:1}),count);
  const heads=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.065,.28,6),new THREE.MeshStandardMaterial({color:"#60452e",roughness:1}),count);
  const leaves=new THREE.InstancedMesh(new THREE.ConeGeometry(.075,1.15,5),new THREE.MeshStandardMaterial({color:"#87904d",roughness:1}),count*2);
  const dummy=new THREE.Object3D();let index=0,leafIndex=0;
  reeds.forEach(p=>{for(let j=0;j<perPoint;j++){
   const angle=random()*Math.PI*2,offset=.18+random()*.28,x=p.x+Math.cos(angle)*offset,z=p.z+Math.sin(angle)*offset;
   const ground=terrainHeight(x,z),height=1.25+random()*.75;
   dummy.position.set(x,ground+height*.5,z);dummy.rotation.set(.07*Math.sin(angle),0,.1*Math.cos(angle));dummy.scale.set(1,height,1);dummy.updateMatrix();stems.setMatrixAt(index,dummy.matrix);
   dummy.position.set(x,ground+height+.1,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();heads.setMatrixAt(index,dummy.matrix);
   for(let k=0;k<2;k++){
    const side=angle+k*Math.PI;
    dummy.position.set(x+Math.cos(side)*.12,ground+height*.34,z+Math.sin(side)*.12);dummy.rotation.set(.12*Math.sin(side),0,-Math.cos(side)*.28);dummy.scale.set(1,.8+random()*.4,1);dummy.updateMatrix();leaves.setMatrixAt(leafIndex++,dummy.matrix);
   }
   index++;
  }});
  stems.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;return{stems,heads,leaves};
 },[reeds,terrainHeight]);
 const logs=useMemo(()=>{
  const geometry=new THREE.CylinderGeometry(.18,.22,1,7),material=new THREE.MeshStandardMaterial({color:"#59412e",roughness:1});
  const mesh=new THREE.InstancedMesh(geometry,material,6),dummy=new THREE.Object3D();
  const positions:[number,number][]=[[-37,-12],[-12,-5],[14,-14],[35,14],[-9,36],[40,-1]];
  positions.forEach(([x,z],i)=>{
   const y=water.surfaceElevationAt(x,z)??terrainHeight(x,z);
   dummy.position.set(x,y-.05,z);dummy.rotation.set(Math.PI/2,0,i*.73);dummy.scale.set(1,1,3+((i%3)*.65));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;return mesh;
 },[water,terrainHeight]);
 return <group>
  {swampTreeBatches.map(batch=><EnvironmentAssetBatch key={batch.id} id={batch.id} instances={batch.instances} tintFoliage/>)}
  {plants.map(batch=><EnvironmentAssetBatch key={batch.id} id={batch.id} instances={batch.instances}/>)}
  <primitive object={seagrass}/>
  <primitive object={vines}/>
  <primitive object={lilyPads}/>
  <primitive object={cattails.stems}/><primitive object={cattails.heads}/><primitive object={cattails.leaves}/>
  <primitive object={logs}/>
 </group>;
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
 return <>{waves?<primitive object={waves}/>:null}</>;
};
const Camera:React.FC=()=>{
 const {camera}=useThree(),index=Math.min(Math.max(0,useCurrentFrame()),VARIATIONS.length-1);
 if(index===2){camera.position.set(47,43,56);camera.up.set(0,1,0);camera.lookAt(0,0,0);}
 else{camera.position.set(0,100,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);}
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=index===2?50:48;camera.updateProjectionMatrix();}camera.updateMatrixWorld();return null;
};
const SwampRipples:React.FC=()=>{
 const frame=useCurrentFrame(),{water}=WORLD_BY_VARIATION[2]!;
 const ripples=useMemo(()=>{
  const result:{x:number;z:number;phase:number}[]=[],random=createSeededRandom(66231);
  for(let x=-40;x<=40;x+=5.2)for(let z=-34;z<=34;z+=5.6){
   const px=x+(random()-.5)*2,pz=z+(random()-.5)*2;
   if(water.isWaterAt(px,pz)&&random()<.36)result.push({x:px,z:pz,phase:Math.floor(random()*96)});
  }
  return result;
 },[water]);
 return <group>{ripples.map((r,i)=>{
  const phase=((frame+r.phase)%96)/96,scale=.24+phase*.9,opacity=.28*(1-phase);
  return <mesh key={i} position={[r.x,.846,r.z]} rotation={[-Math.PI/2,0,0]} scale={[scale,scale,scale]}>
   <ringGeometry args={[.68,.78,24]}/><meshBasicMaterial color="#b5c7b2" transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide}/>
  </mesh>;
 })}</group>;
};
const Scene:React.FC=()=>{
 const index=Math.min(Math.max(0,useCurrentFrame()),VARIATIONS.length-1),v=VARIATIONS[index]!;
 return <><color attach="background" args={["#aabbb5"]}/><fog attach="fog" args={["#aabbb5",68,116]}/>
  <hemisphereLight args={["#e1e9df","#354536",1.35]}/><ambientLight intensity={.32}/>
  <directionalLight position={[-30,45,20]} intensity={2.15} color="#ffe5c4" castShadow/><directionalLight position={[28,22,-32]} intensity={.55} color="#bad4d6"/>
  <Ground index={index} shoreColor={v.shore} isSwamp={index===2}/>{index===2?<SwampVegetation/>:<Vegetation index={index}/>}
  {v.bodies.map(body=><WaterSurface key={body.id} body={body} color={v.color} roughness={v.roughness} metalness={v.metalness} opacity={v.opacity} shorelineSegments={2}/>)}
  <SurfaceDetails index={index}/>{index===2?<SwampRipples/>:null}<Camera/>
 </>;
};
export const LakesideWaterV1:React.FC=()=>{
 const frame=useCurrentFrame(),index=Math.min(Math.max(0,frame),VARIATIONS.length-1),v=VARIATIONS[index]!;
 const world=WORLD_BY_VARIATION[index]!;
 return <AbsoluteFill style={{background:"#aabbb5"}}>
  <ThreeCanvas width={1920} height={1080} camera={{position:[47,43,56],up:[0,1,0],fov:50,near:.1,far:240}}><Scene/></ThreeCanvas>
  <div style={{position:"absolute",top:24,left:30,color:"#f3f0e5",font:"700 23px Arial",letterSpacing:2,textShadow:"0 2px 8px #25342d"}}>WATER ENVIRONMENT STUDY · {v.label}</div>
  <div style={{position:"absolute",bottom:24,left:30,color:"#f3f0e5",font:"600 14px Arial",letterSpacing:1,textShadow:"0 2px 8px #25342d"}}>
   {v.bodies.length} WATER BODY{v.bodies.length===1?"":"IES"} · {v.kind.toUpperCase()} · {world.trees.length} LAND TREES · {world.reeds.length} SHORE REEDS · VIEW {index+1}/4
  </div>
 </AbsoluteFill>;
};
