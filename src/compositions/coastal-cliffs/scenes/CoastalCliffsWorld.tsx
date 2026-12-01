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

const coastX = (z: number) =>
  -1.4 + Math.sin(z * 0.034) * 1.8 + Math.sin(z * 0.087 + 0.9) * 0.58;

const cliffTop = (z: number) =>
  14.2 + Math.sin(z * 0.061 + 0.5) * 1.35 + Math.sin(z * 0.17) * 0.38;

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - (coastX(z) - 2.1));
  return cliffTop(z)
    + smoothstep(0, 48, inland) * 2.15
    + Math.sin(inland * 0.075 + z * 0.045) * 0.28
    + Math.sin(inland * 0.19 - z * 0.08) * 0.11;
};

const makeLandGeometry = () => {
  const columns = 84;
  const rows = 176;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const near = new THREE.Color("#687b58");
  const far = new THREE.Color("#8a8b68");
  const dry = new THREE.Color("#a19a75");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 52 - v * 190;
    const edge = coastX(z) - 2.1;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * 94;
      const y = landHeight(x, z);
      positions.push(x, y, z);

      const inland = smoothstep(0, 60, x - edge);
      const color = near.clone().lerp(far, inland * 0.72);
      color.lerp(dry, smoothstep(13.8, 17.2, y) * 0.28);
      const variation = Math.sin(x * 0.19 + z * 0.11) * 0.025
        + Math.sin(x * 0.061 - z * 0.17) * 0.018;
      color.offsetHSL(0, -0.018, variation);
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
  const segments = 220;
  const levels = 28;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const chalk = new THREE.Color("#e0d0b1");
  const limestone = new THREE.Color("#c6b28f");
  const weathered = new THREE.Color("#96866d");
  const shadow = new THREE.Color("#756c5d");
  const fissures = [-104, -71, -28, 12, 31];

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    for (let column = 0; column <= segments; column++) {
      const u = column / segments;
      const z = 52 - u * 190;
      const edge = coastX(z) - 2.1;
      const top = cliffTop(z);
      const base = 0.42 + Math.sin(z * 0.12) * 0.12;
      const height = top - base;

      // Broad buttresses and recessed gullies break the face into rock masses.
      const buttress = Math.pow(Math.max(0, Math.sin(z * 0.105 + 0.8)), 2.2);
      const gully = Math.pow(Math.max(0, Math.cos(z * 0.073 - 0.5)), 8);
      const ledge = Math.sin(t * 15.5 + z * 0.045 + Math.sin(z * 0.09)) * 0.22;
      const fracture = Math.sin(z * 0.29 + t * 1.7) * 0.11
        + Math.sin(z * 0.61 - t * 2.3) * 0.055;
      const y = base + t * height
        + Math.sin(z * 0.14 + t * 4.5) * 0.12
        + ledge * 0.2;
      const x = edge + (1 - t) * 1.55
        - buttress * Math.sin(Math.PI * t) * 1.15
        + gully * Math.sin(Math.PI * t) * 0.48
        + fracture;

      positions.push(x, y, z + Math.sin(z * 0.22 + t * 1.4) * 0.12 * Math.sin(Math.PI * t));

      // Uneven sediment bands, darker weathering below, and narrow fracture stains.
      const band = Math.sin(y * 2.35 + z * 0.055 + Math.sin(z * 0.12) * 0.7);
      const color = chalk.clone().lerp(limestone, smoothstep(0.06, 0.76, 1 - t) * 0.76);
      color.lerp(weathered, smoothstep(0.12, 0.72, 1 - t) * 0.22);
      if (band > 0.74) color.lerp(chalk, 0.22);
      if (band < -0.78) color.lerp(shadow, 0.24);
      const crack = fissures.reduce((amount, center) => {
        const distance = Math.abs(z - center - Math.sin(t * 4 + center) * 1.2);
        return Math.max(amount, Math.exp(-(distance * distance) / 0.34));
      }, 0);
      color.lerp(shadow, crack * 0.27 * smoothstep(0.08, 0.92, t));
      color.offsetHSL(0, 0.012, fracture * 0.018);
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
  const columns = 96;
  const rows = 152;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deep = new THREE.Color("#164e69");
  const blue = new THREE.Color("#26788d");
  const shallow = new THREE.Color("#65a6a2");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 58 - v * 205;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -160 + u * 164;
      positions.push(x, 0.08, z);
      const proximity = clamp01((x + 160) / 158);
      const color = deep.clone()
        .lerp(blue, smoothstep(0.05, 0.82, proximity))
        .lerp(shallow, smoothstep(0.72, 1, proximity) * 0.62);
      const variation = Math.sin(x * 0.035 + z * 0.052) * 0.028;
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

const makeSurfGeometry = () => {
  const segments = 180;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const z = 50 - u * 190;
    const x = coastX(z) - 1.25;
    const width = 0.22 + 0.12 * (0.5 + 0.5 * Math.sin(z * 0.18));
    const y = 0.19 + Math.sin(z * 0.24) * 0.018;
    positions.push(x - width, y, z, x + width, y + 0.015, z);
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

const Ocean: React.FC = () => {
  const frame = useCurrentFrame();
  const geometry = useMemo(makeOceanGeometry, []);
  const surf = useMemo(makeSurfGeometry, []);
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.29,
    metalness: 0.035,
    clearcoat: 0.52,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const swell = Math.sin(x * 0.075 + z * 0.041 + time * 0.72) * 0.11
        + Math.sin(x * 0.12 - z * 0.065 - time * 0.48) * 0.055;
      positions.setY(index, 0.08 + swell);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, frame]);

  return <>
    <mesh geometry={geometry} material={material} />
    <mesh geometry={surf}>
      <meshBasicMaterial color="#b4d2c8" transparent opacity={0.46} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  </>;
};

const Coast: React.FC = () => {
  const land = useMemo(makeLandGeometry, []);
  const cliff = useMemo(makeCliffGeometry, []);
  const landMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
  }), []);
  const cliffMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.98,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
  }), []);

  return <>
    <mesh geometry={land} material={landMaterial} />
    <mesh geometry={cliff} material={cliffMaterial} />
  </>;
};

const Lighthouse: React.FC = () => {
  const z = -44;
  const x = coastX(z) + 17;
  const y = landHeight(x, z);
  return <group position={[x, y, z]}>
    <mesh position={[0, 0.32, 0]}>
      <cylinderGeometry args={[1.18, 1.35, 0.64, 16]} />
      <meshStandardMaterial color="#b6a58a" roughness={0.94} flatShading />
    </mesh>
    <mesh position={[0, 4.05, 0]}>
      <cylinderGeometry args={[0.59, 0.86, 7.0, 20, 1]} />
      <meshStandardMaterial color="#eee8d8" roughness={0.82} />
    </mesh>
    <mesh position={[0, 2.45, 0]}>
      <cylinderGeometry args={[0.72, 0.79, 0.34, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 5.85, 0]}>
      <cylinderGeometry args={[0.62, 0.66, 0.3, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 7.92, 0]}>
      <cylinderGeometry args={[0.78, 0.78, 1.04, 20]} />
      <meshStandardMaterial color="#514b43" roughness={0.62} metalness={0.08} />
    </mesh>
    <mesh position={[0, 7.92, 0]}>
      <cylinderGeometry args={[0.65, 0.65, 0.82, 20]} />
      <meshBasicMaterial color="#f4dba4" transparent opacity={0.38} />
    </mesh>
    <mesh position={[0, 8.64, 0]}>
      <coneGeometry args={[0.94, 0.68, 16]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.8} />
    </mesh>
  </group>;
};

const CoastalCamera: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const t = smoothstep(0, 1, frame / Math.max(1, durationInFrames - 1));
  const cameraZ = THREE.MathUtils.lerp(28, -6, t);
  const targetZ = cameraZ - 48;
  camera.position.set(
    THREE.MathUtils.lerp(-41, -38, t),
    THREE.MathUtils.lerp(18.5, 19.5, t),
    cameraZ,
  );
  camera.lookAt(THREE.MathUtils.lerp(-0.2, 0.5, t), 8.7, targetZ);
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-41, 18.5, 28], fov: 44}}>
    <color attach="background" args={["#b6d2dc"]} />
    <fog attach="fog" args={["#b6d2dc", 105, 235]} />
    <hemisphereLight args={["#e8f4f4", "#857d68", 1.45]} />
    <ambientLight intensity={0.34} />
    <directionalLight position={[28, 46, 22]} color="#fff0d6" intensity={2.25} />
    <directionalLight position={[-32, 19, -36]} color="#9fc6d1" intensity={0.68} />
    <Ocean />
    <Coast />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
