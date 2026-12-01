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

// The coastline swells outward into one broad headland, then recedes at both ends.
const coastX = (z: number) =>
  -6.5 + 12.5 * Math.exp(-Math.pow((z + 38) / 28, 2))
  + Math.sin(z * 0.105 + 0.6) * 0.72
  + Math.sin(z * 0.22 - 0.5) * 0.24;

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - coastX(z));
  const mainRidge = 5.2 * Math.exp(-Math.pow((inland - 30) / 19, 2))
    * Math.exp(-Math.pow((z + 43) / 36, 2));
  const rearRise = 2.4 * smoothstep(44, 92, inland);
  const ridgeBreak = Math.sin(z * 0.075 + inland * 0.035) * 0.42
    + Math.sin(z * 0.16 - inland * 0.08) * 0.17;
  return 12.2 + mainRidge + rearRise + ridgeBreak;
};

const makeLandGeometry = () => {
  const columns = 76;
  const rows = 160;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const coastal = new THREE.Color("#596d50");
  const sage = new THREE.Color("#78835c");
  const dry = new THREE.Color("#9b926f");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 64 - v * 192;
    const edge = coastX(z) + 0.12;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * 104;
      const y = landHeight(x, z);
      positions.push(x, y, z);

      const inland = smoothstep(0, 86, x - edge);
      const color = coastal.clone().lerp(sage, inland * 0.78);
      color.lerp(dry, smoothstep(15.5, 19.2, y) * 0.24);
      const mottling = Math.sin(x * 0.12 + z * 0.12) * 0.023
        + Math.sin(x * 0.045 - z * 0.18) * 0.017;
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
  const segments = 112;
  const levels = 14;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const pale = new THREE.Color("#d8c6a5");
  const warm = new THREE.Color("#b9a17f");
  const shadow = new THREE.Color("#796d59");

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    for (let column = 0; column <= segments; column++) {
      const u = column / segments;
      const z = 58 - u * 180;
      const edge = coastX(z) + 0.12;
      const topY = landHeight(edge, z);
      const baseY = 0.34 + Math.sin(z * 0.11) * 0.12;

      // Broad buttresses project seaward; narrow gullies cut back into the cliff.
      const buttress = 1.65 * Math.exp(-Math.pow((z + 79) / 13, 2))
        + 2.25 * Math.exp(-Math.pow((z + 43) / 15, 2))
        + 1.45 * Math.exp(-Math.pow((z - 1) / 12, 2));
      const gully = 0.88 * Math.exp(-Math.pow((z + 60) / 5.3, 2))
        + 0.76 * Math.exp(-Math.pow((z + 21) / 5.8, 2));
      const broadFracture = Math.sin(z * 0.18 + t * 1.8) * 0.18
        + Math.sin(z * 0.43 - t * 2.7) * 0.075;
      const profile = Math.sin(Math.PI * t);
      const x = edge - (1 - t) * 1.4
        - buttress * profile
        + gully * profile
        + broadFracture;
      const y = baseY + t * (topY - baseY)
        + Math.sin(z * 0.13 + t * 3.2) * 0.12
        + Math.sin(z * 0.31) * 0.11 * t;
      positions.push(x, y, z + Math.sin(z * 0.2 + t * 2) * 0.15 * profile);

      // Large restrained strata, not repeated decorative stripes.
      const layer = Math.sin(y * 1.25 + z * 0.028 + Math.sin(z * 0.08) * 0.5);
      const color = warm.clone().lerp(pale, smoothstep(0.08, 0.9, t) * 0.64);
      if (layer > 0.84) color.lerp(pale, 0.14);
      if (layer < -0.84) color.lerp(shadow, 0.18);
      const fissure = Math.pow(Math.max(0, Math.sin(z * 0.19 + t * 1.1)), 18);
      color.lerp(shadow, fissure * 0.18 * smoothstep(0.1, 0.9, t));
      color.offsetHSL(0, 0.012, broadFracture * 0.02);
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
  const columns = 100;
  const rows = 148;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deep = new THREE.Color("#123f5c");
  const blue = new THREE.Color("#1e6b86");
  const turquoise = new THREE.Color("#579c9b");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 88 - v * 250;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -172 + u * 190;
      const edgeDistance = coastX(z) - x;
      positions.push(x, 0.06, z);

      const depth = smoothstep(0, 55, edgeDistance);
      const color = turquoise.clone()
        .lerp(blue, depth * 0.78)
        .lerp(deep, smoothstep(0.62, 1, depth) * 0.78);
      const variation = Math.sin(x * 0.037 + z * 0.055) * 0.026;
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
    roughness: 0.28,
    metalness: 0.035,
    clearcoat: 0.52,
    clearcoatRoughness: 0.26,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const wave = Math.sin(x * 0.075 + z * 0.045 + time * 0.7) * 0.13
        + Math.sin(x * 0.12 - z * 0.073 - time * 0.46) * 0.055;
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
      <meshStandardMaterial vertexColors roughness={0.96} flatShading side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={cliff}>
      <meshStandardMaterial vertexColors roughness={0.98} flatShading side={THREE.DoubleSide} />
    </mesh>
  </>;
};

const Lighthouse: React.FC = () => {
  const z = -45;
  const x = coastX(z) + 23;
  const y = landHeight(x, z);
  return <group position={[x, y + 0.1, z]}>
    <mesh position={[0, 0.38, 0]}>
      <cylinderGeometry args={[1.15, 1.3, 0.76, 18]} />
      <meshStandardMaterial color="#b4a58c" roughness={0.94} flatShading />
    </mesh>
    <mesh position={[0, 3.55, 0]}>
      <cylinderGeometry args={[0.58, 0.8, 6.1, 20, 1]} />
      <meshStandardMaterial color="#eee8d8" roughness={0.82} />
    </mesh>
    <mesh position={[0, 2.2, 0]}>
      <cylinderGeometry args={[0.7, 0.76, 0.34, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 4.9, 0]}>
      <cylinderGeometry args={[0.62, 0.66, 0.3, 20]} />
      <meshStandardMaterial color="#a95e4e" roughness={0.88} />
    </mesh>
    <mesh position={[0, 6.55, 0]}>
      <cylinderGeometry args={[0.76, 0.76, 0.9, 20]} />
      <meshStandardMaterial color="#514b43" roughness={0.62} metalness={0.08} />
    </mesh>
    <mesh position={[0, 7.24, 0]}>
      <coneGeometry args={[0.92, 0.62, 16]} />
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
    THREE.MathUtils.lerp(-47, -44, t),
    THREE.MathUtils.lerp(10.2, 10.8, t),
    THREE.MathUtils.lerp(8, -8, t),
  );
  camera.lookAt(
    THREE.MathUtils.lerp(-1.5, -0.5, t),
    8.3,
    THREE.MathUtils.lerp(-38, -40, t),
  );
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-47, 10.2, 8], fov: 40}}>
    <color attach="background" args={["#b8d5df"]} />
    <fog attach="fog" args={["#b8d5df", 105, 235]} />
    <hemisphereLight args={["#eaf5f5", "#827b68", 1.5]} />
    <ambientLight intensity={0.34} />
    <directionalLight position={[28, 44, 18]} color="#fff0d6" intensity={2.25} />
    <directionalLight position={[-34, 20, -35]} color="#9fc6d1" intensity={0.68} />
    <Ocean />
    <Coast />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
