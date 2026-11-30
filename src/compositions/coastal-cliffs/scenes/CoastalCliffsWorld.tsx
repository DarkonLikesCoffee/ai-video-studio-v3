import React, {useLayoutEffect, useMemo, useRef} from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";

const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const smoothstep = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const seeded = (seed: number) => {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
};

// The coastline is deliberately irregular, but its shape is deterministic.
const coastX = (z: number) =>
  -3.2 + Math.sin(z * 0.037) * 2.8 + Math.sin(z * 0.12) * 0.85
  + Math.sin(z * 0.19 + 1.4) * 0.32 + 3.8 * Math.exp(-Math.pow((z + 38) / 13, 2));

const landHeight = (x: number, z: number) => {
  const inland = Math.max(0, x - coastX(z));
  const broad = 9.1 + Math.sin(x * 0.052 + z * 0.031) * 1.7
    + Math.cos(z * 0.083 - x * 0.027) * 1.2
    + Math.sin(x * 0.15 + z * 0.061) * 0.48;
  const inlandRise = smoothstep(0, 42, inland) * 2.1;
  const lowHeadland = 1.5 * Math.exp(-Math.pow((z + 38) / 14, 2));
  return broad + inlandRise - lowHeadland;
};

const makeLandGeometry = () => {
  const columns = 112;
  const rows = 250;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const low = new THREE.Color("#496f50");
  const mid = new THREE.Color("#75915d");
  const high = new THREE.Color("#9e9a6d");
  const stone = new THREE.Color("#b5a27f");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 48 - v * 250;
    const edge = coastX(z) - 0.18;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = edge + u * (110 - edge);
      const y = landHeight(x, z);
      positions.push(x, y, z);
      uvs.push(u * 7, v * 10);
      const elevation = clamp01((y - 7.3) / 5.2);
      const color = low.clone().lerp(mid, smoothstep(0.02, 0.55, elevation))
        .lerp(high, smoothstep(0.48, 0.9, elevation) * 0.52);
      const variation = Math.sin(x * 0.31 + z * 0.17) * 0.018
        + Math.sin(x * 0.11 - z * 0.29) * 0.014;
      color.offsetHSL(variation * 0.24, 0.012, variation);
      if (y > 12.1) color.lerp(stone, smoothstep(12.1, 13.4, y) * 0.35);
      colors.push(color.r, color.g, color.b);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const makeGroundTexture = () => {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const random = seeded(4471);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const broad = Math.sin(x * 0.11 + Math.sin(y * 0.06) * 2) * 5
        + Math.sin(y * 0.16 - x * 0.08) * 4;
      const grain = (random() - 0.5) * 16;
      const offset = (y * size + x) * 4;
      data[offset] = THREE.MathUtils.clamp(124 + broad + grain, 0, 255);
      data[offset + 1] = THREE.MathUtils.clamp(151 + broad + grain, 0, 255);
      data[offset + 2] = THREE.MathUtils.clamp(94 + broad * 0.75 + grain * 0.55, 0, 255);
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

const makeCliffGeometry = () => {
  const segments = 240;
  const levels = 28;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const top = new THREE.Color("#e5d3b1");
  const middle = new THREE.Color("#c4ad8d");
  const lower = new THREE.Color("#a18e75");

  for (let row = 0; row <= levels; row++) {
    const t = row / levels;
    for (let column = 0; column <= segments; column++) {
      const u = column / segments;
      const z = 42 - u * 226;
      const edge = coastX(z);
      const topY = landHeight(edge + 0.45, z) - 0.08;
      const baseY = -0.55 + Math.sin(z * 0.12 + 0.7) * 0.38 + Math.sin(z * 0.27) * 0.16;
      const rough = Math.sin(z * 0.78 + row * 1.83) * 0.28
        + Math.sin(z * 1.61 - row * 0.91) * 0.14;
      const strata = Math.sin(t * 16 + z * 0.045 + Math.sin(z * 0.22) * 0.5);
      const x = edge + 0.38 - t * (2.05 + Math.sin(z * 0.16) * 0.35)
        + rough * t + strata * 0.035 * smoothstep(0.08, 0.55, t);
      const y = THREE.MathUtils.lerp(topY, baseY, t)
        + Math.sin(t * 15 + z * 0.06) * 0.075 * smoothstep(0.08, 0.4, t)
        + Math.sin(z * 0.24 + row * 1.7) * 0.1 * (1 - t);
      positions.push(x, y, z + Math.sin(z * 0.42 + row) * 0.08 * t);
      uvs.push((column / segments) * 8, t * 3.2);
      const color = top.clone().lerp(middle, smoothstep(0.05, 0.62, t))
        .lerp(lower, smoothstep(0.55, 1, t) * 0.72);
      const shade = Math.sin(t * 16 + z * 0.045) * 0.018
        + Math.sin(t * 7 + z * 0.11) * 0.012;
      color.offsetHSL(0, 0.018, shade);
      colors.push(color.r, color.g, color.b);
      if (row < levels && column < segments) {
        const a = row * (segments + 1) + column;
        const b = a + segments + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};

const makeCliffTexture = () => {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const random = seeded(8019);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const band = Math.sin(y * 0.22 + Math.sin(x * 0.07) * 1.5) * 2.1;
      const grain = (random() - 0.5) * 8 + Math.sin(x * 0.31 + y * 0.17) * 2;
      const value = THREE.MathUtils.clamp(213 + band + grain, 0, 255);
      const offset = (y * size + x) * 4;
      data[offset] = value;
      data[offset + 1] = THREE.MathUtils.clamp(value * 0.94, 0, 255);
      data[offset + 2] = THREE.MathUtils.clamp(value * 0.84, 0, 255);
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

const makeOceanGeometry = () => {
  const columns = 112;
  const rows = 220;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deep = new THREE.Color("#103f5e");
  const blue = new THREE.Color("#1d6683");
  const shallow = new THREE.Color("#438f9a");

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = 46 - v * 230;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = -148 + u * 156;
      const wave = Math.sin(x * 0.095 + z * 0.052) * 0.29
        + Math.sin(z * 0.18 - x * 0.06) * 0.17
        + Math.sin(x * 0.34 + z * 0.28) * 0.07;
      positions.push(x, 0.12 + wave, z);
      const depth = smoothstep(4, 82, coastX(z) - x);
      const color = shallow.clone().lerp(blue, depth * 0.58)
        .lerp(deep, depth * 0.72);
      color.multiplyScalar(0.91 + 0.075 * Math.sin(z * 0.27 + x * 0.12) + 0.025 * Math.sin(x * 0.43 - z * 0.19));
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
  const segments = 280;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = 40 - t * 220;
    const x = coastX(z) - 1.55 + Math.sin(z * 0.55) * 0.18;
    const width = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(z * 0.37));
    const y = 0.27 + Math.sin(z * 0.31) * 0.018;
    positions.push(x - width, y, z, x + width, y + 0.012, z);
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

type PlantPoint = {x: number; y: number; z: number; scale: number; rotation: number; color: string};

const makeGrassPoints = (): PlantPoint[] => {
  const random = seeded(913);
  const palette = ["#3c633f", "#527645", "#68864a", "#5b7d43"];
  const clusters = Array.from({length: 8}, () => {
    const z = -112 + random() * 128;
    return {x: coastX(z) + 6 + random() * 13, z};
  });
  return Array.from({length: 230}, () => {
    const center = clusters[Math.floor(random() * clusters.length)]!;
    const z = center.z + (random() - 0.5) * 16;
    const x = center.x + (random() - 0.5) * 10;
    return {
      x, y: landHeight(x, z), z,
      scale: 0.58 + random() * 0.9,
      rotation: random() * Math.PI * 2,
      color: palette[Math.floor(random() * palette.length)]!,
    };
  });
};

const makeFlowerPoints = (): PlantPoint[] => {
  const random = seeded(1441);
  const palette = ["#e6c46c", "#e7d6a0", "#c6a9c5", "#f0e2bd"];
  return Array.from({length: 190}, () => {
    const z = -112 + random() * 138;
    const x = coastX(z) + 2 + random() * 17;
    return {
      x, y: landHeight(x, z) + 0.1, z,
      scale: 0.45 + random() * 0.75,
      rotation: random() * Math.PI * 2,
      color: palette[Math.floor(random() * palette.length)]!,
    };
  });
};

const makeTreePoints = (): PlantPoint[] => {
  const random = seeded(3782);
  const palette = ["#315c45", "#3f6b4c", "#4d7652", "#547d56"];
  const clusters = Array.from({length: 7}, () => {
    const z = -108 + random() * 120;
    return {x: coastX(z) + 14 + random() * 22, z};
  });
  return Array.from({length: 36}, () => {
    const center = clusters[Math.floor(random() * clusters.length)]!;
    const z = center.z + (random() - 0.5) * 22;
    const x = center.x + (random() - 0.5) * 12;
    return {
      x, y: landHeight(x, z), z,
      scale: 0.72 + random() * 0.72,
      rotation: random() * Math.PI * 2,
      color: palette[Math.floor(random() * palette.length)]!,
    };
  });
};

const Vegetation: React.FC = () => {
  const grass = useMemo(makeGrassPoints, []);
  const flowers = useMemo(makeFlowerPoints, []);
  const trees = useMemo(makeTreePoints, []);
  const grassRef = useRef<THREE.InstancedMesh | null>(null);
  const flowerRef = useRef<THREE.InstancedMesh | null>(null);
  const treeRef = useRef<THREE.InstancedMesh | null>(null);
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    grass.forEach((point, index) => {
      const clumps: Array<[number, number, number, number]> = [
        [-0.32, 0.26, 0.04, 0.78],
        [0.28, 0.34, -0.08, 0.86],
        [0.02, 0.42, 0.28, 0.72],
      ];
      clumps.forEach(([ox, oy, oz, size], clump) => {
        dummy.position.set(point.x + ox * point.scale, point.y + oy * point.scale, point.z + oz * point.scale);
        dummy.rotation.set(0, point.rotation + clump * 1.1, 0);
        dummy.scale.set(point.scale * size * 0.9, point.scale * size * 0.88, point.scale * size * 0.82);
        dummy.updateMatrix();
        grassRef.current?.setMatrixAt(index * 3 + clump, dummy.matrix);
        grassRef.current?.setColorAt(index * 3 + clump, new THREE.Color(point.color).multiplyScalar(0.94 + clump * 0.035));
      });
    });
    flowers.forEach((point, index) => {
      dummy.position.set(point.x, point.y + point.scale * 0.44, point.z);
      dummy.rotation.set(0, point.rotation, 0);
      dummy.scale.setScalar(point.scale);
      dummy.updateMatrix();
      flowerRef.current?.setMatrixAt(index, dummy.matrix);
      flowerRef.current?.setColorAt(index, new THREE.Color(point.color));
    });
    trees.forEach((point, index) => {
      const crownOffsets: Array<[number, number, number, number]> = [
        [0, 1.95, 0, 1],
        [-0.38, 1.72, 0.16, 0.68],
        [0.34, 1.78, -0.12, 0.7],
      ];
      crownOffsets.forEach(([ox, oy, oz, size], crown) => {
        dummy.position.set(point.x + ox * point.scale, point.y + oy * point.scale, point.z + oz * point.scale);
        dummy.rotation.set(0, point.rotation + crown * 0.8, 0);
        dummy.scale.set(point.scale * size * 0.88, point.scale * size * 0.82, point.scale * size * 0.84);
        dummy.updateMatrix();
        treeRef.current?.setMatrixAt(index * 3 + crown, dummy.matrix);
        treeRef.current?.setColorAt(index * 3 + crown, new THREE.Color(point.color).multiplyScalar(0.96 + crown * 0.035));
      });
      dummy.position.set(point.x, point.y + point.scale * 0.78, point.z);
      dummy.scale.set(point.scale * 0.48, point.scale * 1.7, point.scale * 0.48);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(index, dummy.matrix);
    });
    for (const mesh of [grassRef.current, flowerRef.current, treeRef.current, trunkRef.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [grass, flowers, trees]);

  const grassGeometry = useMemo(() => new THREE.IcosahedronGeometry(0.48, 1), []);
  const flowerGeometry = useMemo(() => new THREE.SphereGeometry(0.095, 7, 6), []);
  const treeGeometry = useMemo(() => new THREE.SphereGeometry(0.78, 8, 6), []);
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.12, 0.2, 1.4, 7), []);
  const grassMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1, flatShading: true}), []);
  const flowerMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 0.92, flatShading: true}), []);
  const treeMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1, flatShading: true}), []);
  const trunkMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#68513a", roughness: 1}), []);

  return <>
    <instancedMesh ref={grassRef} args={[grassGeometry, grassMaterial, grass.length * 3]} />
    <instancedMesh ref={flowerRef} args={[flowerGeometry, flowerMaterial, flowers.length]} />
    <instancedMesh ref={treeRef} args={[treeGeometry, treeMaterial, trees.length * 3]} />
    <instancedMesh ref={trunkRef} args={[trunkGeometry, trunkMaterial, trees.length]} />
  </>;
};

const CliffRocks: React.FC = () => {
  const points = useMemo(() => {
    const random = seeded(662);
    return Array.from({length: 46}, () => {
      const z = -174 + random() * 208;
      const x = coastX(z) + 2.5 + random() * 9;
      const scale = 0.24 + random() * 0.62;
      return {x, y: landHeight(x, z) - scale * 0.1, z, scale, rotation: random() * Math.PI * 2, shade: 0.86 + random() * 0.24};
    });
  }, []);
  const ref = useRef<THREE.InstancedMesh | null>(null);
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({color: "#b0a187", roughness: 0.98, flatShading: true}), []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    points.forEach((point, index) => {
      dummy.position.set(point.x, point.y, point.z);
      dummy.rotation.set(point.rotation * 0.3, point.rotation, point.rotation * 0.2);
      dummy.scale.set(point.scale * 1.25, point.scale * 0.62, point.scale * 0.92);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(index, dummy.matrix);
      ref.current?.setColorAt(index, new THREE.Color("#b5a68d").multiplyScalar(point.shade));
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
      ref.current.computeBoundingSphere();
    }
  }, [points]);
  return <instancedMesh ref={ref} args={[geometry, material, points.length]} />;
};

const OceanGlints: React.FC = () => {
  const frame = useCurrentFrame();
  const points = useMemo(() => {
    const random = seeded(9241);
    return Array.from({length: 220}, () => {
      const z = -122 + random() * 166;
      const x = -112 + random() * (coastX(z) + 105);
      return {x, z, scale: 0.35 + random() * 1.2, rotation: random() * Math.PI};
    });
  }, []);
  const ref = useRef<THREE.InstancedMesh | null>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(0.72, 0.065), []);
  const material = useMemo(() => new THREE.MeshBasicMaterial({color: "#e5f6e8", transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide}), []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    points.forEach((point, index) => {
      const z = -122 + ((point.z + frame * 0.055 + 122) % 166);
      dummy.position.set(point.x, 0.205, z);
      dummy.rotation.set(-Math.PI / 2, 0, point.rotation);
      dummy.scale.set(0.55 + point.scale * 0.72, 0.55 + point.scale * 0.2, 1);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(index, dummy.matrix);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.computeBoundingSphere();
    }
  }, [points, frame]);
  return <instancedMesh ref={ref} args={[geometry, material, points.length]} />;
};

const Ocean: React.FC = () => {
  const frame = useCurrentFrame();
  const geometry = useMemo(makeOceanGeometry, []);
  const foam = useMemo(makeFoamGeometry, []);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uCoastalTime: {value: 0}},
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexShader: [
      "attribute vec3 color;",
      "uniform float uCoastalTime;",
      "varying vec3 vWaterColor;",
      "varying vec3 vWaterNormal;",
      "varying vec3 vWaterPosition;",
      "varying float vWaterWave;",
      "void main() {",
      "  vec3 p = position;",
      "  float phaseA = p.x * 0.14 + p.z * 0.065 + uCoastalTime * 1.05;",
      "  float phaseB = p.x * 0.26 - p.z * 0.17 - uCoastalTime * 0.72;",
      "  float phaseC = p.x * 0.075 + p.z * 0.29 + uCoastalTime * 0.48;",
      "  float a = sin(phaseA) * 0.58;",
      "  float b = sin(phaseB) * 0.25;",
      "  float c = sin(phaseC) * 0.12;",
      "  float wave = a + b + c;",
      "  float dx = cos(phaseA) * 0.14 * 0.58 + cos(phaseB) * 0.26 * 0.25 + cos(phaseC) * 0.075 * 0.12;",
      "  float dz = cos(phaseA) * 0.065 * 0.58 - cos(phaseB) * 0.17 * 0.25 + cos(phaseC) * 0.29 * 0.12;",
      "  p.y += wave;",
      "  vWaterColor = color;",
      "  vWaterNormal = normalize(vec3(-dx, 1.0, -dz));",
      "  vWaterPosition = p;",
      "  vWaterWave = wave;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "precision highp float;",
      "uniform float uCoastalTime;",
      "varying vec3 vWaterColor;",
      "varying vec3 vWaterNormal;",
      "varying vec3 vWaterPosition;",
      "varying float vWaterWave;",
      "void main() {",
      "  vec3 n = normalize(vWaterNormal);",
      "  vec3 lightDir = normalize(vec3(-0.32, 0.86, 0.38));",
      "  float diffuse = 0.76 + 0.24 * max(dot(n, lightDir), 0.0);",
      "  float crest = smoothstep(0.18, 0.74, vWaterWave);",
      "  float ripple = 0.5 + 0.5 * sin(vWaterPosition.x * 0.42 + vWaterPosition.z * 0.31 + uCoastalTime * 1.25);",
      "  float specular = pow(max(dot(n, normalize(vec3(-0.16, 0.92, 0.36))), 0.0), 18.0);",
      "  vec3 water = vWaterColor * diffuse;",
      "  water = mix(water, vec3(0.64, 0.84, 0.85), crest * ripple * 0.23);",
      "  water += vec3(0.10, 0.19, 0.22) * specular * (0.12 + ripple * 0.16);",
      "  gl_FragColor = vec4(water, 1.0);",
      "  #include <tonemapping_fragment>",
      "  #include <colorspace_fragment>",
      "}"
    ].join("\n")
  }), []);
  useLayoutEffect(() => {
    const timeUniform = material.uniforms.uCoastalTime as {value: number};
    timeUniform.value = frame / 30;
  }, [material, frame]);
  return <>
    <mesh geometry={geometry} material={material} />
    <mesh geometry={foam}>
      <meshBasicMaterial color="#d7eee0" transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <OceanGlints />
  </>;
};

const Coast: React.FC = () => {
  const land = useMemo(makeLandGeometry, []);
  const cliff = useMemo(makeCliffGeometry, []);
  const groundTexture = useMemo(makeGroundTexture, []);
  const texture = useMemo(makeCliffTexture, []);
  return <>
    <mesh geometry={land}>
      <meshStandardMaterial map={groundTexture} vertexColors roughness={0.96} metalness={0} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={cliff}>
      <meshStandardMaterial map={texture} vertexColors roughness={0.98} metalness={0} side={THREE.DoubleSide} />
    </mesh>
    <CliffRocks />
    <Vegetation />
  </>;
};

const SeaStacks: React.FC = () => {
  const stacks = [
    {offset: -34, y: 0.9, z: 10, scale: [1.55, 1.2, 1.9] as [number, number, number]},
    {offset: -37, y: 0.75, z: -9, scale: [1.3, 1.0, 1.6] as [number, number, number]},
    {offset: -31, y: 1.1, z: -34, scale: [1.7, 1.8, 1.9] as [number, number, number]},
    {offset: -40, y: 0.7, z: -54, scale: [1.2, 0.95, 1.5] as [number, number, number]},
    {offset: -35, y: 0.85, z: -82, scale: [1.55, 1.3, 1.9] as [number, number, number]},
  ];
  const geometry = useMemo(() => new THREE.DodecahedronGeometry(1, 1), []);
  return <group>
    {stacks.map((stack, index) => <group key={index} position={[coastX(stack.z) + stack.offset, stack.y, stack.z]} scale={stack.scale}>
      <mesh geometry={geometry} rotation={[0.1 * index, 0.4 * index, 0.2]} position={[0, 0, 0]}>
        <meshStandardMaterial color={index % 2 ? "#716d5f" : "#877b68"} roughness={1} flatShading />
      </mesh>
      <mesh geometry={geometry} scale={[0.58, 0.72, 0.62]} position={[0.2, 0.85, -0.3]} rotation={[0.4, index, 0.2]}>
        <meshStandardMaterial color="#a09278" roughness={1} flatShading />
      </mesh>
    </group>)}
  </group>;
};

const Lighthouse: React.FC = () => {
  const z = -72;
  const x = coastX(z) + 8.5;
  const y = landHeight(x, z);
  const frame = useCurrentFrame();
  const sweep = frame * 0.012;
  return <group position={[x, y, z]}>
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[1.45, 1.72, 0.9, 10]} />
      <meshStandardMaterial color="#b4a58c" roughness={1} flatShading />
    </mesh>
    <mesh position={[0, 3.25, 0]}>
      <cylinderGeometry args={[0.72, 1.02, 5.4, 14, 1]} />
      <meshStandardMaterial color="#eee6d4" roughness={0.78} />
    </mesh>
    <mesh position={[0, 2.35, 0]}>
      <cylinderGeometry args={[0.84, 0.9, 0.38, 14]} />
      <meshStandardMaterial color="#bd5945" roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.2, 0]}>
      <cylinderGeometry args={[0.78, 0.82, 0.34, 14]} />
      <meshStandardMaterial color="#bd5945" roughness={0.8} />
    </mesh>
    <mesh position={[0, 6.05, 0]}>
      <cylinderGeometry args={[0.86, 0.86, 1.12, 14]} />
      <meshStandardMaterial color="#493f35" roughness={0.55} metalness={0.12} />
    </mesh>
    <mesh position={[0, 6.05, 0]}>
      <cylinderGeometry args={[0.69, 0.69, 0.94, 14]} />
      <meshBasicMaterial color="#ffe7a7" transparent opacity={0.42} />
    </mesh>
    <mesh position={[0, 6.72, 0]}>
      <coneGeometry args={[1.05, 0.78, 12]} />
      <meshStandardMaterial color="#b84f3d" roughness={0.76} />
    </mesh>
    <mesh position={[0, 6.05, 0]}>
      <sphereGeometry args={[0.2, 10, 8]} />
      <meshBasicMaterial color="#fff4cc" />
    </mesh>
    <pointLight position={[0, 6.1, 0]} color="#ffe8b7" intensity={18} distance={28} decay={2} />
    <mesh position={[Math.cos(sweep) * 2.7, 6.0, Math.sin(sweep) * 2.7]} rotation={[0, -sweep, Math.PI / 2]}>
      <coneGeometry args={[0.52, 5.4, 16, 1, true]} />
      <meshBasicMaterial color="#fff0bd" transparent opacity={0.075} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  </group>;
};

const Birds: React.FC = () => {
  const frame = useCurrentFrame();
  const birds = useMemo(() => {
    const random = seeded(552);
    return Array.from({length: 11}, (_, index) => ({
      x: -8 + random() * 27,
      y: 17 + random() * 10,
      z: 16 - random() * 92,
      speed: 0.035 + random() * 0.025,
      phase: random() * Math.PI * 2,
      size: 0.45 + random() * 0.42,
      index,
    }));
  }, []);
  return <group>
    {birds.map((bird) => {
      const x = bird.x + frame * bird.speed;
      const y = bird.y + Math.sin(frame * 0.035 + bird.phase) * 0.55;
      const z = bird.z - frame * bird.speed * 0.46;
      const flap = Math.sin(frame * 0.18 + bird.phase) * 0.2;
      return <group key={bird.index} position={[x, y, z]} scale={bird.size}>
        <mesh position={[-0.32, 0, 0]} rotation={[0, 0, 0.18 + flap]}>
          <boxGeometry args={[0.72, 0.055, 0.09]} />
          <meshBasicMaterial color="#41535a" />
        </mesh>
        <mesh position={[0.32, 0, 0]} rotation={[0, 0, -0.18 - flap]}>
          <boxGeometry args={[0.72, 0.055, 0.09]} />
          <meshBasicMaterial color="#41535a" />
        </mesh>
      </group>;
    })}
  </group>;
};

const Sun: React.FC = () => <group position={[-45, 42, -105]}>
  <mesh>
    <sphereGeometry args={[3.5, 24, 20]} />
    <meshBasicMaterial color="#fff0c8" />
  </mesh>
  <mesh scale={[1.8, 1.8, 1.8]}>
    <sphereGeometry args={[3.5, 24, 20]} />
    <meshBasicMaterial color="#ffe6aa" transparent opacity={0.09} depthWrite={false} />
  </mesh>
</group>;

const CoastalCamera: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const t = smoothstep(0, 1, frame / Math.max(1, durationInFrames - 1));
  const cameraZ = THREE.MathUtils.lerp(35, -62, t);
  const targetZ = cameraZ - 22;
  const cameraEdge = coastX(cameraZ);
  const targetEdge = coastX(targetZ);
  camera.position.set(cameraEdge - 23, THREE.MathUtils.lerp(17, 19, t), cameraZ);
  camera.lookAt(targetEdge + 3.5, THREE.MathUtils.lerp(7.2, 8.2, t), targetZ);
  return null;
};

export const CoastalCliffsWorld: React.FC = () => {
  return <ThreeCanvas width={1920} height={1080} camera={{position: [-26, 17, 35], fov: 46}}>
    <color attach="background" args={["#a9d1e2"]} />
    <fog attach="fog" args={["#a9d1e2", 85, 205]} />
    <hemisphereLight args={["#e4f4ff", "#8b896d", 1.62]} />
    <ambientLight intensity={0.62} />
    <directionalLight position={[26, 48, 16]} color="#fff0d3" intensity={2.35} />
    <directionalLight position={[-40, 24, -24]} color="#a3d8ec" intensity={1.18} />
    <Ocean />
    <Coast />
    <SeaStacks />
    <Lighthouse />
    <Sun />
    <Birds />
    <CoastalCamera />
  </ThreeCanvas>;
};
