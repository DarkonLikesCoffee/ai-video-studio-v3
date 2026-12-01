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

// The central headland projects seaward; both ends of the shore recede.
const coastX = (z: number) =>
  8 - 28 * Math.exp(-Math.pow((z + 38) / 20, 2))
  + Math.sin(z * 0.105 + 0.6) * 0.42;

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - coastX(z));
  const mainRidge = 8.5 * Math.exp(-Math.pow((inland - 38) / 18, 2))
    * Math.exp(-Math.pow((z + 40) / 29, 2));
  const rearRidge = 3.1 * Math.exp(-Math.pow((inland - 76) / 25, 2))
    * Math.exp(-Math.pow((z + 48) / 62, 2));
  const broadShape = Math.sin(z * 0.062 + inland * 0.025) * 0.34
    + Math.sin(z * 0.13 - inland * 0.058) * 0.16;
  return 12.35 + mainRidge + rearRidge + broadShape;
};

const makeLandGeometry = () => {
  const columns = 84;
  const rows = 160;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const coastal = new THREE.Color("#55694e");
  const sage = new THREE.Color("#7b865e");
  const sunDry = new THREE.Color("#a19773");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 54 - v * 184;
    const edge = coastX(z) + 0.14;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * 108;
      const y = landHeight(x, z);
      positions.push(x, y, z);

      const inland = smoothstep(0, 90, x - edge);
      const color = coastal.clone().lerp(sage, inland * 0.74);
      color.lerp(sunDry, smoothstep(17.2, 21.2, y) * 0.22);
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
  // Coarse topology gives the main limestone planes room to read as rock.
  const segments = 72;
  const levels = 10;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const paleLimestone = new THREE.Color("#dfcdaa");
  const warmStone = new THREE.Color("#b69c78");
  const shadowStone = new THREE.Color("#70624e");

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    const profile = Math.sin(Math.PI * t);
    for (let column = 0; column <= segments; column++) {
      const u = column / segments;
      const z = 48 - u * 172;
      const edge = coastX(z) + 0.14;
      const topY = landHeight(edge, z);
      const baseY = 0.34 + Math.sin(z * 0.12) * 0.1;

      // Three broad buttresses project seaward; deep gullies split their faces.
      const buttress = 4.2 * Math.exp(-Math.pow((z + 78) / 12, 2))
        + 5.6 * Math.exp(-Math.pow((z + 41) / 13, 2))
        + 3.9 * Math.exp(-Math.pow((z - 1) / 11, 2));
      const gully = 2.35 * Math.exp(-Math.pow((z + 59) / 4.8, 2))
        + 1.95 * Math.exp(-Math.pow((z + 19) / 5.2, 2));
      const fracture = Math.sin(z * 0.18 + t * 1.9) * 0.19
        + Math.sin(z * 0.39 - t * 2.6) * 0.08;

      // Three broken ledges project from the cliff at different heights.
      const ledges = 0.9 * Math.exp(-Math.pow((t - 0.2) / 0.035, 2))
        + 1.25 * Math.exp(-Math.pow((t - 0.54) / 0.045, 2))
        + 0.82 * Math.exp(-Math.pow((t - 0.84) / 0.04, 2));
      const ledgeVariation = 0.68 + 0.32 * Math.pow(Math.sin(z * 0.075 + 0.8), 2);

      const x = edge - (1 - t) * 2.8
        - buttress * profile
        + gully * profile
        - ledges * ledgeVariation
        + fracture;
      const y = baseY + t * (topY - baseY)
        + Math.sin(z * 0.12 + t * 3.4) * 0.18
        + Math.sin(z * 0.31) * 0.14 * t;
      positions.push(x, y, z + Math.sin(z * 0.21 + t * 2.1) * 0.2 * profile);

      const band = Math.sin(t * 9.2 + z * 0.022 + Math.sin(z * 0.06) * 0.7);
      const color = warmStone.clone().lerp(paleLimestone, smoothstep(0.06, 0.9, t) * 0.66);
      if (band > 0.72) color.lerp(paleLimestone, 0.18);
      if (band < -0.72) color.lerp(shadowStone, 0.3);
      const joint = Math.pow(Math.max(0, Math.sin(z * 0.145 + 0.55)), 18);
      color.lerp(shadowStone, joint * 0.23 * smoothstep(0.1, 0.94, t));
      color.offsetHSL(0, 0.015, fracture * 0.03);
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
      const variation = Math.sin(x * 0.035 + z * 0.058) * 0.032;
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

const makeFoamGeometry = () => {
  const segments = 160;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index <= segments; index++) {
    const u = index / segments;
    const z = 44 - u * 164;
    const x = coastX(z) - 3.5 + Math.sin(z * 0.4) * 0.18;
    const width = 0.24 + 0.14 * (0.5 + 0.5 * Math.sin(z * 0.21));
    const y = 0.25 + Math.sin(z * 0.26) * 0.025;
    positions.push(x - width, y, z, x + width, y + 0.015, z);
    if (index < segments) {
      const a = index * 2;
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
  const foam = useMemo(makeFoamGeometry, []);
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.84,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
  }), []);

  useLayoutEffect(() => {
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const time = frame / 30;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const wave = Math.sin(x * 0.07 + z * 0.043 + time * 0.64) * 0.19
        + Math.sin(x * 0.115 - z * 0.068 - time * 0.42) * 0.09;
      positions.setY(index, 0.06 + wave);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, frame]);

  return <>
    <mesh geometry={geometry} material={material} />
    <mesh geometry={foam}>
      <meshBasicMaterial
        color="#e1e9d9"
        transparent
        opacity={0.56}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  </>;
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
    -62,
    THREE.MathUtils.lerp(12.1, 12.7, t),
    THREE.MathUtils.lerp(10, -5, t),
  );
  camera.lookAt(-12, 8.8, -38);
  return null;
};

export const CoastalCliffsWorld: React.FC = () => (
  <ThreeCanvas width={1920} height={1080} camera={{position: [-62, 12.1, 10], fov: 44}}>
    <color attach="background" args={["#b8d5df"]} />
    <fog attach="fog" args={["#b8d5df", 110, 255]} />
    <hemisphereLight args={["#eaf5f5", "#827b68", 0.82]} />
    <ambientLight intensity={0.14} />
    <directionalLight position={[-34, 22, 24]} color="#fff0d6" intensity={2.55} />
    <directionalLight position={[28, 12, -60]} color="#9fc6d1" intensity={0.38} />
    <Ocean />
    <Coast />
    <Lighthouse />
    <CoastalCamera />
  </ThreeCanvas>
);
