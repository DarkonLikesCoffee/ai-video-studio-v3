import React, {useMemo} from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import {ThreeScene} from "../../shared/three-scene";
import * as THREE from "three";

const palette = {
  plaster: ["#bca88c", "#d0b99a", "#a9947d", "#c7b69e"],
  timber: "#49382c",
  roof: ["#75483b", "#875344", "#5d5550", "#98634a"],
  stone: "#77736a",
  shadow: "#29333a",
};
const seeded = (seed: number) => {
  let n = seed >>> 0;
  return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
};

const GableRoof: React.FC<{width:number;depth:number;height:number;color:string}> = ({width,depth,height,color}) => {
  const geometry=useMemo(()=>{
    const w=width/2,d=depth/2,h=height;
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute([-w,0,-d,w,0,-d,0,h,-d,-w,0,d,w,0,d,0,h,d],3));
    g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);
    g.computeVertexNormals(); return g;
  },[width,depth,height]);
  return <mesh geometry={geometry} castShadow><meshStandardMaterial color={color} roughness={0.92} side={THREE.DoubleSide}/></mesh>;
};

const PointedArch: React.FC<{width:number;height:number;color:string;z?:number}> = ({width,height,color,z=0}) => {
  const geometry=useMemo(()=>{
    const s=new THREE.Shape(), w=width/2, spring=height*0.58;
    s.moveTo(-w,0); s.lineTo(-w,spring); s.quadraticCurveTo(-w*0.9,height*0.98,0,height);
    s.quadraticCurveTo(w*0.9,height*0.98,w,spring); s.lineTo(w,0); s.closePath();
    return new THREE.ShapeGeometry(s,12);
  },[width,height]);
  return <mesh geometry={geometry} position={[0,0,z]}><meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.88}/></mesh>;
};

const Window: React.FC<{x:number;y:number;z:number;flip?:boolean}> = ({x,y,z,flip=false}) => (
  <group position={[x,y,z]}>
    <PointedArch width={0.92} height={1.28} color="#493d32" z={-0.045}/>
    <PointedArch width={0.62} height={1.02} color="#59666a" z={0.025}/>
    <mesh position={[-0.38,0.42,0.09]}><boxGeometry args={[0.12,0.9,0.12]}/><meshStandardMaterial color={flip?"#59402e":"#6b4c37"}/></mesh>
    <mesh position={[0.38,0.42,0.09]}><boxGeometry args={[0.12,0.9,0.12]}/><meshStandardMaterial color={flip?"#59402e":"#6b4c37"}/></mesh>
    <mesh position={[0,-0.05,0.12]}><boxGeometry args={[0.96,0.12,0.18]}/><meshStandardMaterial color="#796c5b"/></mesh>
    <mesh position={[0,1.22,0.06]}><boxGeometry args={[1.02,0.12,0.18]}/><meshStandardMaterial color="#4a392d"/></mesh>
  </group>
);

type HouseData={x:number;z:number;side:number;width:number;depth:number;height:number;floors:number;wall:string;roof:string;seed:number;};
const makeHouses=():HouseData[]=>{
  const random=seeded(44102),items:HouseData[]=[];
  for(const side of [-1,1]) for(let i=0;i<6;i++){
    const z=18-i*7.4+(random()-0.5)*1.5,width=4.1+random()*1.7,depth=6.2+random()*2.2;
    items.push({x:side*(6.4+random()*0.8),z,side,width,depth,height:5.2+random()*2.2,floors:2+(random()>0.55?1:0),wall:palette.plaster[Math.floor(random()*palette.plaster.length)]!,roof:palette.roof[Math.floor(random()*palette.roof.length)]!,seed:Math.floor(random()*100000)});
  }
  return items;
};
const House:React.FC<{house:HouseData}> = ({house})=>{
  const floorH=house.height/house.floors,random=seeded(house.seed),windows=[];
  for(let floor=0;floor<house.floors;floor++) for(let col=0;col<2;col++) windows.push({x:(col===0?-1:1)*house.width*0.24,y:1.15+floor*floorH,z:house.depth/2+0.07,flip:random()>0.5});
  const timber=house.seed%3!==0;
  return <group position={[house.x,0,house.z]} rotation={[0,house.side===1?-Math.PI/2:Math.PI/2,0]}>
    <mesh position={[0,house.height/2,0]} castShadow receiveShadow><boxGeometry args={[house.width,house.height,house.depth]}/><meshStandardMaterial color={house.wall} roughness={0.96}/></mesh>
    <mesh position={[0,0.42,house.depth/2+0.07]}><boxGeometry args={[house.width+0.18,0.84,0.2]}/><meshStandardMaterial color="#82796b" roughness={1}/></mesh>
    {windows.map((w,i)=><Window key={i} {...w}/>)}
    <mesh position={[0,1.12,house.depth/2+0.12]}><boxGeometry args={[1.12,2.1,0.2]}/><meshStandardMaterial color="#49372b"/></mesh>
    <mesh position={[0,2.22,house.depth/2+0.23]}><boxGeometry args={[1.3,0.14,0.25]}/><meshStandardMaterial color="#6e5a46"/></mesh>
    {timber&&<group>
      <mesh position={[0,house.height*0.34,house.depth/2+0.1]}><boxGeometry args={[house.width+0.12,0.18,0.18]}/><meshStandardMaterial color={palette.timber}/></mesh>
      <mesh position={[0,house.height*0.69,house.depth/2+0.1]}><boxGeometry args={[house.width+0.12,0.18,0.18]}/><meshStandardMaterial color={palette.timber}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*(house.width/2-0.12),house.height/2,house.depth/2+0.11]}><boxGeometry args={[0.2,house.height,0.2]}/><meshStandardMaterial color={palette.timber}/></mesh>)}
      <mesh position={[0,house.height*0.51,house.depth/2+0.13]} rotation={[0,0,0.72]}><boxGeometry args={[0.16,house.height*0.36,0.16]}/><meshStandardMaterial color={palette.timber}/></mesh>
      <mesh position={[0,house.height*0.51,house.depth/2+0.13]} rotation={[0,0,-0.72]}><boxGeometry args={[0.16,house.height*0.36,0.16]}/><meshStandardMaterial color={palette.timber}/></mesh>
    </group>}
    <group position={[0,house.height,0]}><GableRoof width={house.width+0.9} depth={house.depth+0.8} height={house.width*0.36} color={house.roof}/></group>
    <mesh position={[house.width*0.34,house.height+house.width*0.18,-house.depth*0.18]}><boxGeometry args={[0.62,1.8,0.62]}/><meshStandardMaterial color="#85796b"/></mesh>
    <group position={[0,Math.min(house.height-0.5,house.height*0.68),house.depth/2+0.6]}>
      <mesh position={[0,0,0.28]}><boxGeometry args={[1.7,0.14,0.65]}/><meshStandardMaterial color="#76533b"/></mesh>
      {[-0.72,0.72].map(s=><mesh key={s} position={[s,-0.38,0.52]}><boxGeometry args={[0.1,0.78,0.1]}/><meshStandardMaterial color="#49382d"/></mesh>)}
    </group>
  </group>;
};

const Cathedral:React.FC=()=>(
  <group position={[0,0,-55]}>
    {/* Long nave and crossing give the landmark a real building mass, not just a stage facade. */}
    <mesh position={[0,7,-8]} castShadow><boxGeometry args={[15,14,22]}/><meshStandardMaterial color="#b9b09d" roughness={0.94}/></mesh>
    <mesh position={[0,14.2,-8]}><boxGeometry args={[9,1.2,22.5]}/><meshStandardMaterial color="#6e6960" roughness={0.9}/></mesh>
    <group position={[0,14.25,-8]}><GableRoof width={15.8} depth={23.2} height={4.6} color="#55514d"/></group>
    <mesh position={[0,14.1,4.2]}><boxGeometry args={[14.8,0.55,0.65]}/><meshStandardMaterial color="#d0c3aa" roughness={0.95}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*4.8,15.2,4.35]} rotation={[0,0,s*0.52]}><boxGeometry args={[0.22,2.1,0.28]}/><meshStandardMaterial color="#d0c3aa"/></mesh>)}
    <mesh position={[0,8,-17]}><boxGeometry args={[25,13,7]}/><meshStandardMaterial color="#b1a58f" roughness={0.95}/></mesh>
    {[-1,1].map(s=><group key={s} position={[s*7.1,0,0]}>
      <mesh position={[0,9,0]} castShadow><boxGeometry args={[3.5,18,4.2]}/><meshStandardMaterial color="#c6baa4" roughness={0.9}/></mesh>
      <mesh position={[0,19,0]}><coneGeometry args={[2.5,4.5,4]}/><meshStandardMaterial color="#5b5550" roughness={0.9}/></mesh>
      <mesh position={[0,22,0]}><sphereGeometry args={[0.18,8,8]}/><meshStandardMaterial color="#9d8b6c" metalness={0.25}/></mesh>
      {[-1,1].map(t=><mesh key={t} position={[t*1.35,9,2.17]}><boxGeometry args={[0.22,13,0.22]}/><meshStandardMaterial color="#8f8575"/></mesh>)}
      <group position={[0,7.2,0]}><PointedArch width={1.55} height={3.5} color="#35434a" z={2.14}/></group>
      <mesh position={[0,17,2.18]}><boxGeometry args={[2.7,0.2,0.22]}/><meshStandardMaterial color="#9c907c"/></mesh>
    </group>)}
    {/* Deep central portal with nested pointed archivolts. */}
    <PointedArch width={3.7} height={6.2} color="#62584b" z={4.58}/>
    <PointedArch width={2.9} height={5.2} color="#302f2c" z={4.66}/>
    <mesh position={[0,2.35,4.78]}><boxGeometry args={[1.9,4.7,0.12]}/><meshStandardMaterial color="#443d36" roughness={1}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*2.7,6,4.5]}><boxGeometry args={[0.72,10,0.9]}/><meshStandardMaterial color="#a69a87"/></mesh>)}
    {/* Rose window surround, glazing and radial stone tracery. */}
    <mesh position={[0,12,4.58]}><circleGeometry args={[2.05,48]}/><meshStandardMaterial color="#8d806c"/></mesh>
    <mesh position={[0,12,4.68]}><circleGeometry args={[1.72,48]}/><meshStandardMaterial color="#42525b"/></mesh>
    <mesh position={[0,12,4.76]}><torusGeometry args={[1.68,0.12,8,48]}/><meshStandardMaterial color="#c3b69e"/></mesh>
    {Array.from({length:8},(_,i)=><mesh key={i} position={[0,12,4.8]} rotation={[0,0,i*Math.PI/4]}><boxGeometry args={[0.13,3.15,0.12]}/><meshStandardMaterial color="#c3b69e"/></mesh>)}
    <mesh position={[0,12,4.82]}><circleGeometry args={[0.48,24]}/><meshStandardMaterial color="#c3b69e"/></mesh>
    {/* Repeating buttresses articulate the long nave side walls. */}
    {[-1,1].map(side=>Array.from({length:5},(_,i)=><group key={side+":"+i} position={[side*7.65,0,-17+i*4.3]}>
      <mesh position={[0,5,0]}><boxGeometry args={[1.3,10,1.6]}/><meshStandardMaterial color="#9d927f"/></mesh>
      <mesh position={[0,10.3,0]}><boxGeometry args={[1.8,0.7,2]}/><meshStandardMaterial color="#c0b49c"/></mesh>
    </group>))}
    {[-1,1].map(s=><mesh key={s} position={[s*3.1,7,4.7]}><boxGeometry args={[0.32,12,0.5]}/><meshStandardMaterial color="#a69a87"/></mesh>)}
  </group>
);

const Street:React.FC=()=>{
  const stones=useMemo(()=>{const random=seeded(993);return Array.from({length:900},()=>({x:(random()-0.5)*9.4,z:-50+random()*76,w:0.18+random()*0.38,d:0.22+random()*0.48,shade:0.75+random()*0.35}));},[]);
  return <group>
    <mesh position={[0,-0.18,-10]}><boxGeometry args={[10,0.3,90]}/><meshStandardMaterial color="#827d73" roughness={1}/></mesh>
    {stones.map((p,i)=><mesh key={i} position={[p.x,-0.005,p.z]} rotation={[0,(i%3)*0.12,0]}><boxGeometry args={[p.w,0.06,p.d]}/><meshStandardMaterial color={new THREE.Color("#77746d").multiplyScalar(p.shade)} roughness={1}/></mesh>)}
    <mesh position={[0,-0.22,-37]}><boxGeometry args={[38,0.22,30]}/><meshStandardMaterial color="#898276" roughness={1}/></mesh>
  </group>;
};
const Market:React.FC=()=>(
  <group position={[0,0,-21]}>
    {[-3.4,3.4].map((x,i)=><group key={i} position={[x,0,0]}>
      <mesh position={[0,1.35,0]}><boxGeometry args={[2.6,0.22,1.8]}/><meshStandardMaterial color="#76533b"/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*1.1,2.1,0]}><cylinderGeometry args={[0.07,0.07,1.5,6]}/><meshStandardMaterial color="#49382d"/></mesh>)}
      <mesh position={[0,2.85,0]} rotation={[0,0.04,0]}><boxGeometry args={[3.05,0.12,2.25]}/><meshStandardMaterial color={i===0?"#9a5945":"#a68a50"}/></mesh>
      <mesh position={[0,2.5,0]}><boxGeometry args={[2.8,0.14,2]}/><meshStandardMaterial color={i===0?"#9a5945":"#a68a50"}/></mesh>
      <mesh position={[0,3.05,0]} rotation={[i===0?-0.12:0.12,0,0]}><boxGeometry args={[3.25,0.12,2.45]}/><meshStandardMaterial color={i===0?"#8b4639":"#b18d4e"} roughness={0.98} side={THREE.DoubleSide}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*1.22,2.15,0.82]}><boxGeometry args={[0.09,1.85,0.09]}/><meshStandardMaterial color="#49382d"/></mesh>)}
      <mesh position={[0,2.2,-1.02]}><boxGeometry args={[2.7,1.5,0.08]}/><meshStandardMaterial color="#49382d"/></mesh>
      {Array.from({length:5},(_,j)=><mesh key={j} position={[-0.9+j*0.42,1.55,0.1]}><sphereGeometry args={[0.16,8,6]}/><meshStandardMaterial color={(["#a64f3d","#c28a36","#71834f"] as const)[j%3]!}/></mesh>)}
    </group>)}
  </group>
);

const CameraMove:React.FC=()=>{
  const frame=useCurrentFrame(),{durationInFrames}=useVideoConfig(),{camera}=useThree();
  const path=useMemo(()=>new THREE.CatmullRomCurve3([new THREE.Vector3(0,4.2,25),new THREE.Vector3(-0.7,4.4,13),new THREE.Vector3(0.9,4.1,1),new THREE.Vector3(0,4.7,-12),new THREE.Vector3(0,5.8,-6)]),[]);
  const look=useMemo(()=>new THREE.CatmullRomCurve3([new THREE.Vector3(0,4,-5),new THREE.Vector3(0,4.3,-17),new THREE.Vector3(0,5,-31),new THREE.Vector3(0,7.5,-58)]),[]);
  const t=THREE.MathUtils.clamp(frame/Math.max(1,durationInFrames-1),0,1);
  camera.position.copy(path.getPoint(t));camera.lookAt(look.getPoint(t));camera.updateMatrixWorld();return null;
};
const CityWorld:React.FC=()=>{
  const houses=useMemo(makeHouses,[]);
  return <ThreeScene background="#b7c1c3" fog="#b7c1c3" cameraFrom={[0,4.2,25]} cameraTo={[0,5.8,-6]} durationInFrames={450}>
    <hemisphereLight args={["#dce8e7","#78634d",0.85]}/>
    <directionalLight position={[-14,22,10]} intensity={1.65} color="#ffe0b4"/>
    <directionalLight position={[8,12,-30]} intensity={0.55} color="#b4c9d4"/>
    <Street/>{houses.map((house,i)=><House key={i} house={house}/>)}
    <Market/><Cathedral/><CameraMove/>
  </ThreeScene>;
};
export const MedievalCity:React.FC=()=> <CityWorld/>;
