import React, {useLayoutEffect, useMemo, useRef} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";

const smoothstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// The valley floor stays open around the river; the terrain rises into forested shoulders.
const terrainHeight = (x: number, z: number) => {
  const shoulder = smoothstep(4.5, 30, Math.abs(x)) * 8.2;
  const ridges = Math.sin(x * 0.24 + z * 0.08) * 0.75 + Math.sin(z * 0.19 - x * 0.12) * 0.48;
  const foregroundRoll = Math.sin(z * 0.11 + x * 0.06) * 0.55;
  return 0.12 + shoulder + ridges * (0.25 + shoulder * 0.12) + foregroundRoll;
};

const seeded = (seed: number) => {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
};

const makeTerrain = () => {
  const geometry = new THREE.PlaneGeometry(120, 210, 160, 300);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  const low = new THREE.Color("#344f3d");
  const mid = new THREE.Color("#59664d");
  const high = new THREE.Color("#747d7d");
  const peak = new THREE.Color("#aeb8b6");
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
    if (y > 9.5) color.lerp(peak, smoothstep(9.5, 13, y) * 0.8);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const makeRiver = () => {
  const segments = 320;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = 37 - t * 185;
    const x = Math.sin(z * 0.105) * 2.35 + Math.sin(z * 0.23) * 0.55;
    const nextZ = z - 0.08;
    const nextX = Math.sin(nextZ * 0.105) * 2.35 + Math.sin(nextZ * 0.23) * 0.55;
    const dx = nextX - x;
    const dz = nextZ - z;
    const length = Math.hypot(dx, dz) || 1;
    const px = -dz / length;
    const pz = dx / length;
    const width = 0.78 + Math.sin(t * Math.PI * 5) * 0.12;
    const y = terrainHeight(x, z) + 0.11;
    positions.push(x + px * width, y, z + pz * width);
    positions.push(x - px * width, y, z - pz * width);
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

const Terrain: React.FC = () => {
  const geometry = useMemo(makeTerrain, []);
  return <mesh geometry={geometry} position={[0, 0, -55]} receiveShadow={false}>
    <meshStandardMaterial vertexColors roughness={1} metalness={0} />
  </mesh>;
};

type TreePoint = {x: number; y: number; z: number; scale: number; rotation: number; tint: string};
const makeTrees = (): TreePoint[] => {
  const random = seeded(4317);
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

const makeMountainGeometry = (seed: number) => {
  const random = seeded(seed);
  const baseCount = 9;
  const ridgeCount = 7;
  const vertices: number[] = [];
  const indices: number[] = [];
  const base: [number, number, number][] = [];
  const ridge: [number, number, number][] = [];

  for (let i = 0; i < baseCount; i++) {
    const angle = (i / baseCount) * Math.PI * 2;
    const radius = 0.82 + random() * 0.28;
    base.push([Math.cos(angle) * radius, (random() - 0.5) * 0.06, Math.sin(angle) * radius]);
  }
  for (let i = 0; i < ridgeCount; i++) {
    const angle = (i / ridgeCount) * Math.PI * 2 + 0.18;
    const radius = 0.28 + random() * 0.24;
    ridge.push([Math.cos(angle) * radius, 0.68 + random() * 0.29, Math.sin(angle) * radius]);
  }
  const rings = [base, ridge];
  rings.forEach((ring) => ring.forEach(([x, y, z]) => vertices.push(x, y, z)));
  const summitIndex = vertices.length / 3;
  vertices.push((random() - 0.5) * 0.22, 0.78 + random() * 0.22, (random() - 0.5) * 0.22);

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
    const random = seeded(9821);
    return Array.from({length: 17}, (_, i) => ({
      x: -42 + i * 5.25 + (random() - 0.5) * 3.2,
      z: -68 - random() * 34,
      height: 3.8 + random() * 4.8,
      width: 5.2 + random() * 3.8,
      depth: 4.2 + random() * 3.4,
      color: ["#64777b", "#718187", "#566c72", "#7b8988"][i % 4]!,
      geometry: makeMountainGeometry(1500 + i * 71),
    }));
  }, []);
  return <group>
    {peaks.map((peak, i) => <mesh
      key={i}
      geometry={peak.geometry}
      position={[peak.x, terrainHeight(peak.x, peak.z) - 0.22, peak.z]}
      scale={[peak.width, peak.height, peak.depth]}
    >
      <meshStandardMaterial color={peak.color} roughness={1} flatShading />
    </mesh>)}
  </group>;
};

const River: React.FC = () => {
  const geometry = useMemo(makeRiver, []);
  return <mesh geometry={geometry} rotation={[0, 0, 0]}>
    <meshStandardMaterial color="#5c9298" roughness={0.22} metalness={0.18} side={THREE.DoubleSide} />
  </mesh>;
};

const BoulderField: React.FC = () => {
  const rocks = useMemo(() => {
    const random = seeded(772);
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

const CloudBank: React.FC = () => <group>
  {Array.from({length: 8}, (_, i) => {
    const x = -30 + i * 8.2;
    const y = 16 + (i % 3) * 1.8;
    const z = -32 - (i % 2) * 5;
    return <group key={i} position={[x, y, z]}>
      <mesh scale={[4.8, 1.25, 2.3]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#d5e0dc" transparent opacity={0.25} roughness={1} /></mesh>
      <mesh position={[2.8, 0.25, 0.2]} scale={[3.2, 1.05, 2]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#d5e0dc" transparent opacity={0.2} roughness={1} /></mesh>
    </group>;
  })}
</group>;

const CameraFlight: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const cameraPath = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(18, 14, 28),
    new THREE.Vector3(12, 9, 13),
    new THREE.Vector3(5, 6.8, -4),
    new THREE.Vector3(-5, 6.2, -23),
  ]), []);
  const lookPath = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.5, -8),
    new THREE.Vector3(0, 2.2, -13),
    new THREE.Vector3(0, 2.8, -24),
    new THREE.Vector3(0, 4.5, -39),
  ]), []);
  const progress = THREE.MathUtils.clamp(frame / Math.max(1, durationInFrames - 1), 0, 1);
  camera.position.copy(cameraPath.getPoint(progress));
  camera.lookAt(lookPath.getPoint(progress));
  camera.updateMatrixWorld();
  return null;
};

export const ForestValleyWorld: React.FC = () => <>
  <ThreeCanvas width={1920} height={1080} camera={{position: [18, 14, 28], fov: 47, near: 0.1, far: 180}}>
    <color attach="background" args={["#b7c9c9"]} />
    <fog attach="fog" args={["#b7c9c9", 28, 125]} />
    <hemisphereLight args={["#e2edf0", "#354b3c", 1.15]} />
    <ambientLight intensity={0.38} />
    <directionalLight position={[-18, 26, 12]} intensity={2.25} color="#ffe4c1" />
    <directionalLight position={[16, 11, -22]} intensity={0.65} color="#b4d2e2" />
    <mesh position={[-19, 22, -37]}>
      <sphereGeometry args={[2.1, 20, 16]} />
      <meshBasicMaterial color="#ffe1b3" />
    </mesh>
    <Terrain />
    <Mountains />
    <River />
    <BoulderField />
    <Forest />
    <CloudBank />
    <CameraFlight />
  </ThreeCanvas>
</>;
