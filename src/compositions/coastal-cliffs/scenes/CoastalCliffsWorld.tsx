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

// The central point projects out into the sea; both ends of the shoreline recede.
const coastX = (z: number) =>
  8 - 28 * Math.exp(-Math.pow((z + 38) / 20, 2))
  + Math.sin(z * 0.105 + 0.6) * 0.42;

const CLIFF_START_Z = 5.7;
const CLIFF_END_Z = -79.4;

const cliffExtent = (z: number) =>
  smoothstep(0, 12, Math.min(z - CLIFF_END_Z, CLIFF_START_Z - z));

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - coastX(z) - 0.14);
  const height = 1.1 + 11.6 * cliffExtent(z);
  const headlandRidge = 7.8 * Math.exp(-Math.pow((inland - 35) / 17, 2))
    * Math.exp(-Math.pow((z + 40) / 26, 2));
  const rearRidge = 2.8 * Math.exp(-Math.pow((inland - 76) / 24, 2))
    * Math.exp(-Math.pow((z + 45) / 58, 2));
  const terrain = Math.sin(z * 0.065 + inland * 0.027) * 0.32
    + Math.sin(z * 0.14 - inland * 0.06) * 0.14;
  return height + headlandRidge + rearRidge + terrain * (0.25 + 0.75 * cliffExtent(z));
};

const makeLandGeometry = () => {
  const columns = 84;
  const rows = 160;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const coastal = new THREE.Color("#596d50");
  const sage = new THREE.Color("#7b865d");
  const dry = new THREE.Color("#a19773");

  for (let row = 0; row <= rows; row++) {
    const z = 54 - row * 1.15;
    const edge = coastX(z) + 0.14;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * 108;
      const y = landHeight(x, z);
      positions.push(x, y, z);

      const inland = smoothstep(0, 88, x - edge);
      const color = coastal.clone().lerp(sage, inland * 0.76);
      color.lerp(dry, smoothstep(17, 21, y) * 0.2);
      const mottling = Math.sin(x * 0.13 + z * 0.11) * 0.022
        + Math.sin(x * 0.047 - z * 0.16) * 0.016;
      color.offsetHSL(0, -0.02, mottling);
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
  // Match the land grid exactly: z=5.7..-79.4 at 1.15-unit intervals.
  const segments = 74;
  const levels = 10;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const limestone = new THREE.Color("#ddc9a6");
  const warmStone = new THREE.Color("#b79c77");
  const shadowStone = new THREE.Color("#77664f");

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    const profile = Math.sin(Math.PI * t);
    for (let column = 0; column <= segments; column++) {
      const z = CLIFF_START_Z - column * 1.15;
      const edge = coastX(z) + 0.14;
      const topY = landHeight(edge, z);
      const baseY = 0.34 + Math.sin(z * 0.12) * 0.08;

      // Three distinct limestone buttresses with narrow recessed gullies between them.
      const ridgeA = 7.2 * Math.exp(-Math.pow((z + 64) / 8.5, 2));
      const ridgeB = 9.0 * Math.exp(-Math.pow((z + 39) / 9.5, 2));
      const ridgeC = 6.8 * Math.exp(-Math.pow((z + 14) / 8.0, 2));
      const gullyA = 3.2 * Math.exp(-Math.pow((z + 51.5) / 3.8, 2));
      const gullyB = 2.8 * Math.exp(-Math.pow((z + 26) / 3.8, 2));
      const broadFracture = Math.sin(z * 0.21 + t * 1.8) * 0.2
        + Math.sin(z * 0.47 - t * 2.2) * 0.08;

      // A few broken ledges are local to the main rock ribs, never full-width stripes.
      const shelf = (
        1.05 * Math.exp(-Math.pow((t - 0.28) / 0.055, 2)) * Math.exp(-Math.pow((z + 64) / 12, 2))
        + 1.35 * Math.exp(-Math.pow((t - 0.61) / 0.06, 2)) * Math.exp(-Math.pow((z + 39) / 14, 2))
        + 0.88 * Math.exp(-Math.pow((t - 0.8) / 0.05, 2)) * Math.exp(-Math.pow((z + 14) / 11, 2))
      ) * profile;

      const buttresses = ridgeA + ridgeB + ridgeC;
      const gullies = gullyA + gullyB;
      const x = edge - (1 - t) * 2.5
        - buttresses * profile
        + gullies * profile
        - shelf
        + broadFracture * profile;
      const yVariation = (
        Math.sin(z * 0.14 + t * 3.3) * 0.17
        + Math.sin(z * 0.34 + t * 1.2) * 0.08
      ) * profile;
      const y = baseY + t * (topY - baseY) + yVariation;
      positions.push(x, y, z);

      // Controlled stone variation; geometry and lighting do the heavy lifting.
      const strata = Math.sin(y * 1.15 + z * 0.035 + Math.sin(z * 0.1) * 0.4);
      const color = warmStone.clone().lerp(limestone, smoothstep(0.06, 0.9, t) * 0.62);
      if (strata > 0.78) color.lerp(limestone, 0.13);
      if (strata < -0.84) color.lerp(shadowStone, 0.16);
      const joint = Math.pow(Math.max(0, Math.sin(z * 0.19 + 0.4)), 16);
      color.lerp(shadowStone, joint * 0.2 * profile);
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
  const rows = 144;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const turquoise = new THREE.Color("#4b999b");
  const marine = new THREE.Color("#155f82");
  const deep = new THREE.Color("#0d3858");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 92 - v * 252;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -180 + u * 206;
      positions.push(x, 0.06, z);

      const depth = smoothstep(0, 58, coastX(z) - x);
      const color = turquoise.clone()
        .lerp(marine, depth * 0.82)
        .lerp(deep, smoothstep(0.62, 1, depth) * 0.88);
      const variation = Math.sin(x * 0.035 + z * 0.058) * 0.026;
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
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    flatShading: false,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const wave = Math.sin(x * 0.07 + z * 0.043 + time * 0.64) * 0.15
        + Math.sin(x * 0.115 - z * 0.068 - time * 0.42) * 0.065;
      positions.setY(index, 0.06 + wave);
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
      <meshStandardMaterial
        vertexColors
        roughness={0.96}
        metalness={0}
        flatShading
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh geometry={cliff}>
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
  const z = -44;
  const x = coastX(z) + 34;
  const y = landHeight(x, z);
  return <group position={[x, y + 0.08, z]}>
    <mesh position={[0, 0.36, 0]}>
      <cylinderGeometry args={[1.18, 1.34, 0.72, 18]} />
      <meshStandardMaterial color="#b4a58c" roughness={0.94} flatShading />
    </mesh>
    <mesh position={[0, 3.65, 0]}>
      <cylinderGeometry args={[0.61, 0.82, 6.3, 20, 1]} />
      <meshStandardMaterial color="#eee8d8" roughness={0.82} />
    </mesh>
    <mesh position={[0, 2.22, 0]}>
      <cylinderGeometry args={[0.73, 0.78, 0.34, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 5.0, 0]}>
      <cylinderGeometry args={[0.64, 0.68, 0.3, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 6.65, 0]}>
      <cylinderGeometry args={[0.78, 0.78, 0.9, 20]} />
      <meshStandardMaterial color="#514b43" roughness={0.62} metalness={0.08} />
    </mesh>
    <mesh position={[0, 7.34, 0]}>
      <coneGeometry args={[0.94, 0.62, 16]} />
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
    THREE.MathUtils.lerp(-55, -52, t),
    THREE.MathUtils.lerp(9.8, 10.4, t),
    THREE.MathUtils.lerp(-7, -21, t),
  );
  camera.lookAt(-14, 7.4, -39);
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-55, 9.8, -7], fov: 42}}>
    <color attach="background" args={["#b8d5df"]} />
    <fog attach="fog" args={["#b8d5df", 105, 235]} />
    <hemisphereLight args={["#eaf5f5", "#827b68", 0.72]} />
    <ambientLight intensity={0.12} />
    <directionalLight position={[-34, 24, 20]} color="#fff0d6" intensity={2.7} />
    <directionalLight position={[28, 12, -60]} color="#9fc6d1" intensity={0.32} />
    <Ocean />
    <Coast />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
