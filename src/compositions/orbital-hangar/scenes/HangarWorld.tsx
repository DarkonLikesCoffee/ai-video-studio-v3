import React, {useMemo} from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createCameraPath, evaluateCameraPath} from "../../../shared/three/core/camera-path";
import type {CameraPathDefinition} from "../../../shared/three/core/camera-path";
import {ThreeScene} from "../../../shared/three-scene";
import {RecipeCharacterCast} from "../../../shared/characters/RecipeCharacterCast";
import type {CharacterSystemSelection} from "../../../shared/characters/recipe";

type InstancePlacement = {
  position: [number, number, number];
  scale?: [number, number, number];
  rotationY?: number;
  color?: string;
};

const makeBatch = (
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  placements: readonly InstancePlacement[],
) => {
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  const object = new THREE.Object3D();
  placements.forEach((item, index) => {
    object.position.set(...item.position);
    object.rotation.set(0, item.rotationY ?? 0, 0);
    object.scale.set(...(item.scale ?? [1, 1, 1]));
    object.updateMatrix();
    mesh.setMatrixAt(index, object.matrix);
    if (item.color) mesh.setColorAt(index, new THREE.Color(item.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
};

const CameraMove: React.FC<{cameraPath: CameraPathDefinition}> = ({cameraPath}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const path = useMemo(() => createCameraPath(cameraPath), [cameraPath]);
  const pose = evaluateCameraPath(path, frame, durationInFrames);
  camera.position.copy(pose.position);
  camera.lookAt(pose.lookAt);
  camera.updateMatrixWorld();
  return null;
};

const Structure: React.FC = () => {
  const batches = useMemo(() => {
    const postGeometry = new THREE.BoxGeometry(0.34, 14.2, 0.62);
    const postMaterial = new THREE.MeshStandardMaterial({color: "#53616c", metalness: 0.78, roughness: 0.48});
    const postPlacements: InstancePlacement[] = [];
    for (let i = 0; i < 15; i++) {
      const z = 17 - i * 6.1;
      postPlacements.push({position: [-13.45, 7.0, z]});
      postPlacements.push({position: [13.45, 7.0, z]});
    }

    const crossGeometry = new THREE.BoxGeometry(27.1, 0.34, 0.62);
    const crossMaterial = new THREE.MeshStandardMaterial({color: "#64727c", metalness: 0.72, roughness: 0.46});
    const crossPlacements: InstancePlacement[] = [];
    for (let i = 0; i < 15; i++) crossPlacements.push({position: [0, 14.1, 17 - i * 6.1]});

    const panelGeometry = new THREE.BoxGeometry(0.22, 5.1, 4.65);
    const panelMaterial = new THREE.MeshStandardMaterial({color: "#202d38", metalness: 0.54, roughness: 0.78});
    const panelPlacements: InstancePlacement[] = [];
    for (let i = 0; i < 13; i++) {
      const z = 12 - i * 6.2;
      panelPlacements.push({position: [-13.15, 5.4, z], color: i % 3 === 0 ? "#33434e" : "#202d38"});
      panelPlacements.push({position: [13.15, 5.4, z], color: i % 3 === 0 ? "#33434e" : "#202d38"});
    }

    const wallStripGeometry = new THREE.BoxGeometry(0.08, 3.6, 0.12);
    const wallStripMaterial = new THREE.MeshStandardMaterial({
      color: "#6bd5d9", emissive: "#248d99", emissiveIntensity: 0.78, roughness: 0.5,
    });
    const wallStrips: InstancePlacement[] = [];
    for (let i = 0; i < 7; i++) {
      const z = 9 - i * 12.5;
      wallStrips.push({position: [-13.0, 5.2, z]});
      wallStrips.push({position: [13.0, 5.2, z]});
    }

    const ceilingLightGeometry = new THREE.BoxGeometry(1.8, 0.10, 2.55);
    const ceilingLightMaterial = new THREE.MeshStandardMaterial({
      color: "#7fa7ad", emissive: "#36aeb9", emissiveIntensity: 0.62, roughness: 0.38,
    });
    const ceilingLights: InstancePlacement[] = [];
    for (let i = 0; i < 12; i++) {
      const z = 12 - i * 6.4;
      ceilingLights.push({position: [-6.4, 13.84, z]});
      ceilingLights.push({position: [6.4, 13.84, z]});
    }

    const floorLightGeometry = new THREE.BoxGeometry(0.12, 0.06, 3.2);
    const floorLightMaterial = new THREE.MeshStandardMaterial({
      color: "#a9f6f2", emissive: "#38cbd8", emissiveIntensity: 1.8, roughness: 0.4,
    });
    const floorLights: InstancePlacement[] = [];
    for (let i = 0; i < 23; i++) {
      const z = 15 - i * 3.45;
      floorLights.push({position: [-11.9, -0.055, z]});
      floorLights.push({position: [11.9, -0.055, z]});
    }

    const trackGeometry = new THREE.BoxGeometry(0.42, 0.44, 88);
    const trackMaterial = new THREE.MeshStandardMaterial({color: "#263540", metalness: 0.84, roughness: 0.36});
    const tracks = makeBatch(trackGeometry, trackMaterial, [
      {position: [-2.7, 13.0, -25]},
      {position: [2.7, 13.0, -25]},
    ]);

    return {
      posts: makeBatch(postGeometry, postMaterial, postPlacements),
      crossBeams: makeBatch(crossGeometry, crossMaterial, crossPlacements),
      wallPanels: makeBatch(panelGeometry, panelMaterial, panelPlacements),
      wallStrips: makeBatch(wallStripGeometry, wallStripMaterial, wallStrips),
      ceilingLights: makeBatch(ceilingLightGeometry, ceilingLightMaterial, ceilingLights),
      floorLights: makeBatch(floorLightGeometry, floorLightMaterial, floorLights),
      tracks,
    };
  }, []);

  return <>
    <primitive object={batches.posts}/>
    <primitive object={batches.crossBeams}/>
    <primitive object={batches.wallPanels}/>
    <primitive object={batches.wallStrips}/>
    <primitive object={batches.ceilingLights}/>
    <primitive object={batches.floorLights}/>
    <primitive object={batches.tracks}/>
  </>;
};

const FloorAndShell: React.FC = () => (
  <group>
    <mesh position={[0, -0.55, -25]} receiveShadow>
      <boxGeometry args={[28.8, 0.8, 94]}/>
      <meshStandardMaterial color="#252e35" metalness={0.42} roughness={0.88}/>
    </mesh>
    <mesh position={[0, 14.55, -25]}>
      <boxGeometry args={[28.8, 0.45, 94]}/>
      <meshStandardMaterial color="#1b2730" metalness={0.7} roughness={0.58}/>
    </mesh>
    <mesh position={[-14.15, 7.0, -25]}>
      <boxGeometry args={[0.7, 15.0, 94]}/>
      <meshStandardMaterial color="#111d27" metalness={0.5} roughness={0.84}/>
    </mesh>
    <mesh position={[14.15, 7.0, -25]}>
      <boxGeometry args={[0.7, 15.0, 94]}/>
      <meshStandardMaterial color="#111d27" metalness={0.5} roughness={0.84}/>
    </mesh>
    <mesh position={[0, -0.11, -25]}>
      <boxGeometry args={[18, 0.05, 91]}/>
      <meshStandardMaterial color="#36434b" metalness={0.45} roughness={0.7}/>
    </mesh>
    <mesh position={[0, -0.075, -25]}>
      <boxGeometry args={[0.16, 0.03, 88]}/>
      <meshStandardMaterial color="#d58c3c" emissive="#744015" emissiveIntensity={0.35} roughness={0.7}/>
    </mesh>
    <mesh position={[-8.5, -0.075, -25]}>
      <boxGeometry args={[0.12, 0.03, 88]}/>
      <meshStandardMaterial color="#bd843e" roughness={0.85}/>
    </mesh>
    <mesh position={[8.5, -0.075, -25]}>
      <boxGeometry args={[0.12, 0.03, 88]}/>
      <meshStandardMaterial color="#bd843e" roughness={0.85}/>
    </mesh>
  </group>
);

const BlastDoor: React.FC = () => {
  const panels = useMemo(() => {
    const geometry = new THREE.BoxGeometry(2.15, 11.6, 0.34);
    const material = new THREE.MeshStandardMaterial({color: "#35444f", metalness: 0.7, roughness: 0.52});
    const placements: InstancePlacement[] = [];
    for (let i = 0; i < 10; i++) {
      placements.push({
        position: [-9.7 + i * 2.15, 6.5, -70],
        color: i % 2 === 0 ? "#3d4d57" : "#283842",
      });
    }
    return makeBatch(geometry, material, placements);
  }, []);
  return <>
    <primitive object={panels}/>
    <mesh position={[0, 12.55, -69.65]}>
      <boxGeometry args={[21.4, 0.32, 0.6]}/>
      <meshStandardMaterial color="#8c9ca3" metalness={0.9} roughness={0.32}/>
    </mesh>
    <mesh position={[0, 0.55, -69.65]}>
      <boxGeometry args={[21.4, 0.34, 0.6]}/>
      <meshStandardMaterial color="#8c9ca3" metalness={0.9} roughness={0.32}/>
    </mesh>
    <mesh position={[0, 6.5, -69.35]}>
      <boxGeometry args={[0.15, 11.4, 0.12]}/>
      <meshStandardMaterial color="#e0a14d" emissive="#aa6123" emissiveIntensity={0.5}/>
    </mesh>
  </>;
};

const makeShuttleHull = () => {
  const shape = new THREE.Shape();
  shape.moveTo(0, 5.2);
  shape.lineTo(1.05, 2.25);
  shape.lineTo(1.75, -1.65);
  shape.lineTo(1.5, -3.95);
  shape.lineTo(0.75, -4.45);
  shape.lineTo(-0.75, -4.45);
  shape.lineTo(-1.5, -3.95);
  shape.lineTo(-1.75, -1.65);
  shape.lineTo(-1.05, 2.25);
  shape.closePath();
  const hull = new THREE.ExtrudeGeometry(shape, {
    depth: 0.86, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.12, bevelThickness: 0.12,
  });
  hull.rotateX(-Math.PI / 2);
  hull.translate(0, -0.43, 0);
  hull.computeVertexNormals();
  hull.computeBoundingSphere();
  return hull;
};

const Shuttle: React.FC = () => {
  const frame = useCurrentFrame();
  const hull = useMemo(makeShuttleHull, []);
  const wing = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.1);
    shape.lineTo(4.0, -1.55);
    shape.lineTo(3.2, -3.35);
    shape.lineTo(1.25, -2.95);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {depth: 0.24, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.05, bevelThickness: 0.05});
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, -0.12, 0);
    return geometry;
  }, []);
  const hover = Math.sin(frame * 0.035) * 0.12;
  const yaw = Math.sin(frame * 0.012) * 0.012;
  return <group position={[0, 6.2 + hover, -21]} rotation={[0, yaw, 0]} scale={[1.38, 1.22, 1.38]}>
    <mesh geometry={hull} castShadow receiveShadow>
      <meshStandardMaterial color="#77848a" metalness={0.82} roughness={0.38}/>
    </mesh>
    <mesh geometry={wing} position={[-0.8, -0.02, 0.2]} castShadow>
      <meshStandardMaterial color="#3e515d" metalness={0.78} roughness={0.42}/>
    </mesh>
    <mesh geometry={wing} position={[0.8, -0.02, 0.2]} scale={[-1, 1, 1]} castShadow>
      <meshStandardMaterial color="#3e515d" metalness={0.78} roughness={0.42}/>
    </mesh>
    <mesh position={[0, 0.51, -2.55]} scale={[0.72, 0.27, 1.12]}>
      <sphereGeometry args={[1, 16, 8]}/>
      <meshPhysicalMaterial color="#6bd3df" emissive="#1e6f80" emissiveIntensity={0.75} metalness={0.28} roughness={0.18} clearcoat={0.85}/>
    </mesh>
    <mesh position={[0, -0.48, 0.5]}>
      <boxGeometry args={[1.15, 0.3, 5.4]}/>
      <meshStandardMaterial color="#1b2932" metalness={0.82} roughness={0.4}/>
    </mesh>
    <mesh position={[0, 0.78, 0.45]}>
      <boxGeometry args={[1.95, 0.48, 2.8]}/>
      <meshStandardMaterial color="#40515b" metalness={0.82} roughness={0.42}/>
    </mesh>
    <mesh position={[0, 1.04, 0.45]}>
      <boxGeometry args={[1.48, 0.045, 2.25]}/>
      <meshStandardMaterial color="#d29a4e" emissive="#8b4d21" emissiveIntensity={0.35}/>
    </mesh>
    {[-1, 1].map(side => <group key={side} position={[side * 0.93, 0.75, 0.45]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.08, 0.34, 2.15]}/>
        <meshStandardMaterial color="#9aabb0" metalness={0.88} roughness={0.32}/>
      </mesh>
      {[ -0.72, 0, 0.72 ].map((z) => <mesh key={z} position={[side * 0.055, 0, z]}>
        <boxGeometry args={[0.04, 0.22, 0.22]}/>
        <meshStandardMaterial color="#f0ad57" emissive="#ad5d25" emissiveIntensity={0.55}/>
      </mesh>)}
    </group>)}
    {[-1, 1].map(side => <mesh key={side} position={[side * 1.0, -0.02, 3.4]} rotation={[0, 0, side * 0.12]}>
      <boxGeometry args={[0.3, 0.95, 1.15]}/>
      <meshStandardMaterial color="#354a55" metalness={0.82} roughness={0.4}/>
    </mesh>)}
    <mesh position={[0, -0.05, 4.0]}>
      <boxGeometry args={[1.55, 0.16, 0.18]}/>
      <meshStandardMaterial color="#d18b46" emissive="#a45122" emissiveIntensity={0.5}/>
    </mesh>
    {[ -1, 1 ].map((side) => <group key={side} position={[side * 1.28, -0.05, 3.0]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.48, 1.6, 16]}/>
        <meshStandardMaterial color="#202e37" metalness={0.88} roughness={0.34}/>
      </mesh>
      <mesh position={[0, 0.83, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.07, 16]}/>
        <meshBasicMaterial color="#ff9b4a"/>
      </mesh>
      <pointLight position={[0, 1.1, 0]} color="#ff873f" intensity={1.6} distance={5}/>
    </group>)}
    <mesh position={[-0.62, 0.49, -0.9]} rotation={[0, 0, -0.35]}>
      <boxGeometry args={[0.13, 0.045, 4.0]}/>
      <meshStandardMaterial color="#e3a34f" emissive="#a55c22" emissiveIntensity={0.4}/>
    </mesh>
    <mesh position={[0.62, 0.49, -0.9]} rotation={[0, 0, 0.35]}>
      <boxGeometry args={[0.13, 0.045, 4.0]}/>
      <meshStandardMaterial color="#e3a34f" emissive="#a55c22" emissiveIntensity={0.4}/>
    </mesh>
  </group>;
};

const ServiceArm: React.FC<{side: -1 | 1; frame: number}> = ({side, frame}) => {
  const sweep = Math.sin(frame * 0.026 + (side < 0 ? 0 : 1.4)) * 0.15;
  return <group position={[side * 9.6, 0.0, -22]} rotation={[0, 0, side * sweep]} scale={[0.78, 0.82, 0.78]}>
    <mesh position={[0, 1.0, 0]}>
      <cylinderGeometry args={[0.75, 0.9, 0.6, 10]}/>
      <meshStandardMaterial color="#465761" metalness={0.84} roughness={0.42}/>
    </mesh>
    <mesh position={[side * 0.5, 3.1, 0]} rotation={[0, 0, -side * 0.12]}>
      <boxGeometry args={[0.5, 4.5, 0.62]}/>
      <meshStandardMaterial color="#70808a" metalness={0.78} roughness={0.38}/>
    </mesh>
    <mesh position={[side * 1.3, 5.5, 0]} rotation={[0, 0, side * (0.7 + sweep)]}>
      <boxGeometry args={[0.42, 3.0, 0.48]}/>
      <meshStandardMaterial color="#52646f" metalness={0.82} roughness={0.36}/>
    </mesh>
    <mesh position={[side * 1.95, 6.65, 0]}>
      <sphereGeometry args={[0.38, 10, 8]}/>
      <meshStandardMaterial color="#d18d43" metalness={0.65} roughness={0.42}/>
    </mesh>
    <pointLight position={[side * 1.95, 6.65, 0.3]} color="#ffad54" intensity={0.65} distance={4}/>
  </group>;
};

const OverheadCrane: React.FC = () => {
  const frame = useCurrentFrame();
  const travel = Math.sin(frame * 0.017) * 2.15;
  return <group position={[travel, 12.75, -37]} scale={[0.82, 0.82, 0.82]}>
    <mesh>
      <boxGeometry args={[7.4, 0.42, 1.25]}/>
      <meshStandardMaterial color="#87969b" metalness={0.86} roughness={0.38}/>
    </mesh>
    <mesh position={[0, -1.25, 0]}>
      <boxGeometry args={[1.2, 2.3, 0.8]}/>
      <meshStandardMaterial color="#374a55" metalness={0.8} roughness={0.4}/>
    </mesh>
    <mesh position={[0, -2.55, 0]}>
      <boxGeometry args={[0.18, 0.5, 0.18]}/>
      <meshStandardMaterial color="#e5a450" metalness={0.65} roughness={0.42}/>
    </mesh>
    <pointLight position={[0, -0.1, 0.5]} color="#55d5e5" intensity={1.2} distance={9}/>
  </group>;
};

const StatusBeacons: React.FC = () => {
  const frame = useCurrentFrame();
  const intensity = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(frame * 0.15));
  return <group>
    {[-1, 1].map(side => <group key={side} position={[side * 12.5, 11.3, -9]}>
      <mesh>
        <sphereGeometry args={[0.22, 10, 8]}/>
        <meshStandardMaterial color="#ffab51" emissive="#ff7a28" emissiveIntensity={intensity * 1.8}/>
      </mesh>
      <pointLight color="#ff8b38" intensity={intensity * 0.9} distance={4}/>
    </group>)}
  </group>;
};

const HangarWorld: React.FC<{cameraPath: CameraPathDefinition; characters?: CharacterSystemSelection[]}> = ({cameraPath, characters}) => {
  const frame = useCurrentFrame();
  const cameraFrom = [...cameraPath.positionPoints[0]!] as [number, number, number];
  const cameraTo = [...cameraPath.positionPoints[cameraPath.positionPoints.length - 1]!] as [number, number, number];
  return <ThreeScene
    background="#07121c"
    defaultLighting={false}
    cameraFrom={cameraFrom}
    cameraTo={cameraTo}
    cameraFov={44}
    cameraAnimation={false}
    durationInFrames={450}
  >
    <CameraMove cameraPath={cameraPath}/>
    <fog attach="fog" args={["#091722", 24, 92]}/>
    <ambientLight color="#9ab4c2" intensity={0.55}/>
    <hemisphereLight args={["#a4cad6", "#252b30", 0.95]}/>
    <directionalLight position={[-18, 23, 8]} color="#78d8e1" intensity={2.1}/>
    <directionalLight position={[12, 18, -38]} color="#e7ad6d" intensity={1.35}/>
    <pointLight position={[0, 10, -18]} color="#55d5e0" intensity={2.8} distance={27}/>
    <pointLight position={[0, 10, -48]} color="#68a8b8" intensity={1.65} distance={30}/>
    <pointLight position={[-10.5, 8.5, 5]} color="#4fc5d2" intensity={1.3} distance={18}/>
    <pointLight position={[10.5, 8.5, 5]} color="#4fc5d2" intensity={1.3} distance={18}/>
    <pointLight position={[-10.5, 8.5, -18]} color="#4cabbc" intensity={1.15} distance={18}/>
    <pointLight position={[10.5, 8.5, -18]} color="#4cabbc" intensity={1.15} distance={18}/>
    <pointLight position={[-10.5, 8.5, -42]} color="#4cabbc" intensity={0.9} distance={18}/>
    <pointLight position={[10.5, 8.5, -42]} color="#4cabbc" intensity={0.9} distance={18}/>
    <pointLight position={[4.5, 8.5, -24]} color="#ffb56a" intensity={2.0} distance={19}/>
    <pointLight position={[-4.5, 8.5, -24]} color="#52c8d6" intensity={1.8} distance={19}/>
    <FloorAndShell/>
    <Structure/>
    <BlastDoor/>
    <Shuttle/>
    <ServiceArm side={-1} frame={frame}/>
    <ServiceArm side={1} frame={frame}/>
    <OverheadCrane/>
    <StatusBeacons/>
    <RecipeCharacterCast characters={characters} profile="orbital-hangar"/>
  </ThreeScene>;
};

export {HangarWorld};
