import React, {useLayoutEffect, useMemo} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";

const CENTER_X = 8;
const CENTER_Z = -34;
const TAU = Math.PI * 2;
const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const smoothstep = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// The same deterministic perimeter drives both the top surface and the cliff wall.
const edgeShape = (angle: number) => {
  const broad = Math.sin(angle * 3 + 0.35) * 1.05
    + Math.sin(angle * 5 - 1.2) * 0.62
    + Math.cos(angle * 9 + 0.7) * 0.24;
  return {
    rx: 21.5 + broad * 0.72,
    rz: 42 + broad * 1.28,
  };
};

const surfaceHeight = (x: number, z: number) => {
  const nx = (x - CENTER_X) / 22;
  const nz = (z - CENTER_Z) / 43;
  const radius = Math.sqrt(nx * nx + nz * nz);
  const inlandRise = 1.35 * Math.exp(-Math.pow((radius - 0.46) / 0.34, 2));
  return 14.25 + inlandRise
    + Math.sin(x * 0.13 + z * 0.07) * 0.22
    + Math.sin(x * 0.29 - z * 0.11) * 0.08;
};

const makeHeadlandTop = () => {
  const segments = 96;
  const rings = 28;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deepGreen = new THREE.Color("#53694d");
  const sage = new THREE.Color("#78815b");
  const dryGrass = new THREE.Color("#a09571");

  for (let ring = 0; ring <= rings; ring++) {
    const radius = ring / rings;
    for (let column = 0; column <= segments; column++) {
      const angle = (column / segments) * TAU;
      const edge = edgeShape(angle);
      const x = CENTER_X + Math.cos(angle) * edge.rx * radius;
      const z = CENTER_Z + Math.sin(angle) * edge.rz * radius;
      const y = surfaceHeight(x, z);
      positions.push(x, y, z);

      const color = deepGreen.clone().lerp(sage, smoothstep(0.04, 0.82, radius) * 0.74);
      color.lerp(dryGrass, smoothstep(14.8, 15.8, y) * 0.22);
      const mottling = Math.sin(x * 0.32 + z * 0.17) * 0.026
        + Math.sin(x * 0.11 - z * 0.23) * 0.018;
      color.offsetHSL(0, -0.02, mottling);
      colors.push(color.r, color.g, color.b);

      if (ring < rings && column < segments) {
        const a = ring * (segments + 1) + column;
        const b = a + segments + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const makeCliffWall = () => {
  const segments = 96;
  const levels = 14;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const warmStone = new THREE.Color("#bca582");
  const paleStone = new THREE.Color("#d9c6a4");
  const shadedStone = new THREE.Color("#806e57");
  const crackAngles = [-2.85, -2.35, -1.72, -1.12, -0.5, 0.15, 0.78, 1.45, 2.05, 2.62];

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    for (let column = 0; column <= segments; column++) {
      const angle = (column / segments) * TAU;
      const edge = edgeShape(angle);
      const topX = CENTER_X + Math.cos(angle) * edge.rx;
      const topZ = CENTER_Z + Math.sin(angle) * edge.rz;
      const topY = surfaceHeight(topX, topZ);
      const baseY = 0.28 + Math.sin(angle * 7 + 0.8) * 0.11;

      // The top overhangs a narrower base, producing a steep, broken limestone edge.
      const irregular = Math.sin(angle * 7 + t * 2.2) * 0.52
        + Math.sin(angle * 13 - t * 3.8) * 0.24
        + Math.cos(angle * 19 + t * 5.1) * 0.12;
      const rx = edge.rx - (1 - t) * 3.1 + irregular * Math.sin(Math.PI * t);
      const rz = edge.rz - (1 - t) * 4.2 + irregular * 1.4 * Math.sin(Math.PI * t);
      const x = CENTER_X + Math.cos(angle) * rx;
      const z = CENTER_Z + Math.sin(angle) * rz;
      const rockLift = Math.sin(angle * 5 + 0.4) * 0.55
        + Math.sin(angle * 11 - 1.1) * 0.24;
      const y = baseY + t * (topY - baseY)
        + rockLift * Math.pow(Math.sin(Math.PI * t), 1.2);

      positions.push(x, y, z);

      // Broken, irregular strata and a few darker vertical joints give scale to the face.
      const layer = Math.sin(y * 1.7 + angle * 2.8 + Math.sin(angle * 5) * 0.8);
      const color = warmStone.clone().lerp(paleStone, smoothstep(0.04, 0.92, t) * 0.58);
      if (layer > 0.82) color.lerp(paleStone, 0.18);
      if (layer < -0.84) color.lerp(shadedStone, 0.18);
      const joint = crackAngles.reduce((amount, center) => {
        let delta = Math.abs(angle - center);
        delta = Math.min(delta, TAU - delta);
        return Math.max(amount, Math.exp(-(delta * delta) / 0.0016));
      }, 0);
      color.lerp(shadedStone, joint * 0.26 * smoothstep(0.08, 0.94, t));
      const facet = Math.sin(angle * 17 + t * 8.5) * 0.035;
      color.offsetHSL(0, 0.01, facet);
      colors.push(color.r, color.g, color.b);

      if (row < levels && column < segments) {
        const a = row * (segments + 1) + column;
        const b = a + segments + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const makeOceanGeometry = () => {
  const columns = 112;
  const rows = 132;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const shallows = new THREE.Color("#55a1a0");
  const blue = new THREE.Color("#1d6e88");
  const deep = new THREE.Color("#123f5c");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 108 - v * 300;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -148 + u * 300;
      positions.push(x, 0.08, z);

      const nx = (x - CENTER_X) / 22;
      const nz = (z - CENTER_Z) / 43;
      const distance = Math.sqrt(nx * nx + nz * nz);
      const color = shallows.clone()
        .lerp(blue, smoothstep(0.96, 1.85, distance))
        .lerp(deep, smoothstep(1.9, 3.6, distance));
      const variation = Math.sin(x * 0.041 + z * 0.063) * 0.032;
      color.offsetHSL(0, 0.012, variation);
      colors.push(color.r, color.g, color.b);

      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const Ocean: React.FC = () => {
  const frame = useCurrentFrame();
  const geometry = useMemo(makeOceanGeometry, []);
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.04,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const wave = Math.sin(x * 0.074 + z * 0.052 + time * 0.68) * 0.15
        + Math.sin(x * 0.13 - z * 0.083 - time * 0.47) * 0.07;
      positions.setY(index, 0.08 + wave);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, frame]);

  return <mesh geometry={geometry} material={material} />;
};

const Headland: React.FC = () => {
  const top = useMemo(makeHeadlandTop, []);
  const wall = useMemo(makeCliffWall, []);
  return <>
    <mesh geometry={wall}>
      <meshStandardMaterial
        vertexColors
        roughness={0.96}
        metalness={0}
        flatShading
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh geometry={top}>
      <meshStandardMaterial
        vertexColors
        roughness={0.98}
        metalness={0}
        flatShading
        side={THREE.DoubleSide}
      />
    </mesh>
  </>;
};

const Lighthouse: React.FC = () => {
  const x = 10.5;
  const z = -34;
  const y = surfaceHeight(x, z);
  return <group position={[x, y + 0.08, z]}>
    <mesh position={[0, 0.38, 0]}>
      <cylinderGeometry args={[1.25, 1.42, 0.76, 18]} />
      <meshStandardMaterial color="#b4a58c" roughness={0.94} flatShading />
    </mesh>
    <mesh position={[0, 4.12, 0]}>
      <cylinderGeometry args={[0.68, 0.94, 7.0, 20, 1]} />
      <meshStandardMaterial color="#eee8d8" roughness={0.82} />
    </mesh>
    <mesh position={[0, 2.45, 0]}>
      <cylinderGeometry args={[0.82, 0.88, 0.38, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 5.9, 0]}>
      <cylinderGeometry args={[0.7, 0.74, 0.32, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 7.9, 0]}>
      <cylinderGeometry args={[0.86, 0.86, 1.08, 20]} />
      <meshStandardMaterial color="#514b43" roughness={0.62} metalness={0.08} />
    </mesh>
    <mesh position={[0, 7.9, 0]}>
      <cylinderGeometry args={[0.7, 0.7, 0.84, 20]} />
      <meshBasicMaterial color="#f4dba4" transparent opacity={0.4} />
    </mesh>
    <mesh position={[0, 8.68, 0]}>
      <coneGeometry args={[1.04, 0.76, 16]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.8} />
    </mesh>
  </group>;
};

const CoastalCamera: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const t = smoothstep(0, 1, frame / Math.max(1, durationInFrames - 1));
  camera.position.set(
    THREE.MathUtils.lerp(-39, -35, t),
    THREE.MathUtils.lerp(18.5, 19.3, t),
    THREE.MathUtils.lerp(-5, -17, t),
  );
  camera.lookAt(THREE.MathUtils.lerp(6, 8, t), 8.2, THREE.MathUtils.lerp(-34, -35, t));
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-39, 18.5, -5], fov: 42}}>
    <color attach="background" args={["#b8d5df"]} />
    <fog attach="fog" args={["#b8d5df", 96, 235]} />
    <hemisphereLight args={["#eaf5f5", "#827b68", 1.48]} />
    <ambientLight intensity={0.34} />
    <directionalLight position={[30, 48, 18]} color="#fff0d6" intensity={2.2} />
    <directionalLight position={[-36, 20, -42]} color="#9fc6d1" intensity={0.7} />
    <Ocean />
    <Headland />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
