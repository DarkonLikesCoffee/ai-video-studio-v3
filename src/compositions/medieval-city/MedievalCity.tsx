import React, {useMemo} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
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
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
};

const GableRoof: React.FC<{width: number; depth: number; height: number; color: string}> = ({width, depth, height, color}) => {
  const geometry = useMemo(() => {
    const w = width / 2;
    const d = depth / 2;
    const h = height;
    const vertices = [
      -w,0,-d, w,0,-d, 0,h,-d,
      -w,0,d, w,0,d, 0,h,d,
    ];
    const indices = [0,2,1, 3,4,5, 0,3,5, 0,5,2, 1,2,5, 1,5,4, 0,1,4, 0,4,3];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [width,depth,height]);
  return <mesh geometry={geometry} castShadow>
    <meshStandardMaterial color={color} roughness={0.92} side={THREE.DoubleSide}/>
  </mesh>;
};

const Window: React.FC<{x:number;y:number;z:number;flip?:boolean}> = ({x,y,z,flip=false}) => (
  <group position={[x,y,z]}>
    <mesh position={[0,0,-0.035]}>
      <boxGeometry args={[0.78,1.12,0.12]}/>
      <meshStandardMaterial color="#302d2a" roughness={0.95}/>
    </mesh>
    <mesh position={[0,0,0.035]}>
      <boxGeometry args={[0.54,0.86,0.04]}/>
      <meshStandardMaterial color="#53616a" roughness={0.7}/>
    </mesh>
    {[-1,1].map((s)=><mesh key={s} position={[s*0.39,0,0.09]}>
      <boxGeometry args={[0.16,1.04,0.1]}/>
      <meshStandardMaterial color={flip ? "#59402e" : "#6b4c37"} roughness={1}/>
    </mesh>)}
    <mesh position={[0,-0.49,0.11]}>
      <boxGeometry args={[0.94,0.12,0.2]}/>
      <meshStandardMaterial color="#796c5b" roughness={1}/>
    </mesh>
    <mesh position={[0,0.58,0.04]}>
      <boxGeometry args={[0.96,0.1,0.14]}/>
      <meshStandardMaterial color="#4a392d" roughness={1}/>
    </mesh>
  </group>
);

type HouseData = {x:number;z:number;side:number;width:number;depth:number;height:number;floors:number;wall:string;roof:string;seed:number;};
const makeHouses = (): HouseData[] => {
  const random = seeded(44102);
  const items: HouseData[] = [];
  for (let side of [-1,1]) {
    for (let i=0;i<8;i++) {
      const z = 18 - i*7.4 + (random()-0.5)*1.5;
      const width = 4.1 + random()*1.7;
      const depth = 6.2 + random()*2.2;
      items.push({
        x: side*(6.4 + random()*0.8), z, side, width, depth,
        height: 5.2 + random()*2.2, floors: 2 + (random()>0.55 ? 1:0),
        wall: palette.plaster[Math.floor(random()*palette.plaster.length)]!,
        roof: palette.roof[Math.floor(random()*palette.roof.length)]!,
        seed: Math.floor(random()*100000),
      });
    }
  }
  return items;
};

const House: React.FC<{house:HouseData}> = ({house}) => {
  const floorH = house.height / house.floors;
  const random = seeded(house.seed);
  const windows = [];
  for(let floor=0;floor<house.floors;floor++) {
    for(let col=0;col<2;col++) {
      const x = (col===0 ? -1:1)*house.width*0.24;
      windows.push({x,y:1.15+floor*floorH,z:house.depth/2+0.07,flip:random()>0.5});
    }
  }
  return <group position={[house.x,0,house.z]} rotation={[0,house.side===1 ? -Math.PI/2 : Math.PI/2,0]}>
    <mesh position={[0,house.height/2,0]} castShadow receiveShadow>
      <boxGeometry args={[house.width,house.height,house.depth]}/>
      <meshStandardMaterial color={house.wall} roughness={0.96}/>
    </mesh>
    <group position={[0,house.height,0]}>
      <GableRoof width={house.width+0.5} depth={house.depth+0.5} height={house.width*0.36} color={house.roof}/>
    </group>
    {windows.map((w,i)=><Window key={i} {...w}/>)}
    <mesh position={[0,1.12,house.depth/2+0.1]}>
      <boxGeometry args={[1.15,2.1,0.18]}/>
      <meshStandardMaterial color="#49372b" roughness={1}/>
    </mesh>
    <mesh position={[0,2.22,house.depth/2+0.19]}>
      <boxGeometry args={[1.28,0.14,0.2]}/>
      <meshStandardMaterial color="#6e5a46" roughness={1}/>
    </mesh>
    <mesh position={[house.width*0.34,house.height+house.width*0.18,-house.depth*0.18]}>
      <boxGeometry args={[0.62,1.8,0.62]}/>
      <meshStandardMaterial color="#85796b" roughness={1}/>
    </mesh>
    <mesh position={[0,0.2,house.depth/2+0.12]}>
      <boxGeometry args={[house.width*0.9,0.28,0.24]}/>
      <meshStandardMaterial color="#756b5e" roughness={1}/>
    </mesh>
  </group>;
};

const Cathedral: React.FC = () => (
  <group position={[0,0,-43]}>
    <mesh position={[0,7,0]} castShadow>
      <boxGeometry args={[15,14,9]}/>
      <meshStandardMaterial color="#b9b09d" roughness={0.94}/>
    </mesh>
    <mesh position={[0,15,0]}>
      <boxGeometry args={[8,2,9.5]}/>
      <meshStandardMaterial color="#a89d8a" roughness={1}/>
    </mesh>
    {[-1,1].map((s)=><group key={s} position={[s*7.1,0,0]}>
      <mesh position={[0,9,0]} castShadow>
        <boxGeometry args={[3.5,18,4.2]}/>
        <meshStandardMaterial color="#c6baa4" roughness={0.9}/>
      </mesh>
      <mesh position={[0,19,0]}>
        <coneGeometry args={[2.5,4.5,4]}/>
        <meshStandardMaterial color="#5b5550" roughness={0.9}/>
      </mesh>
      <mesh position={[0,22,0]}>
        <sphereGeometry args={[0.18,8,8]}/>
        <meshStandardMaterial color="#9d8b6c" metalness={0.25}/>
      </mesh>
      <mesh position={[0,8,2.16]}>
        <boxGeometry args={[1.1,2.2,0.12]}/>
        <meshStandardMaterial color="#343c40" roughness={0.8}/>
      </mesh>
    </group>)}
    <mesh position={[0,7,4.62]}>
      <boxGeometry args={[2.2,4.1,0.2]}/>
      <meshStandardMaterial color="#443d36" roughness={1}/>
    </mesh>
    <mesh position={[0,12,4.7]}>
      <circleGeometry args={[1.55,32]}/>
      <meshStandardMaterial color="#45515a" roughness={0.7}/>
    </mesh>
    <mesh position={[0,12,4.82]}>
      <circleGeometry args={[1.15,12]}/>
      <meshStandardMaterial color="#b6a98f" roughness={0.9}/>
    </mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*5.2,7,4.62]}>
      <boxGeometry args={[0.75,7.8,0.6]}/>
      <meshStandardMaterial color="#a69a87" roughness={1}/>
    </mesh>)}
    {Array.from({length:5},(_,i)=><mesh key={i} position={[(i-2)*2.1,2.5,4.65]}>
      <boxGeometry args={[0.9,2.6,0.18]}/>
      <meshStandardMaterial color="#3b4142" roughness={0.8}/>
    </mesh>)}
  </group>
);

const Street: React.FC = () => {
  const stones = useMemo(()=>{
    const random=seeded(993);
    return Array.from({length:900},()=>({
      x:(random()-0.5)*9.4,z:-50+random()*76,
      w:0.18+random()*0.38,d:0.22+random()*0.48,
      shade:0.75+random()*0.35,
    }));
  },[]);
  return <group>
    <mesh position={[0,-0.18,-10]}>
      <boxGeometry args={[10,0.3,90]}/>
      <meshStandardMaterial color="#827d73" roughness={1}/>
    </mesh>
    {stones.map((p,i)=><mesh key={i} position={[p.x,-0.005,p.z]} rotation={[0,(i%3)*0.12,0]}>
      <boxGeometry args={[p.w,0.06,p.d]}/>
      <meshStandardMaterial color={new THREE.Color("#77746d").multiplyScalar(p.shade)} roughness={1}/>
    </mesh>)}
  </group>;
};

const Market: React.FC = () => (
  <group position={[0,0,-21]}>
    {[-3.4,3.4].map((x,i)=><group key={i} position={[x,0,0]}>
      <mesh position={[0,1.6,0]}>
        <boxGeometry args={[2.6,0.22,1.8]}/>
        <meshStandardMaterial color="#76533b" roughness={1}/>
      </mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*1.1,2.4,0]}>
        <cylinderGeometry args={[0.07,0.07,1.6,6]}/>
        <meshStandardMaterial color="#49382d"/>
      </mesh>)}
      <mesh position={[0,3.05,0]}>
        <boxGeometry args={[2.9,0.12,2.1]}/>
        <meshStandardMaterial color={i===0 ? "#9a5945":"#a68a50"}/>
      </mesh>
      <mesh position={[0,2.75,0]}>
        <boxGeometry args={[2.8,0.16,2]}/>
        <meshStandardMaterial color={i===0 ? "#9a5945":"#a68a50"}/>
      </mesh>
    </group>)}
  </group>
);

const CameraMove: React.FC = () => {
  const frame=useCurrentFrame();
  const {durationInFrames}=useVideoConfig();
  const {camera}=useThree();
  const path=useMemo(()=>new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,4.2,25),
    new THREE.Vector3(-0.7,4.4,13),
    new THREE.Vector3(0.9,4.1,1),
    new THREE.Vector3(0,4.7,-12),
    new THREE.Vector3(0,5.1,-28),
  ]),[]);
  const look=useMemo(()=>new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,4,-5),
    new THREE.Vector3(0,4.3,-17),
    new THREE.Vector3(0,5,-31),
    new THREE.Vector3(0,7,-46),
  ]),[]);
  const t=THREE.MathUtils.clamp(frame/Math.max(1,durationInFrames-1),0,1);
  camera.position.copy(path.getPoint(t));
  camera.lookAt(look.getPoint(t));
  camera.updateMatrixWorld();
  return null;
};

const CityWorld: React.FC = () => {
  const houses=useMemo(makeHouses,[]);
  return <ThreeCanvas width={1920} height={1080} camera={{position:[0,4.2,25],fov:57,near:0.1,far:150}}>
    <color attach="background" args={["#9eafba"]}/>
    <fog attach="fog" args={["#b7b7ad",48,112]}/>
    <hemisphereLight args={["#dce8f0","#796a57",1.65]}/>
    <ambientLight intensity={0.42}/>
    <directionalLight position={[-22,28,12]} intensity={2.15} color="#ffe0b0"/>
    <directionalLight position={[16,12,-30]} intensity={0.55} color="#c7d7e2"/>
    <Street/>
    {houses.map((house,i)=><House key={i} house={house}/>)}
    <Market/>
    <Cathedral/>
    <CameraMove/>
  </ThreeCanvas>;
};

export const MedievalCity: React.FC = () => <CityWorld/>;
