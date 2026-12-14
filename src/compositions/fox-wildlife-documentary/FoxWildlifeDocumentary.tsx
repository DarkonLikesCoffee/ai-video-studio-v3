import React, {useMemo} from "react";
import * as THREE from "three";
import {useCurrentFrame, AbsoluteFill, staticFile, interpolate} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import {WordCaptions} from "../../shared/captions/WordCaptions";
import {narrationWords, speechIntervals} from "../../generated/fox-wildlife-documentary-narration";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {AssetModel} from "../../shared/assets/AssetModel";

export const FOX_DURATION = 1080;
export const FOX_FPS = 30;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const seeded = (seed: number) => {
  let value = seed | 0;
  return () => {
    value = (value + 0x6D2B79F5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const groundHeight = (x: number, z: number) =>
  0.20 * Math.sin(x * 0.28 + z * 0.08) +
  0.11 * Math.sin(z * 0.31 - x * 0.19) +
  0.05 * Math.cos(x * 0.68 + z * 0.17);

const SkyDome: React.FC = () => {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying float vHeight;
      void main() {
        vHeight = normalize(position).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHeight;
      void main() {
        float horizon = smoothstep(-0.22, 0.72, vHeight);
        vec3 low = vec3(0.66, 0.76, 0.68);
        vec3 high = vec3(0.19, 0.34, 0.34);
        vec3 color = mix(low, high, horizon);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  }), []);
  return <mesh>
    <sphereGeometry args={[125, 32, 20]} />
    <primitive object={material} attach="material" />
  </mesh>;
};

const ForestFloor: React.FC = () => {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(80, 148, 88, 132);
    mesh.rotateX(-Math.PI / 2);
    const positions = mesh.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      positions.setY(i, groundHeight(x, z));
      const moss = 0.5 + 0.5 * Math.sin(x * 0.19 + z * 0.13);
      const light = 0.5 + 0.5 * Math.sin(z * 0.055);
      colors.push(
        0.105 + moss * 0.055 + light * 0.025,
        0.19 + moss * 0.095 + light * 0.035,
        0.11 + moss * 0.035 + light * 0.02,
      );
    }
    mesh.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  return <mesh geometry={geometry} position={[0, -0.06, -38]} receiveShadow>
    <meshStandardMaterial vertexColors roughness={1} />
  </mesh>;
};

const trailCenter=(z:number)=>-.75+clamp01((-z-4)/32)*3.75+Math.sin(z*.08)*.12;
const WoodlandTrail:React.FC=()=>{
 const geometry=useMemo(()=>{const vertices:number[]=[],colors:number[]=[],indices:number[]=[],segments=112;for(let i=0;i<=segments;i++){const z=-3-i*.41,center=trailCenter(z),width=2.15+.12*Math.sin(z*.16);for(const side of [-1,1]){const x=center+side*width;vertices.push(x,groundHeight(x,z)+.014,z);const shade=.5+.5*Math.sin(z*.49+side*.8);colors.push(.20+shade*.035,.16+shade*.025,.11+shade*.02);}if(i<segments){const a=i*2,b=a+1;indices.push(a,b,a+2,b,a+3,a+2);}}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;},[]);
 return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide}/></mesh>;
};
const GrassDetails:React.FC=()=>{
 const data=useMemo(()=>{const random=seeded(7701);return Array.from({length:1050},()=>{const side=random()>.5?1:-1;return{x:side*(4.8+random()*11.5),z:-100+random()*112,scale:.32+random()*.68,rotation:random()*Math.PI,shade:random()};});},[]);
 const geometry=useMemo(()=>new THREE.ConeGeometry(.045,.34,3),[]);
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:"#ffffff",roughness:1,flatShading:true}),[]);
 const ref=React.useRef<THREE.InstancedMesh|null>(null);
 React.useLayoutEffect(()=>{const object=new THREE.Object3D();data.forEach((blade,index)=>{object.position.set(blade.x,groundHeight(blade.x,blade.z)+.15*blade.scale,blade.z);object.rotation.set(0,blade.rotation,(blade.shade-.5)*.2);object.scale.setScalar(blade.scale);object.updateMatrix();ref.current?.setMatrixAt(index,object.matrix);ref.current?.setColorAt(index,new THREE.Color().setHSL(.27+blade.shade*.035,.36,.25+blade.shade*.13));});if(ref.current){ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;}},[data]);
 return <instancedMesh ref={ref} args={[geometry,material,data.length]}/>;
};
const ForestTrees:React.FC=()=>(
  <group>
    <AssetModel id="stylized-nature/pine-1" position={[-11,groundHeight(-11,-10),-10]} rotation={[0,.3,0]} scale={1.10}/>
    <AssetModel id="stylized-nature/pine-3" position={[13,groundHeight(13,-18),-18]} rotation={[0,1.1,0]} scale={.96}/>
    <AssetModel id="stylized-nature/common-tree-2" position={[-17,groundHeight(-17,-31),-31]} rotation={[0,2.1,0]} scale={.88}/>
    <AssetModel id="stylized-nature/pine-3" position={[11,groundHeight(11,-43),-43]} rotation={[0,2.5,0]} scale={1.12}/>
    <AssetModel id="stylized-nature/pine-1" position={[-13,groundHeight(-13,-55),-55]} rotation={[0,1.7,0]} scale={1.0}/>
    <AssetModel id="stylized-nature/common-tree-2" position={[18,groundHeight(18,-69),-69]} rotation={[0,.6,0]} scale={.94}/>
    <AssetModel id="stylized-nature/pine-3" position={[-15,groundHeight(-15,-82),-82]} rotation={[0,2.7,0]} scale={1.05}/>
    <AssetModel id="stylized-nature/pine-1" position={[14,groundHeight(14,-96),-96]} rotation={[0,1.2,0]} scale={.92}/>
    <AssetModel id="stylized-nature/common-tree-2" position={[-21,groundHeight(-21,-108),-108]} rotation={[0,.4,0]} scale={1.08}/>
    <AssetModel id="stylized-nature/pine-3" position={[21,groundHeight(21,-116),-116]} rotation={[0,2.0,0]} scale={1.16}/>
  </group>
);

const Ferns:React.FC=()=>(
  <group>
    {[
      [-5.0,-8,.14],[5.3,-13,.16],[-5.5,-21,.12],[5.8,-27,.15],
      [-5.1,-37,.16],[5.2,-46,.14],[-5.9,-58,.15],[5.7,-67,.15],
      [-5.2,-78,.13],[5.4,-88,.16],[-5.7,-99,.14],[5.5,-108,.14],
    ].map(([x,z,scale],index)=>
      <AssetModel key={index} id="stylized-nature/fern-1"
        position={[x!,groundHeight(x!,z!),z!]}
        rotation={[0,index*.81,0]} scale={scale!}/>
    )}
  </group>
);

const GrassDetails:React.FC=()=>(
  <group>
    {[
      [-4.6,-7],[4.8,-10],[-5.0,-17],[5.1,-22],[-4.8,-31],[5.0,-35],
      [-5.2,-44],[5.4,-51],[-5.1,-61],[4.9,-69],[-5.2,-79],[5.0,-86],
      [-4.8,-97],[5.1,-105],[-5.4,-114],[5.2,-119],
    ].map(([x,z],index)=>
      <AssetModel key={index} id="stylized-nature/grass-common-tall"
        position={[x!,groundHeight(x!,z!),z!]}
        rotation={[0,index*1.7,0]} scale={.20+(index%3)*.035}/>
    )}
    {[
      [-7,-14],[7,-30],[-7,-49],[7,-73],[-8,-94],[8,-111],
    ].map(([x,z],index)=>
      <AssetModel key={"b"+index} id="stylized-nature/bush-common"
        position={[x!,groundHeight(x!,z!),z!]}
        rotation={[0,index*.9,0]} scale={.68+(index%2)*.12}/>
    )}
    {[
      [-4.4,-39],[4.5,-42],[-4.8,-57],[4.7,-62],[-4.6,-81],[4.6,-91],
    ].map(([x,z],index)=>
      <AssetModel key={"r"+index} id="stylized-nature/rock-medium-1"
        position={[x!,groundHeight(x!,z!)-.02,z!]}
        rotation={[0,index*.63,0]} scale={.22+(index%3)*.035}/>
    )}
    {[
      [-6.0,-26],[6.2,-35],[-6.3,-72],[6.0,-101],
    ].map(([x,z],index)=>
      <AssetModel key={"m"+index} id="stylized-nature/mushroom-common"
        position={[x!,groundHeight(x!,z!),z!]}
        rotation={[0,index*1.1,0]} scale={.62}/>
    )}
    {[
      [-3.6,-40],[3.8,-46],[-3.9,-59],[4.0,-65],[-3.7,-78],[3.8,-86],
    ].map(([x,z],index)=>
      <AssetModel key={"p"+index} id="stylized-nature/pebble-round-1"
        position={[x!,groundHeight(x!,z!)+.025,z!]}
        rotation={[0,index*.8,0]} scale={.85+(index%2)*.2}/>
    )}
  </group>
);

const UnderstoryLogs: React.FC = () => {
  const logs = [
    {x: -6.5, z: -58, length: 2.5, radius: 0.20, rotation: -0.22},
    {x: 6.4, z: -36, length: 2.2, radius: 0.18, rotation: 0.38},
    {x: -6.2, z: -17, length: 2.7, radius: 0.22, rotation: -0.52},
    {x: 7.0, z: -73, length: 2.3, radius: 0.19, rotation: 0.16},
  ];
  return <group>
    {logs.map((log, index) => <group key={index} position={[log.x, groundHeight(log.x, log.z) + log.radius, log.z]} rotation={[0, log.rotation, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[log.radius * 0.86, log.radius, log.length, 9]} />
        <meshStandardMaterial color="#5a422e" roughness={1} />
      </mesh>
      <mesh position={[0, log.length * 0.27, 0]} scale={[log.radius * 0.9, 0.06, log.radius * 0.65]}>
        <sphereGeometry args={[1, 9, 6]} />
        <meshStandardMaterial color="#657d47" roughness={1} />
      </mesh>
    </group>)}
  </group>;
};

const StreamSurface: React.FC = () => {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(7.2, 66, 52, 132);
    mesh.rotateX(-Math.PI / 2);
    const positions = mesh.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const bend = Math.sin((z - 42) * 0.095) * 1.18 + Math.sin(z * 0.21) * 0.23;
      positions.setX(i, x + bend);
      positions.setY(i, 0.025 * Math.sin(x * 2.3 + z * 0.72));
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  const waterMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#3d7780",
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  }), []);
  return <mesh geometry={geometry} position={[0, 0.08, -42]} material={waterMaterial} />;
};

const RiverDetails: React.FC = () => {
  const frame = useCurrentFrame();
  const randomData = useMemo(() => {
    const random = seeded(4412);
    const stones = Array.from({length: 38}, () => {
      const side = random() > 0.5 ? 1 : -1;
      const localZ = -31 + random() * 62;
      const center = Math.sin((localZ - 42) * 0.095) * 1.18 + Math.sin(localZ * 0.21) * 0.23;
      return {
        x: center + side * (3.2 + random() * 0.55),
        y: 0.13 + random() * 0.10,
        z: localZ,
        scale: 0.20 + random() * 0.38,
        rotation: random() * Math.PI * 2,
        tint: random(),
      };
    });
    const glints = Array.from({length: 34}, () => ({
      x: (random() - 0.5) * 5.2,
      y: 0.12 + random() * 0.08,
      z: -31 + random() * 62,
      scale: 0.025 + random() * 0.035,
      phase: random() * 10,
    }));
    return {stones, glints};
  }, []);
  const stoneGeometry = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const stoneMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1, flatShading: true}), []);
  const glintGeometry = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const glintMaterial = useMemo(() => new THREE.MeshBasicMaterial({color: "#d8ede3", transparent: true, opacity: 0.32, depthWrite: false}), []);
  const stoneRef = React.useRef<THREE.InstancedMesh | null>(null);
  const glintRef = React.useRef<THREE.InstancedMesh | null>(null);
  React.useLayoutEffect(() => {
    const object = new THREE.Object3D();
    randomData.stones.forEach((stone, index) => {
      object.position.set(stone.x, stone.y, stone.z);
      object.rotation.set(stone.rotation * 0.4, stone.rotation, 0.2);
      object.scale.set(stone.scale * 1.35, stone.scale * 0.78, stone.scale);
      object.updateMatrix();
      stoneRef.current?.setMatrixAt(index, object.matrix);
      stoneRef.current?.setColorAt(index, new THREE.Color().setHSL(0.34, 0.08, 0.30 + stone.tint * 0.18));
    });
    randomData.glints.forEach((glint, index) => {
      const drift = ((frame * 0.025 + glint.phase) % 62) - 31;
      object.position.set(glint.x + Math.sin(frame * 0.018 + glint.phase) * 0.18, glint.y, drift);
      object.scale.set(glint.scale * 1.6, glint.scale * 0.22, glint.scale * 0.55);
      object.rotation.set(0, 0, Math.sin(frame * 0.02 + glint.phase) * 0.16);
      object.updateMatrix();
      glintRef.current?.setMatrixAt(index, object.matrix);
    });
    [stoneRef.current, glintRef.current].forEach((mesh) => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [randomData, frame]);
  return <group position={[0, 0.08, -42]}>
    <instancedMesh ref={stoneRef} args={[stoneGeometry, stoneMaterial, randomData.stones.length]} />
    <instancedMesh ref={glintRef} args={[glintGeometry, glintMaterial, randomData.glints.length]} />
  </group>;
};

const Motes: React.FC = () => {
  const frame = useCurrentFrame();
  const data = useMemo(() => {
    const random = seeded(321);
    return Array.from({length: 145}, () => ({
      x: (random() - 0.5) * 21,
      y: 0.5 + random() * 9,
      z: -88 + random() * 76,
      size: 0.012 + random() * 0.026,
      phase: random() * 10,
    }));
  }, []);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 6, 5), []);
  const material = useMemo(() => new THREE.MeshBasicMaterial({
    color: "#f7e6bd",
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }), []);
  const ref = React.useRef<THREE.InstancedMesh | null>(null);
  React.useLayoutEffect(() => {
    const object = new THREE.Object3D();
    data.forEach((mote, index) => {
      object.position.set(
        mote.x + Math.sin(frame / 45 + mote.phase) * 0.20,
        mote.y + Math.sin(frame / 60 + mote.phase) * 0.22,
        mote.z,
      );
      object.scale.setScalar(mote.size * (0.82 + 0.18 * Math.sin(frame / 24 + mote.phase)));
      object.updateMatrix();
      ref.current?.setMatrixAt(index, object.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [data, frame]);
  return <instancedMesh ref={ref} args={[geometry, material, data.length]} />;
};

const Fox:React.FC<{sceneFrame:number}>=({sceneFrame})=>{
  const walking=sceneFrame<510||sceneFrame>810;
  const x=sceneFrame<510
    ? interpolate(sceneFrame,[0,510],[-.75,2.65])
    : sceneFrame<810?2.65:interpolate(sceneFrame,[810,1079],[2.65,4.0]);
  const z=sceneFrame<510
    ? interpolate(sceneFrame,[0,510],[-5,-14])
    : sceneFrame<810?-14:interpolate(sceneFrame,[810,1079],[-14,-35]);
  const animation=walking?"Walk":"Eating";
  // The library model's local +Z axis is its forward direction. This yaw follows
  // the fox's diagonal trail while keeping the measured ground pivot on terrain.
  const heading=sceneFrame<510?2.78:sceneFrame<810?2.82:3.08;
  return <AssetModel
    id="animated-animals/fox"
    position={[x,groundHeight(x,z),z]}
    rotation={[0,heading,0]}
    scale={0.30}
    animation={animation}
  />;
};

const CameraRig: React.FC<{frame: number}> = ({frame}) => {
  const {camera} = useThree();
  const keys: Array<{frame: number; position: [number, number, number]; lookAt: [number, number, number]}> = [
    {frame: 0, position: [5.5, 4.3, 6.6], lookAt: [-0.55, 1.0, -5.7]},
    {frame: 230, position: [6.5, 2.7, -2.8], lookAt: [0.35, 1.0, -9.2]},
    {frame: 480, position: [6.8, 2.3, -10.0], lookAt: [2.1, 1.05, -13.7]},
    {frame: 540, position: [5.6, 2.4, -20.5], lookAt: [2.65, 1.05, -14.0]},
    {frame: 780, position: [-2.0, 2.7, -20.0], lookAt: [2.65, 1.0, -14.0]},
    {frame: 810, position: [5.6, 3.8, -23.0], lookAt: [2.7, 1.05, -14.0]},
    {frame: 1079, position: [7.0, 5.6, -40.0], lookAt: [4.0, 1.0, -34.0]},
  ];
  let from = keys[0]!;
  let to = keys[1]!;
  for (let index = 0; index < keys.length - 1; index++) {
    if (frame >= keys[index]!.frame && frame <= keys[index + 1]!.frame) {
      from = keys[index]!;
      to = keys[index + 1]!;
      break;
    }
  }
  const progress = smooth(from.frame, to.frame, frame);
  camera.position.set(
    ...from.position.map((value, index) => THREE.MathUtils.lerp(value, to.position[index]!, progress)) as [number, number, number],
  );
  camera.lookAt(
    ...from.lookAt.map((value, index) => THREE.MathUtils.lerp(value, to.lookAt[index]!, progress)) as [number, number, number],
  );
  camera.updateProjectionMatrix();
  return null;
};

const TitleOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12, 48, 66], [0, 1, 1, 0], {extrapolateRight: "clamp"});
  return <div style={{
    position: "absolute",
    top: 260,
    left: 0,
    right: 0,
    textAlign: "center",
    opacity,
    color: "#fff0d6",
    fontFamily: "Georgia, serif",
    textShadow: "0 3px 22px #17231e",
  }}>
    <div style={{fontSize: 24, letterSpacing: 7}}>WOODLAND CHRONICLES</div>
    <div style={{fontSize: 64, letterSpacing: 1.5, marginTop: 16}}>A QUIET MORNING</div>
  </div>;
};

export const FoxWildlifeDocumentary: React.FC = () => (
  <AbsoluteFill style={{background: "#aab99b"}}>
    <ThreeCanvas width={1080} height={1920} shadows camera={{position: [5.5, 4.3, 6.6], fov: 43, near: 0.1, far: 190}}>
      <SkyDome />
      <color attach="background" args={["#9bb6a5"]} />
      <fog attach="fog" args={["#aabda8", 34, 112]} />
      <hemisphereLight args={["#e5f0e2", "#495d3e", 1.8]} />
      <ambientLight intensity={0.46} />
      <directionalLight position={[-10, 18, 5]} intensity={2.55} color="#ffe7bd" castShadow />
      <directionalLight position={[9, 9, -18]} intensity={0.92} color="#b4d8d1" />
      <spotLight position={[-8, 13, -20]} angle={0.42} penumbra={0.9} intensity={45} color="#ffe1af" distance={55} />
      <pointLight position={[1, 6, -42]} intensity={8} color="#83c2bd" distance={26} />
      <ForestFloor />
      <WoodlandTrail />
      <ForestTrees />
      <Ferns />
      <GrassDetails />
      <UnderstoryLogs />
      <StreamSurface />
      <RiverDetails />
      <Motes />
      <Fox sceneFrame={useCurrentFrame()} />
      <CameraRig frame={useCurrentFrame()} />
    </ThreeCanvas>
    <TitleOverlay />
    <WordCaptions words={narrationWords} fps={FOX_FPS} presetId="documentary-ocean" />
    <AudioSystem
      narration={{src: staticFile("audio/fox-wildlife-documentary-narration.wav"), volume: 0.97, fadeInFrames: 10, fadeOutFrames: 34}}
      music={{src: staticFile("audio/fox-wildlife-documentary-soundscape.wav"), volume: 0.45, fadeInFrames: 45, fadeOutFrames: 75}}
      speechIntervals={speechIntervals}
      musicDucking={{enabled: true, targetVolume: 0.2, fadeFrames: 16}}
    />
  </AbsoluteFill>
);
