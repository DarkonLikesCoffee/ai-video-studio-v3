import React, {useLayoutEffect, useMemo} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";

const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const smoothstep = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// One broad headland projects from the coast; the ends fall away into haze.
const coastX = (z: number) =>
  -2 + 5.3 * Math.exp(-Math.pow((z + 34) / 30, 2))
  + Math.sin(z * 0.12 + 0.4) * 0.62;

const cliffTop = (z: number) =>
  14.1 + Math.sin(z * 0.067 + 0.4) * 0.95
  + 0.75 * Math.exp(-Math.pow((z + 46) / 13, 2))
  + 0.48 * Math.exp(-Math.pow((z + 7) / 10, 2));

const landEdge = (z: number) => coastX(z) - 0.55;

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - landEdge(z));
  const hill = 2.4 * Math.exp(-Math.pow((inland - 24) / 15, 2))
    * Math.exp(-Math.pow((z + 38) / 38, 2));
  return cliffTop(z)
    + smoothstep(0, 28, inland) * 1.15
    + hill
    + Math.sin(inland * 0.09 + z * 0.055) * 0.3;
};

const makeLandGeometry = () => {
  const columns = 72;
  const rows = 150;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const coastal = new THREE.Color("#687a59");
  const inland = new THREE.Color("#88896a");
  const sunlit = new THREE.Color("#a49b78");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 42 - v * 154;
    const edge = landEdge(z);
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * 72;
      const y = landHeight(x, z);
      positions.push(x, y, z);

      const distance = smoothstep(0, 52, x - edge);
      const color = coastal.clone().lerp(inland, distance * 0.78);
      color.lerp(sunlit, smoothstep(16.2, 18.2, y) * 0.3);
      const variation = Math.sin(x * 0.14 + z * 0.11) * 0.025
        + Math.sin(x * 0.052 - z * 0.17) * 0.018;
      color.offsetHSL(0, -0.02, variation);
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

const makeCliffGeometry = () => {
  const segments = 190;
  const levels = 26;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const chalk = new THREE.Color("#dfd0b4");
  const warm = new THREE.Color("#c6b28f");
  const shadow = new THREE.Color("#776d5d");
  const fissures = [-77, -51, -20, 5, 24];

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    for (let column = 0; column <= segments; column++) {
      const u = column / segments;
      const z = 38 - u * 142;
      const edge = landEdge(z);
      const top = cliffTop(z);
      const base = 0.38 + Math.sin(z * 0.14) * 0.1;
      const height = top - base;

      // Three broad rock ribs, separated by recessed gullies, define the silhouette.
      const ribA = 2.7 * Math.exp(-Math.pow((z + 68) / 12, 2));
      const ribB = 3.5 * Math.exp(-Math.pow((z + 35) / 15, 2));
      const ribC = 2.4 * Math.exp(-Math.pow((z + 3) / 10, 2));
      const ribD = 1.6 * Math.exp(-Math.pow((z - 25) / 8, 2));
      const ribs = ribA + ribB + ribC + ribD;
      const gullies = 0.95 * Math.exp(-Math.pow((z + 52) / 5.5, 2))
        + 0.82 * Math.exp(-Math.pow((z + 16) / 5, 2));
      const vertical = Math.sin(z * 0.23 + t * 1.8) * 0.15
        + Math.sin(z * 0.59 - t * 2.7) * 0.07;
      const y = base + t * height
        + Math.sin(z * 0.13 + t * 3.4) * 0.12
        + Math.sin(z * 0.31) * 0.09 * t;
      const rockDepth = Math.pow(Math.sin(Math.PI * t), 0.72);
      const x = edge - (1 - t) * 1.65
        - ribs * rockDepth
        + gullies * rockDepth
        + vertical;

      positions.push(x, y, z + Math.sin(z * 0.2 + t * 2.2) * 0.16 * rockDepth);

      // Mostly natural stone variation; only a few broken strata lines remain.
      const stratum = Math.sin(y * 1.65 + z * 0.043 + Math.sin(z * 0.1) * 0.55);
      const color = warm.clone().lerp(chalk, smoothstep(0.06, 0.78, t) * 0.72);
      if (stratum > 0.82) color.lerp(chalk, 0.16);
      if (stratum < -0.86) color.lerp(shadow, 0.14);
      const crack = fissures.reduce((amount, center) => {
        const distance = Math.abs(z - center - Math.sin(t * 3.7 + center) * 1.3);
        return Math.max(amount, Math.exp(-(distance * distance) / 0.26));
      }, 0);
      color.lerp(shadow, crack * 0.24 * smoothstep(0.06, 0.92, t));
      color.offsetHSL(0, 0.012, vertical * 0.018);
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
  const columns = 92;
  const rows = 144;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deep = new THREE.Color("#123f5c");
  const blue = new THREE.Color("#1d6b86");
  const shallows = new THREE.Color("#5b9c9b");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 52 - v * 180;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -132 + u * 138;
      positions.push(x, 0.08, z);
      const proximity = clamp01((x + 132) / 134);
      const color = deep.clone()
        .lerp(blue, smoothstep(0.08, 0.82, proximity))
        .lerp(shallows, smoothstep(0.75, 1, proximity) * 0.58);
      const variation = Math.sin(x * 0.043 + z * 0.061) * 0.035;
      color.offsetHSL(0, 0.015, variation);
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
    roughness: 0.24,
    metalness: 0.035,
    clearcoat: 0.66,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const swell = Math.sin(x * 0.08 + z * 0.047 + time * 0.72) * 0.16
        + Math.sin(x * 0.13 - z * 0.074 - time * 0.5) * 0.075;
      positions.setY(index, 0.08 + swell);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, frame]);

  return <mesh geometry={geometry} material={material} />;
};

const Coast: React.FC = () => {
  const land = useMemo(makeLandGeometry, []);
  const cliff = useMemo(makeCliffGeometry, []);
  return <>
    <mesh geometry={land}>
      <meshStandardMaterial vertexColors roughness={0.96} flatShading side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={cliff}>
      <meshStandardMaterial vertexColors roughness={0.98} flatShading side={THREE.DoubleSide} />
    </mesh>
  </>;
};

const Lighthouse: React.FC = () => {
  const z = -41;
  const x = landEdge(z) + 9.5;
  const y = landHeight(x, z);
  return <group position={[x, y, z]}>
    <mesh position={[0, 0.36, 0]}>
      <cylinderGeometry args={[1.3, 1.5, 0.72, 18]} />
      <meshStandardMaterial color="#b4a58c" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[0, 4.25, 0]}>
      <cylinderGeometry args={[0.68, 0.94, 7.5, 20, 1]} />
      <meshStandardMaterial color="#eee8d8" roughness={0.82} />
    </mesh>
    <mesh position={[0, 2.5, 0]}>
      <cylinderGeometry args={[0.82, 0.88, 0.38, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 6.12, 0]}>
      <cylinderGeometry args={[0.7, 0.74, 0.32, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 8.12, 0]}>
      <cylinderGeometry args={[0.86, 0.86, 1.12, 20]} />
      <meshStandardMaterial color="#514b43" roughness={0.62} metalness={0.08} />
    </mesh>
    <mesh position={[0, 8.12, 0]}>
      <cylinderGeometry args={[0.7, 0.7, 0.88, 20]} />
      <meshBasicMaterial color="#f4dba4" transparent opacity={0.4} />
    </mesh>
    <mesh position={[0, 8.92, 0]}>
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
  const cameraZ = THREE.MathUtils.lerp(9, -11, t);
  camera.position.set(
    THREE.MathUtils.lerp(-34, -32, t),
    THREE.MathUtils.lerp(15.8, 16.8, t),
    cameraZ,
  );
  camera.lookAt(THREE.MathUtils.lerp(-0.2, 0.8, t), 8.1, cameraZ - 30);
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-34, 15.8, 9], fov: 42}}>
    <color attach="background" args={["#b7d2dc"]} />
    <fog attach="fog" args={["#b7d2dc", 78, 185]} />
    <hemisphereLight args={["#e8f4f4", "#857d68", 1.42]} />
    <ambientLight intensity={0.3} />
    <directionalLight position={[26, 42, 18]} color="#fff0d6" intensity={2.25} />
    <directionalLight position={[-30, 18, -34]} color="#9fc6d1" intensity={0.62} />
    <Ocean />
    <Coast />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
