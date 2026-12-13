import React, {useLayoutEffect, useMemo, useRef} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createSeededRandom} from "../../../shared/three/core/seeded-random";
import {createCameraPath, evaluateCameraPath} from "../../../shared/three/core/camera-path";
import type {CameraPathDefinition} from "../../../shared/three/core/camera-path";
import {RecipeCharacterCast} from "../../../shared/characters/RecipeCharacterCast";
import type {CharacterSystemSelection} from "../../../shared/characters/recipe";

const smoothstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// The valley floor stays open around the river; the terrain rises into forested shoulders.
const terrainHeight = (x: number, z: number) => {
  const shoulder = smoothstep(4.5, 30, Math.abs(x)) * 8.2;
  const ridges = Math.sin(x * 0.17 + z * 0.055) * 0.34 + Math.sin(z * 0.13 - x * 0.09) * 0.22;
  const foregroundRoll = Math.sin(z * 0.075 + x * 0.045) * 0.22;
  return 0.12 + shoulder + ridges * (0.25 + shoulder * 0.08) + foregroundRoll;
};

const makeTerrain = () => {
  const geometry = new THREE.PlaneGeometry(120, 210, 160, 300);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  const low = new THREE.Color("#426b43");
  const mid = new THREE.Color("#71904f");
  const high = new THREE.Color("#8d9a69");
  const peak = new THREE.Color("#c0c6b5");
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const worldZ = z - 55;
    const y = terrainHeight(x, worldZ);
    positions.setY(i, y);
    const elevation = THREE.MathUtils.clamp((y - 0.2) / 11.5, 0, 1);
    const color = elevation < 0.68
      ? low.clone().lerp(mid, elevation / 0.68)
      : mid.clone().lerp(high, (elevation - 0.68) / 0.32);
    const groundVariation = Math.sin(x * 0.42 + worldZ * 0.31) * 0.018
      + Math.sin(x * 0.17 - worldZ * 0.24) * 0.014;
    color.offsetHSL(groundVariation * 0.28, 0.018, groundVariation);
    if (y > 9.5) color.lerp(peak, smoothstep(9.5, 13, y) * 0.72);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const riverCenter = (z: number) => Math.sin(z * 0.105) * 2.35 + Math.sin(z * 0.23) * 0.55;

const makeRiverBed = () => {
  const segments = 360;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = 39 - t * 187;
    const x = riverCenter(z);
    const nextX = riverCenter(z - 0.08);
    const dx = nextX - x;
    const dz = -0.08;
    const length = Math.hypot(dx, dz) || 1;
    const px = -dz / length;
    const pz = dx / length;
    const width = 2.35 + Math.sin(t * Math.PI * 4.5) * 0.28 + Math.sin(t * 19) * 0.12;
    const y = terrainHeight(x, z) + 0.035;
    positions.push(x + px * width, y, z + pz * width, x - px * width, y, z - pz * width);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

const makeRiverSurface = () => {
  const segments = 360;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();
  const lanes = [-1, -0.52, 0, 0.52, 1];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = 39 - t * 187;
    const x = riverCenter(z);
    const nextX = riverCenter(z - 0.08);
    const dx = nextX - x;
    const dz = -0.08;
    const length = Math.hypot(dx, dz) || 1;
    const px = -dz / length;
    const pz = dx / length;
    const width = 1.82 + Math.sin(t * Math.PI * 4.5) * 0.25 + Math.sin(t * 19) * 0.1;
    lanes.forEach((lane, j) => {
      const wave = Math.sin(z * 0.72 + lane * 5) * 0.035 + Math.sin(z * 1.31 + lane * 2.4) * 0.018;
      const xx = x + px * width * lane;
      const zz = z + pz * width * lane;
      const yy = terrainHeight(x, z) + 0.105 + wave + (1 - Math.abs(lane)) * 0.035;
      positions.push(xx, yy, zz);
      const palette = ["#4c8585", "#72b7b2", "#9bd0c5", "#72b7b2", "#4c8585"];
      color.set(palette[j]!);
      const variation = 0.94 + 0.06 * Math.sin(z * 0.42 + j * 2.1);
      color.multiplyScalar(variation);
      colors.push(color.r, color.g, color.b);
      if (i < segments && j < lanes.length - 1) {
        const a = i * lanes.length + j;
        const b = a + lanes.length;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

const RiverShore: React.FC = () => {
  const stones = useMemo(() => {
    const random = createSeededRandom(7721);
    return Array.from({length: 190}, () => {
      const z = -142 + random() * 176;
      const center = riverCenter(z);
      const side = random() > 0.5 ? 1 : -1;
      const distance = 2.0 + random() * 2.4;
      const x = center + side * distance;
      const size = 0.08 + random() * 0.28;
      return {x, y: terrainHeight(x, z) + size * 0.2, z, size, rotation: random() * Math.PI * 2, color: ["#8b927e", "#aaa58b", "#6f7e72", "#b2aa91"][Math.floor(random() * 4)]!};
    });
  }, []);
  return <group>
    {stones.map((stone, i) => <mesh key={i} position={[stone.x, stone.y, stone.z]} rotation={[stone.rotation, stone.rotation * 0.6, 0]} scale={[stone.size * 1.4, stone.size * 0.55, stone.size]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={stone.color} roughness={1} flatShading />
    </mesh>)}
  </group>;
};

const River: React.FC = () => {
  const bed = useMemo(makeRiverBed, []);
  const water = useMemo(makeRiverSurface, []);
  const waterMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.2, metalness: 0.08, side: THREE.DoubleSide,
  }), []);
  return <>
    <mesh geometry={bed}>
      <meshStandardMaterial color="#526f61" roughness={1} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={water} material={waterMaterial} />
    <RiverShore />
  </>;
};

const Terrain: React.FC = () => {
  const geometry = useMemo(makeTerrain, []);
  return <mesh geometry={geometry} position={[0, 0, -55]} receiveShadow={false}>
    <meshStandardMaterial vertexColors roughness={1} metalness={0} />
  </mesh>;
};

type TreePoint = {x: number; y: number; z: number; scale: number; rotation: number; tint: string};
const makeTrees = (): TreePoint[] => {
  const random = createSeededRandom(4317);
  const palette = ["#294638", "#34533f", "#3d5b45", "#48634b"];
  return Array.from({length: 460}, () => {
    const side = random() > 0.5 ? 1 : -1;
    const x = side * (5.8 + random() * 24);
    const z = -145 + random() * 190;
    return {
      x, y: terrainHeight(x, z) - 0.08, z,
      scale: 0.82 + random() * 0.72,
      rotation: random() * Math.PI * 2,
      tint: palette[Math.floor(random() * palette.length)]!,
    };
  });
};

const Forest: React.FC = () => {
  const trees = useMemo(makeTrees, []);
  const trunk = useRef<THREE.InstancedMesh | null>(null);
  const lower = useRef<THREE.InstancedMesh | null>(null);
  const middle = useRef<THREE.InstancedMesh | null>(null);
  const upper = useRef<THREE.InstancedMesh | null>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const meshes = [trunk.current, lower.current, middle.current, upper.current];
    trees.forEach((tree, i) => {
      const levels = [
        {mesh: meshes[0], y: 0.43, scale: [0.12, 0.9, 0.12] as [number, number, number]},
        {mesh: meshes[1], y: 1.05, scale: [0.72, 1.12, 0.72] as [number, number, number]},
        {mesh: meshes[2], y: 1.62, scale: [0.55, 0.94, 0.55] as [number, number, number]},
        {mesh: meshes[3], y: 2.12, scale: [0.37, 0.76, 0.37] as [number, number, number]},
      ];
      levels.forEach(({mesh, y, scale}, level) => {
        if (!mesh) return;
        dummy.position.set(tree.x, tree.y + y * tree.scale, tree.z);
        dummy.rotation.set(0, tree.rotation, 0);
        dummy.scale.set(scale[0] * tree.scale, scale[1] * tree.scale, scale[2] * tree.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        if (level > 0) mesh.setColorAt(i, new THREE.Color(tree.tint));
      });
    });
    meshes.forEach(mesh => {
      if (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    });
  }, [trees]);
  const count = trees.length;
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.075, 0.13, 1, 5), []);
  const lowerGeometry = useMemo(() => new THREE.ConeGeometry(0.78, 1.45, 7), []);
  const middleGeometry = useMemo(() => new THREE.ConeGeometry(0.62, 1.28, 7), []);
  const upperGeometry = useMemo(() => new THREE.ConeGeometry(0.43, 1.08, 7), []);
  const trunkMaterial = useMemo(() => new THREE.MeshStandardMaterial({color:"#594a38", roughness:1}), []);
  const foliageMaterial = useMemo(() => new THREE.MeshStandardMaterial({color:"#ffffff", roughness:1, flatShading:true}), []);
  return <>
    <instancedMesh ref={trunk} args={[trunkGeometry, trunkMaterial, count]} />
    <instancedMesh ref={lower} args={[lowerGeometry, foliageMaterial, count]} />
    <instancedMesh ref={middle} args={[middleGeometry, foliageMaterial, count]} />
    <instancedMesh ref={upper} args={[upperGeometry, foliageMaterial, count]} />
  </>;
};


type GroundDetail = {x: number; y: number; z: number; scale: number; rotation: number; color: string};
const makeGroundDetails = () => {
  const random = createSeededRandom(1818);
  const grass: GroundDetail[] = [];
  const flowers: GroundDetail[] = [];
  const grassColors = ["#6e9b50", "#83a95b", "#9ab768", "#5f8748"];
  const flowerColors = ["#fff2c7", "#f7c7d7", "#e8d66f", "#d9e8f4", "#e7a5a0"];
  for (let i = 0; i < 5200; i++) {
    const x = (random() * 2 - 1) * 29;
    const z = -145 + random() * 190;
    const riverX = Math.sin(z * 0.105) * 2.35 + Math.sin(z * 0.23) * 0.55;
    if (Math.abs(x - riverX) < 3.2) continue;
    grass.push({x, y: terrainHeight(x, z), z, scale: 0.65 + random() * 1.1, rotation: random() * Math.PI * 2, color: grassColors[Math.floor(random() * grassColors.length)]!});
  }
  for (let i = 0; i < 1100; i++) {
    const x = (random() * 2 - 1) * 27;
    const z = -140 + random() * 182;
    const riverX = Math.sin(z * 0.105) * 2.35 + Math.sin(z * 0.23) * 0.55;
    if (Math.abs(x - riverX) < 3.8 || random() < 0.34) continue;
    flowers.push({x, y: terrainHeight(x, z), z, scale: 0.55 + random() * 0.85, rotation: random() * Math.PI * 2, color: flowerColors[Math.floor(random() * flowerColors.length)]!});
  }
  return {grass, flowers};
};

const GrassAndFlowers: React.FC = () => {
  const details = useMemo(makeGroundDetails, []);
  const grassMesh = useRef<THREE.InstancedMesh | null>(null);
  const stems = useRef<THREE.InstancedMesh | null>(null);
  const heads = useRef<THREE.InstancedMesh | null>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    details.grass.forEach((blade, i) => {
      if (!grassMesh.current) return;
      dummy.position.set(blade.x, blade.y + 0.17 * blade.scale, blade.z);
      dummy.rotation.set(0, blade.rotation, 0);
      dummy.scale.set(blade.scale, blade.scale, blade.scale);
      dummy.updateMatrix();
      grassMesh.current.setMatrixAt(i, dummy.matrix);
      grassMesh.current.setColorAt(i, new THREE.Color(blade.color));
    });
    details.flowers.forEach((flower, i) => {
      dummy.position.set(flower.x, flower.y + 0.11 * flower.scale, flower.z);
      dummy.rotation.set(0, flower.rotation, 0);
      dummy.scale.setScalar(flower.scale);
      dummy.updateMatrix();
      stems.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.2 * flower.scale;
      dummy.updateMatrix();
      heads.current?.setMatrixAt(i, dummy.matrix);
      if (heads.current) heads.current.setColorAt(i, new THREE.Color(flower.color));
    });
    [grassMesh.current, stems.current, heads.current].forEach(mesh => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [details]);
  const grassGeometry = useMemo(() => new THREE.ConeGeometry(0.045, 0.42, 3), []);
  const grassMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1, flatShading: true}), []);
  const stemGeometry = useMemo(() => new THREE.CylinderGeometry(0.012, 0.018, 0.22, 4), []);
  const stemMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#527d3d", roughness: 1}), []);
  const flowerGeometry = useMemo(() => new THREE.DodecahedronGeometry(0.075, 0), []);
  const flowerMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 0.85, flatShading: true}), []);
  return <>
    <instancedMesh ref={grassMesh} args={[grassGeometry, grassMaterial, details.grass.length]} />
    <instancedMesh ref={stems} args={[stemGeometry, stemMaterial, details.flowers.length]} />
    <instancedMesh ref={heads} args={[flowerGeometry, flowerMaterial, details.flowers.length]} />
  </>;
};

const makeMountainGeometry = (seed: number, centerX: number, centerZ: number, width: number, height: number, depth: number) => {
  const random = createSeededRandom(seed);
  const baseCount = 9;
  const ridgeCount = 7;
  const vertices: number[] = [];
  const indices: number[] = [];
  const base: [number, number, number][] = [];
  const ridge: [number, number, number][] = [];

  for (let i = 0; i < baseCount; i++) {
    const angle = (i / baseCount) * Math.PI * 2;
    const radius = 0.88 + random() * 0.2;
    const px = Math.cos(angle) * radius * width;
    const pz = Math.sin(angle) * radius * depth;
    base.push([px, terrainHeight(centerX + px, centerZ + pz) - 0.55, pz]);
  }
  for (let i = 0; i < ridgeCount; i++) {
    const angle = (i / ridgeCount) * Math.PI * 2 + 0.18;
    const radius = 0.26 + random() * 0.18;
    const px = Math.cos(angle) * radius * width;
    const pz = Math.sin(angle) * radius * depth;
    const baseY = terrainHeight(centerX + px, centerZ + pz);
    ridge.push([px, baseY + height * (0.58 + random() * 0.12), pz]);
  }
  const rings = [base, ridge];
  rings.forEach((ring) => ring.forEach(([x, y, z]) => vertices.push(x, y, z)));
  const summitIndex = vertices.length / 3;
  vertices.push((random() - 0.5) * width * 0.12, terrainHeight(centerX, centerZ) + height, (random() - 0.5) * depth * 0.12);

  for (let i = 0; i < baseCount; i++) {
    const next = (i + 1) % baseCount;
    indices.push(i, next, baseCount + (i % ridgeCount));
    indices.push(next, baseCount + ((i + 1) % ridgeCount), baseCount + (i % ridgeCount));
  }
  for (let i = 0; i < ridgeCount; i++) {
    indices.push(baseCount + i, baseCount + ((i + 1) % ridgeCount), summitIndex);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

const Mountains: React.FC = () => {
  const peaks = useMemo(() => {
    const random = createSeededRandom(9821);
    return Array.from({length: 14}, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (19 + random() * 21);
      const z = -68 - random() * 34;
      const height = 4.8 + random() * 6.2;
      const width = 6.8 + random() * 4.8;
      const depth = 5.5 + random() * 4.5;
      return {
        x, z, color: ["#718b83", "#82978b", "#627f79", "#91a092"][i % 4]!,
        geometry: makeMountainGeometry(1500 + i * 71, x, z, width, height, depth),
      };
    });
  }, []);
  return <group>
    {peaks.map((peak, i) => <mesh
      key={i}
      geometry={peak.geometry}
      position={[peak.x, 0, peak.z]}
    >
      <meshStandardMaterial color={peak.color} roughness={1} flatShading />
    </mesh>)}
  </group>;
};

const BoulderField: React.FC = () => {
  const rocks = useMemo(() => {
    const random = createSeededRandom(772);
    return Array.from({length: 38}, () => {
      const side = random() > 0.5 ? 1 : -1;
      const x = side * (3.4 + random() * 4.8);
      const z = -32 + random() * 66;
      return {x, y: terrainHeight(x, z) + 0.12, z, s: 0.16 + random() * 0.55, r: random() * Math.PI};
    });
  }, []);
  return <group>
    {rocks.map((rock, i) => <mesh key={i} position={[rock.x, rock.y, rock.z]} rotation={[rock.r, rock.r * 0.7, 0]} scale={[rock.s * 1.4, rock.s, rock.s]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={i % 3 === 0 ? "#777d76" : "#59665b"} roughness={1} flatShading />
    </mesh>)}
  </group>;
};

const CloudBank: React.FC = () => {
  const clouds = useMemo(() => {
    const random = createSeededRandom(6061);
    return [-38, -5, 19, 42].map((x, cluster) => ({
      x,
      y: 19 + random() * 4,
      z: -45 - random() * 13,
      puffs: Array.from({length: 7}, (_, i) => ({
        x: (random() - 0.5) * 9,
        y: (random() - 0.5) * 2.2,
        z: (random() - 0.5) * 4,
        scale: [1.8, 2.5, 3.1][Math.floor(random() * 3)]! * (i === 0 ? 1.25 : 1),
      })),
      tint: cluster % 2 === 0 ? "#fff4df" : "#f1f7f5",
    }));
  }, []);
  const cloudMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#ffffff", roughness: 1, transparent: true, opacity: 0.68,
    depthWrite: false,
  }), []);
  const cloudGeometry = useMemo(() => new THREE.SphereGeometry(1, 16, 12), []);
  return <group>
    {clouds.map((cloud, i) => <group key={i} position={[cloud.x, cloud.y, cloud.z]}>
      {cloud.puffs.map((puff, j) => <mesh
        key={j} geometry={cloudGeometry} material={cloudMaterial}
        position={[puff.x, puff.y, puff.z]}
        scale={[puff.scale * 1.35, puff.scale * 0.72, puff.scale]}
      />)}
    </group>)}
  </group>;
};

const CameraFlight: React.FC<{cameraPath: CameraPathDefinition}> = ({cameraPath}) => {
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

export const ForestValleyWorld: React.FC<{cameraPath: CameraPathDefinition; characters?: CharacterSystemSelection[]}> = ({cameraPath, characters}) => {
  const cameraFrom = [...cameraPath.positionPoints[0]!] as [number, number, number];
  return <>
  <ThreeCanvas width={1920} height={1080} camera={{position: cameraFrom, fov: 47, near: 0.1, far: 180}}>
    <color attach="background" args={["#a9d5ee"]} />
    <fog attach="fog" args={["#b9d9e8", 48, 165]} />
    <hemisphereLight args={["#e2f3ff", "#82965d", 2.05]} />
    <ambientLight intensity={0.58} />
    <directionalLight position={[-24, 34, 16]} intensity={2.25} color="#fff0cf" />
    <directionalLight position={[16, 13, -22]} intensity={0.72} color="#c6e4f2" />
    <group position={[-19, 24, -37]}>
      <mesh>
        <sphereGeometry args={[2.8, 24, 18]} />
        <meshBasicMaterial color="#fff0c4" />
      </mesh>
      <mesh scale={1.7}>
        <sphereGeometry args={[2.8, 24, 18]} />
        <meshBasicMaterial color="#ffd88b" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh scale={2.5}>
        <sphereGeometry args={[2.8, 24, 18]} />
        <meshBasicMaterial color="#ffd88b" transparent opacity={0.055} depthWrite={false} />
      </mesh>
    </group>
    <Terrain />
    <Mountains />
    <River />
    <BoulderField />
    <GrassAndFlowers />
    <Forest />
    <CloudBank />
    <RecipeCharacterCast characters={characters} profile="forest-valley"/>
    <CameraFlight cameraPath={cameraPath}/>
  </ThreeCanvas>
  </>;
};
