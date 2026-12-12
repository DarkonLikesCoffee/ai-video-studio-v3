import React, {useMemo} from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {createCameraPath, evaluateCameraPath} from "../../shared/three/core/camera-path";
import type {CameraPathDefinition} from "../../shared/three/core/camera-path";
import {RecipeCharacterCast} from "../../shared/characters/RecipeCharacterCast";
import type {CharacterSystemSelection} from "../../shared/characters/recipe";
import {medievalCityRecipe} from "../../shared/scene-recipe/examples";
import type {SceneRecipe} from "../../shared/scene-recipe/types";
import {adaptMedievalCityRecipe} from "./recipe-adapter";
import {createSeededRandom} from "../../shared/three/core/seeded-random";
import {ThreeScene} from "../../shared/three-scene";

const palette = {
  plaster: ["#bca88c", "#d0b99a", "#a9947d", "#c7b69e"],
  timber: "#49382c",
  roof: ["#75483b", "#875344", "#5d5550", "#98634a"],
  stone: "#aaa08c",
  darkStone: "#6d665b",
  glass: "#435d68",
};


type SurfaceKind = "masonry" | "plaster" | "roof" | "cobble";
type SurfacePair = {map: THREE.DataTexture; bump: THREE.DataTexture};
type CityMaterials = {masonry: SurfacePair; plaster: SurfacePair; roof: SurfacePair; cobble: SurfacePair};

const createSurfacePair = (kind: SurfaceKind, repeat: [number, number]): SurfacePair => {
  const size = 128;
  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const stoneTones: Array<[number, number, number]> = [[194, 183, 162], [213, 201, 179], [178, 169, 151], [222, 209, 187]];
  const hash = (x: number, y: number, seed: number) => {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const grain = hash(x, y, kind === "roof" ? 11 : kind === "plaster" ? 23 : 37);
      const broad = hash(Math.floor(x / 8), Math.floor(y / 8), 59) - 0.5;
      let rgb: [number, number, number] = [157, 145, 127];
      let relief = 128;
      if (kind === "masonry") {
        const course = Math.floor(y / 32);
        const rowShift = course % 2 === 0 ? 0 : 21;
        const localY = y % 32;
        const localX = (x + rowShift) % 42;
        const mortar = localY < 2 || localX < 2;
        const tone = stoneTones[Math.floor(hash(Math.floor((x + rowShift) / 42), course, 71) * stoneTones.length)]!;
        const variation = (grain - 0.5) * 15 + broad * 13;
        rgb = mortar ? [139 + grain * 15, 132 + grain * 14, 117 + grain * 13] : [tone[0] + variation, tone[1] + variation, tone[2] + variation];
        relief = mortar ? 72 + grain * 14 : 130 + broad * 30 + (grain - 0.5) * 24;
      } else if (kind === "plaster") {
        const mottling = broad * 12 + (grain - 0.5) * 10;
        rgb = [226 + mottling, 218 + mottling, 198 + mottling];
        relief = 126 + broad * 19 + (grain - 0.5) * 13;
      } else if (kind === "roof") {
        const row = Math.floor(y / 16);
        const localY = y % 16;
        const localX = (x + (row % 2) * 12) % 24;
        const joint = localY < 2 || localX < 2;
        const tileShade = Math.sin((localY / 16) * Math.PI) * 9;
        const variation = (grain - 0.5) * 16 + broad * 8;
        rgb = joint ? [76 + grain * 13, 71 + grain * 11, 63 + grain * 10] : [202 + tileShade + variation, 194 + tileShade * 0.7 + variation * 0.6, 178 + tileShade * 0.55 + variation * 0.5];
        relief = joint ? 54 + grain * 12 : 142 + tileShade * 2 + broad * 18;
      } else {
        const pitted = Math.pow(grain, 3) * 30;
        rgb = [142 + broad * 20 - pitted, 134 + broad * 18 - pitted, 119 + broad * 16 - pitted];
        relief = 116 + broad * 26 + (grain - 0.5) * 24 - pitted;
      }
      colorData[index] = Math.max(0, Math.min(255, Math.round(rgb[0])));
      colorData[index + 1] = Math.max(0, Math.min(255, Math.round(rgb[1])));
      colorData[index + 2] = Math.max(0, Math.min(255, Math.round(rgb[2])));
      colorData[index + 3] = 255;
      const h = Math.max(0, Math.min(255, Math.round(relief)));
      bumpData[index] = h; bumpData[index + 1] = h; bumpData[index + 2] = h; bumpData[index + 3] = 255;
    }
  }
  const makeTexture = (data: Uint8Array, color: boolean) => {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.anisotropy = 4;
    texture.repeat.set(repeat[0], repeat[1]);
    texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  return {map: makeTexture(colorData, true), bump: makeTexture(bumpData, false)};
};

const useCityMaterials = (): CityMaterials => useMemo(() => ({
  masonry: createSurfacePair("masonry", [4, 3]),
  plaster: createSurfacePair("plaster", [3, 3]),
  roof: createSurfacePair("roof", [5, 8]),
  cobble: createSurfacePair("cobble", [1, 1]),
}), []);

const GableRoof: React.FC<{width: number; depth: number; height: number; color: string; surface?: SurfacePair}> = ({width, depth, height, color, surface}) => {
  const geometry = useMemo(() => {
    const w = width / 2;
    const d = depth / 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([
      -w, 0, -d, w, 0, -d, 0, height, -d,
      -w, 0, d, w, 0, d, 0, height, d,
    ], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0,0, 1,0, 0.5,0, 0,1, 1,1, 0.5,1], 2));
    g.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3]);
    g.computeVertexNormals();
    return g;
  }, [width, depth, height]);
  return <mesh geometry={geometry} castShadow><meshStandardMaterial color={color} {...(surface ? {map: surface.map, bumpMap: surface.bump, bumpScale: 0.035} : {})} roughness={0.9} side={THREE.DoubleSide}/></mesh>;
};

const PointedArch: React.FC<{width: number; height: number; color: string; z?: number}> = ({width, height, color, z = 0}) => {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const w = width / 2;
    const spring = height * 0.58;
    shape.moveTo(-w, 0);
    shape.lineTo(-w, spring);
    shape.quadraticCurveTo(-w * 0.9, height * 0.98, 0, height);
    shape.quadraticCurveTo(w * 0.9, height * 0.98, w, spring);
    shape.lineTo(w, 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 16);
  }, [width, height]);
  return <mesh geometry={geometry} position={[0, 0, z]}><meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.88}/></mesh>;
};

const TriangleGable: React.FC<{width: number; height: number; color: string; z: number; surface?: SurfacePair}> = ({width, height, color, z, surface}) => {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(0, height);
    shape.lineTo(width / 2, 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [width, height]);
  return <mesh geometry={geometry} position={[0, 0, z]}><meshStandardMaterial color={color} {...(surface ? {map: surface.map, bumpMap: surface.bump, bumpScale: 0.035} : {})} side={THREE.DoubleSide} roughness={0.92}/></mesh>;
};

const Window: React.FC<{x: number; y: number; z: number; flip?: boolean}> = ({x, y, z, flip = false}) => (
  <group position={[x, y, z]}>
    <PointedArch width={0.98} height={1.42} color="#796b59" z={-0.045}/>
    <PointedArch width={0.68} height={1.15} color={palette.glass} z={0.025}/>
    <mesh position={[-0.31, 0.48, 0.09]}><boxGeometry args={[0.08, 0.96, 0.1]}/><meshStandardMaterial color={flip ? "#59402e" : "#6b4c37"}/></mesh>
    <mesh position={[0.31, 0.48, 0.09]}><boxGeometry args={[0.08, 0.96, 0.1]}/><meshStandardMaterial color={flip ? "#59402e" : "#6b4c37"}/></mesh>
    <mesh position={[0, 0.58, 0.1]}><boxGeometry args={[0.62, 0.08, 0.1]}/><meshStandardMaterial color="#b4a58c"/></mesh>
    <mesh position={[0, -0.04, 0.12]}><boxGeometry args={[1.02, 0.14, 0.2]}/><meshStandardMaterial color="#796c5b"/></mesh>
  </group>
);

type HouseArchetype = "merchant" | "stone" | "narrow" | "shop";
type HouseData = {x: number; z: number; side: number; width: number; depth: number; height: number; floors: number; wall: string; roof: string; seed: number; archetype: HouseArchetype};
const makeHouses = (): HouseData[] => {
  const random = createSeededRandom(44102);
  const items: HouseData[] = [];
  const archetypes: HouseArchetype[] = ["merchant", "stone", "narrow", "shop", "shop", "narrow", "stone", "merchant"];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const archetype = archetypes[(i * 3 + (side === 1 ? 1 : 0)) % archetypes.length]!;
      const z = 17 - i * 9.5 + (random() - 0.5) * 2.4;
      const width = archetype === "narrow" ? 3.4 + random() * 0.7 : archetype === "stone" ? 5.2 + random() * 1.1 : 4.0 + random() * 1.4;
      const depth = 6.0 + random() * 2.7;
      items.push({
        x: side * (7.3 + random() * 1.7), z, side, width, depth,
        height: (archetype === "narrow" ? 8.0 : archetype === "shop" ? 5.8 : 6.4) + random() * 2.0,
        floors: archetype === "shop" ? 2 : archetype === "narrow" ? 3 : 2 + (random() > 0.45 ? 1 : 0),
        wall: archetype === "stone" ? ["#aaa394", "#958d80", "#b8ad9b"][Math.floor(random() * 3)]! : palette.plaster[Math.floor(random() * palette.plaster.length)]!,
        roof: palette.roof[Math.floor(random() * palette.roof.length)]!,
        seed: Math.floor(random() * 100000),
        archetype,
      });
    }
  }
  return items;
};

const House: React.FC<{house: HouseData; materials: CityMaterials}> = ({house, materials}) => {
  const floorH = house.height / house.floors;
  const random = createSeededRandom(house.seed);
  const windows = [];
  const columns = house.archetype === "narrow" ? [-0.08] : house.archetype === "stone" ? [-0.31, 0, 0.31] : [-0.24, 0.24];
  for (let floor = 0; floor < house.floors; floor++) {
    for (const col of columns) {
      windows.push({
        x: col * house.width,
        y: 1.05 + floor * floorH + (house.archetype === "shop" && floor === 0 ? 0.18 : 0),
        z: house.depth / 2 + 0.08,
        flip: random() > 0.5,
      });
    }
  }
  const timber = house.archetype === "merchant" || (house.archetype === "shop" && house.seed % 2 === 0);
  const stoneTrim = house.archetype === "stone";
  const openingZ = house.depth / 2 + 0.16;
  const pilasterXs = [-house.width / 2 + 0.13, house.width / 2 - 0.13];
  const sillYs = Array.from({length: house.floors}, (_, floor) => 0.92 + floor * floorH);
  const accent = stoneTrim ? "#776f63" : "#7c604b";
  const sideWindowPositions = [-0.22, 0.22].map((offset) => ({
    x: house.side * (house.width / 2 + 0.055),
    y: house.height * 0.53,
    z: offset * house.depth,
  }));
  return <group position={[house.x, 0, house.z]} rotation={[0, house.side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}>
    <mesh position={[0, 0.045, 0]} castShadow receiveShadow><boxGeometry args={[house.width + 0.7, 0.19, house.depth + 0.7]}/><meshStandardMaterial color="#8f8574" roughness={1}/></mesh>
    <mesh position={[0, house.height / 2, 0]} castShadow receiveShadow><boxGeometry args={[house.width, house.height, house.depth]}/><meshStandardMaterial color={house.wall} map={stoneTrim ? materials.masonry.map : materials.plaster.map} bumpMap={stoneTrim ? materials.masonry.bump : materials.plaster.bump} bumpScale={stoneTrim ? 0.055 : 0.018} roughness={0.96}/></mesh>

    {/* Smaller, shallower corner stones sit closer to the wall plane. */}
    <mesh position={[0, 0.62, openingZ - 0.02]} castShadow><boxGeometry args={[house.width + 0.12, 0.24, 0.18]}/><meshStandardMaterial color={stoneTrim ? "#777064" : "#9b8b74"} roughness={0.96}/></mesh>
    {pilasterXs.map((x, index) => <group key={index} position={[x, 0, openingZ - 0.045]}>
      {Array.from({length: Math.max(3, Math.floor(house.height / 1.38))}, (_, block) => (
        <mesh key={block} position={[0, 1.0 + block * 1.38, 0]} castShadow>
          <boxGeometry args={[0.22, 0.72, 0.105]}/>
          <meshStandardMaterial color={block % 2 === 0 ? "#b8aa94" : "#9e927f"} roughness={1}/>
        </mesh>
      ))}
    </group>)}

    {house.archetype === "stone" && <mesh position={[0, house.height * 0.52, house.depth / 2 + 0.13]}><boxGeometry args={[house.width + 0.22, 0.16, 0.18]}/><meshStandardMaterial color="#81796d"/></mesh>}
    <mesh position={[0, 0.42, house.depth / 2 + 0.08]}><boxGeometry args={[house.width + 0.2, 0.84, 0.22]}/><meshStandardMaterial color="#82796b" roughness={1}/></mesh>

    {/* Window sills and lintel courses add depth without making the openings oversized. */}
    {sillYs.map((y, index) => <mesh key={index} position={[0, y, openingZ + 0.015]} castShadow>
      <boxGeometry args={[house.width * 0.9, 0.10, 0.13]}/>
      <meshStandardMaterial color={index % 2 === 0 ? "#b8aa94" : "#918574"} roughness={0.96}/>
    </mesh>)}
    {windows.map((w, i) => <Window key={i} {...w}/>)}

    {/* Give the camera-facing end elevation a modest pair of side windows. */}
    {sideWindowPositions.map((position, index) => (
      <group key={index} position={[position.x, position.y, position.z]} rotation={[0, house.side === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
        <PointedArch width={1.02} height={1.44} color="#796b59" z={-0.045}/>
        <PointedArch width={0.82} height={1.18} color={palette.glass} z={0.025}/>
      </group>
    ))}

    {/* The doorway is framed as an actual entrance rather than a dark rectangle. */}
    <mesh position={[0, 1.1, openingZ + 0.035]}><boxGeometry args={[1.08, 2.05, 0.12]}/><meshStandardMaterial color="#49372b"/></mesh>
    {[-0.62, 0.62].map((x) => <mesh key={x} position={[x, 1.16, openingZ + 0.12]} castShadow>
      <boxGeometry args={[0.16, 2.3, 0.22]}/>
      <meshStandardMaterial color={accent} roughness={0.92}/>
    </mesh>)}
    <mesh position={[0, 2.31, openingZ + 0.12]} castShadow><boxGeometry args={[1.42, 0.18, 0.22]}/><meshStandardMaterial color={accent} roughness={0.92}/></mesh>
    <mesh position={[0, 0.16, openingZ + 0.18]}><boxGeometry args={[1.5, 0.16, 0.38]}/><meshStandardMaterial color="#c0b49e" roughness={1}/></mesh>

    {timber && <group>
      <mesh position={[0, house.height * 0.34, house.depth / 2 + 0.11]}><boxGeometry args={[house.width + 0.12, 0.13, 0.14]}/><meshStandardMaterial color={palette.timber}/></mesh>
      <mesh position={[0, house.height * 0.69, house.depth / 2 + 0.11]}><boxGeometry args={[house.width + 0.12, 0.13, 0.14]}/><meshStandardMaterial color={palette.timber}/></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * (house.width / 2 - 0.12), house.height / 2, house.depth / 2 + 0.12]}><boxGeometry args={[0.14, house.height, 0.14]}/><meshStandardMaterial color={palette.timber}/></mesh>)}
      {windows.map((w, i) => <mesh key={i} position={[w.x, w.y + 0.72, house.depth / 2 + 0.15]}><boxGeometry args={[1.12, 0.09, 0.12]}/><meshStandardMaterial color={palette.timber}/></mesh>)}
    </group>}

    <group position={[0, house.height, 0]}>
      <GableRoof width={house.width + 0.8} depth={house.depth + 0.8} height={house.width * (house.archetype === "narrow" ? 0.43 : 0.34)} color={house.roof} surface={materials.roof}/>
      <mesh position={[0, house.width * (house.archetype === "narrow" ? 0.43 : 0.34) + 0.08, 0]}><boxGeometry args={[0.16, 0.16, house.depth + 0.9]}/><meshStandardMaterial color="#53463a"/></mesh>
    </group>
    {/* Chimneys sit on the roof ridge with a visible stack and cap. */}
    <group position={[house.width * 0.30, house.height + house.width * (house.archetype === "narrow" ? 0.43 : 0.34) * 0.62, -house.depth * 0.18]}>
      <mesh position={[0, 0.65, 0]} castShadow><boxGeometry args={[0.52, 1.5, 0.56]}/><meshStandardMaterial color="#8d8070" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.025} roughness={1}/></mesh>
      <mesh position={[0, 1.43, 0]}><boxGeometry args={[0.68, 0.12, 0.72]}/><meshStandardMaterial color="#665d52" roughness={1}/></mesh>
      <mesh position={[0, 1.52, 0]}><boxGeometry args={[0.38, 0.08, 0.42]}/><meshStandardMaterial color="#4d4942"/></mesh>
    </group>
    {house.archetype === "merchant" && <group position={[0, Math.min(house.height - 0.5, house.height * 0.68), house.depth / 2 + 0.6]}>
      <mesh position={[0, 0, 0.28]}><boxGeometry args={[1.9, 0.14, 0.65]}/><meshStandardMaterial color="#76533b"/></mesh>
      {[-0.82, 0.82].map(s => <mesh key={s} position={[s, -0.38, 0.52]}><boxGeometry args={[0.1, 0.78, 0.1]}/><meshStandardMaterial color="#49382d"/></mesh>)}
    </group>}
    {house.archetype === "shop" && <group position={[0, 2.65, house.depth / 2 + 0.58]}>
      <mesh position={[0, 0, 0]} rotation={[-0.18, 0, 0]}><boxGeometry args={[house.width + 0.5, 0.12, 1.15]}/><meshStandardMaterial color="#9b7650"/></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * (house.width / 2 - 0.2), -0.35, 0.2]}><boxGeometry args={[0.12, 0.72, 0.12]}/><meshStandardMaterial color="#49382c"/></mesh>)}
    </group>}
  </group>;
};

const TowerBanner: React.FC<{side: number}> = ({side}) => {
  const frame = useCurrentFrame();
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(2.0, -0.16);
    shape.lineTo(1.55, -0.85);
    shape.lineTo(0, -0.72);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  const sway = Math.sin(frame / 13 + side) * 0.045;
  return <group position={[0, 17.4, 3.1]} rotation={[0, 0, sway]}>
    <mesh position={[0, 0.55, 0]}><boxGeometry args={[0.08, 1.8, 0.08]}/><meshStandardMaterial color="#49382c"/></mesh>
    <mesh geometry={geometry} position={[0.04, 1.25, 0.04]}><meshStandardMaterial color={side < 0 ? "#8f473b" : "#a18a50"} side={THREE.DoubleSide} roughness={0.98}/></mesh>
  </group>;
};

const CathedralTower: React.FC<{side: number; materials: CityMaterials}> = ({side, materials}) => (
  <group position={[side * 8.55, 0, 1.4]}>
    <mesh position={[0, 10.4, 0]} castShadow><boxGeometry args={[5.0, 20.8, 5.8]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.05} roughness={0.94}/></mesh>
    <mesh position={[0, 18.3, 3.0]}><boxGeometry args={[4.5, 0.38, 0.18]}/><meshStandardMaterial color="#9b907e"/></mesh>
    <mesh position={[0, 21.1, 0]}><boxGeometry args={[5.5, 0.75, 6.2]}/><meshStandardMaterial color="#a99d88"/></mesh>
    <mesh position={[0, 24.7, 0]}><coneGeometry args={[2.85, 6.4, 8]}/><meshStandardMaterial color="#575b59" roughness={0.88} flatShading/></mesh>
    <mesh position={[0, 28.05, 0]}><sphereGeometry args={[0.22, 10, 8]}/><meshStandardMaterial color="#b49a65" metalness={0.2}/></mesh>
    <group position={[0, 7.3, 2.94]}>
      <PointedArch width={1.9} height={4.0} color="#4b5557" z={0.06}/>
      <mesh position={[0, 1.35, 0.1]}><boxGeometry args={[1.05, 0.12, 0.08]}/><meshStandardMaterial color="#a89b84"/></mesh>
      <mesh position={[0, 2.2, 0.1]}><boxGeometry args={[1.05, 0.12, 0.08]}/><meshStandardMaterial color="#a89b84"/></mesh>
    </group>
    <mesh position={[-2.15, 11.5, 3.02]}><boxGeometry args={[0.22, 16.5, 0.24]}/><meshStandardMaterial color="#9a8f7d"/></mesh>
    <mesh position={[2.15, 11.5, 3.02]}><boxGeometry args={[0.22, 16.5, 0.24]}/><meshStandardMaterial color="#9a8f7d"/></mesh>
    <TowerBanner side={side}/>
  </group>
);

const GableTrim: React.FC<{width: number; height: number; z: number}> = ({width, height, z}) => {
  const half = width / 2;
  const angle = Math.atan2(height, half);
  const length = Math.sqrt(half * half + height * height);
  return <group>
    <mesh position={[-half / 2, height / 2, z]} rotation={[0, 0, angle]} castShadow>
      <boxGeometry args={[length + 0.12, 0.28, 0.24]}/>
      <meshStandardMaterial color="#d5c9b2" roughness={0.94}/>
    </mesh>
    <mesh position={[half / 2, height / 2, z]} rotation={[0, 0, -angle]} castShadow>
      <boxGeometry args={[length + 0.12, 0.28, 0.24]}/>
      <meshStandardMaterial color="#d5c9b2" roughness={0.94}/>
    </mesh>
    <mesh position={[0, 0.10, z]} castShadow>
      <boxGeometry args={[width + 0.38, 0.32, 0.30]}/>
      <meshStandardMaterial color="#c5b99f" roughness={0.96}/>
    </mesh>
    <mesh position={[0, height * 0.62, z + 0.02]}>
      <boxGeometry args={[0.78, 0.78, 0.16]}/>
      <meshStandardMaterial color="#9b8e79" roughness={0.95}/>
    </mesh>
    <mesh position={[0, height * 0.62, z + 0.115]}>
      <circleGeometry args={[0.25, 12]}/>
      <meshStandardMaterial color="#d8cbb3" roughness={0.9}/>
    </mesh>
  </group>;
};

const Cathedral: React.FC<{materials: CityMaterials}> = ({materials}) => (
  <group position={[0, 0, -55]}>
    <mesh position={[0,0.25,-14]} castShadow receiveShadow><boxGeometry args={[24,0.6,36]}/><meshStandardMaterial color="#918775" roughness={1}/></mesh>
    <mesh position={[0,0.68,-14]} castShadow><boxGeometry args={[22.5,0.22,34.5]}/><meshStandardMaterial color="#c0b49e" roughness={0.96}/></mesh>
    {Array.from({length:5},(_,i)=><mesh key={i} position={[0,0.14+i*0.12,5.0-i*0.65]} castShadow><boxGeometry args={[8.2-i*0.7,0.24,0.88]}/><meshStandardMaterial color={i%2?"#b7aa94":"#c9bda8"} roughness={0.95}/></mesh>)}
    {/* The building is oriented around a real front crossing: a tall nave recedes behind a stepped west front. */}
    <mesh position={[0, 8.1, -15.2]} castShadow receiveShadow><boxGeometry args={[14.2, 16.2, 34]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.06} roughness={0.96}/></mesh>
    {[-1, 1].map(side => <React.Fragment key={side}><mesh position={[side * 8.9, 4.2, -15.0]} castShadow><boxGeometry args={[4.0, 8.4, 31]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.05} roughness={0.97}/></mesh><group position={[side * 8.9, 8.35, -15.0]}><GableRoof width={4.8} depth={32.2} height={1.7} color="#696862" surface={materials.roof}/></group></React.Fragment>)}
    <mesh position={[0, 6.2, -15.0]} castShadow><boxGeometry args={[23.5, 12.4, 10.5]}/><meshStandardMaterial color="#c1b59f" roughness={0.95}/></mesh>
    <group position={[0, 16.1, -15.2]}><GableRoof width={15.6} depth={35.4} height={5.2} color="#555955" surface={materials.roof}/></group>
    <group position={[0, 12.5, -15.0]}><GableRoof width={24.2} depth={11.4} height={4.1} color="#615f58" surface={materials.roof}/></group>

    {/* Broad west front, made from several stepped planes rather than one blank slab. */}
    <mesh position={[0, 8.5, 1.7]} castShadow><boxGeometry args={[17.3, 17, 2.7]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.055} roughness={0.94}/></mesh>
    <group position={[0, 16.15, 0]}>
      <TriangleGable width={15.6} height={5.2} color="#ffffff" z={3.42} surface={materials.masonry}/>
      <GableTrim width={15.6} height={5.2} z={3.60}/>
    </group>
    <mesh position={[0, 17.05, 3.72]}><boxGeometry args={[10.8, 0.34, 0.25]}/><meshStandardMaterial color="#a99b84" roughness={0.94}/></mesh>
    <mesh position={[0, 22.0, 3.76]}><boxGeometry args={[0.18, 2.2, 0.18]}/><meshStandardMaterial color="#ded0b6"/></mesh>
    <mesh position={[0, 22.45, 3.76]}><boxGeometry args={[1.3, 0.18, 0.18]}/><meshStandardMaterial color="#ded0b6"/></mesh>

    <CathedralTower side={-1} materials={materials}/>
    <CathedralTower side={1} materials={materials}/>

    {/* Deep central portal with multiple stone archivolts and a recessed double door. */}
    <group position={[0, 1.1, 3.16]}>
      <PointedArch width={5.2} height={7.4} color="#867a67" z={0.08}/>
      <PointedArch width={4.25} height={6.55} color="#473f36" z={0.16}/>
      <PointedArch width={3.5} height={5.7} color="#2f3435" z={0.24}/>
      <mesh position={[0, 2.2, 0.34]}><boxGeometry args={[2.78, 4.4, 0.18]}/><meshStandardMaterial color="#4c4035" roughness={0.98}/></mesh>
      <mesh position={[-0.7, 2.2, 0.45]}><boxGeometry args={[0.055, 4.0, 0.05]}/><meshStandardMaterial color="#9a805d"/></mesh>
      <mesh position={[0.7, 2.2, 0.45]}><boxGeometry args={[0.055, 4.0, 0.05]}/><meshStandardMaterial color="#9a805d"/></mesh>
      <mesh position={[0, 2.15, 0.46]}><boxGeometry args={[0.07, 4.1, 0.05]}/><meshStandardMaterial color="#a18a67"/></mesh>
      <mesh position={[0, 0.15, 0.48]}><boxGeometry args={[3.8, 0.3, 0.45]}/><meshStandardMaterial color="#d1c5ae"/></mesh>
    </group>
    {[-1, 1].map(side => <group key={side} position={[side * 3.35, 4.6, 3.2]}>
      <mesh position={[0, 0, 0]}><boxGeometry args={[0.6, 9.2, 0.75]}/><meshStandardMaterial color="#d5c9b2"/></mesh>
      <mesh position={[0, -4.25, 0.18]}><boxGeometry args={[1.05, 0.55, 1.0]}/><meshStandardMaterial color="#8f8574"/></mesh>
      <mesh position={[0, 4.55, 0.15]}><boxGeometry args={[1.05, 0.48, 1.0]}/><meshStandardMaterial color="#8f8574"/></mesh>
    </group>)}

    {/* Rose window and three lancets create a readable vertical hierarchy. */}
    <mesh position={[0, 13.0, 3.12]}><circleGeometry args={[2.15, 48]}/><meshStandardMaterial color="#8c806e"/></mesh>
    <mesh position={[0, 13.0, 3.2]}><circleGeometry args={[1.78, 48]}/><meshStandardMaterial color="#40535e"/></mesh>
    <mesh position={[0, 13.0, 3.28]}><torusGeometry args={[1.76, 0.13, 8, 48]}/><meshStandardMaterial color="#d1c5ae"/></mesh>
    {Array.from({length: 12}, (_, i) => <mesh key={i} position={[0, 13.0, 3.34]} rotation={[0, 0, i * Math.PI / 6]}><boxGeometry args={[0.11, 3.28, 0.1]}/><meshStandardMaterial color="#d1c5ae"/></mesh>)}
    <mesh position={[0, 13.0, 3.4]}><circleGeometry args={[0.42, 24]}/><meshStandardMaterial color="#d1c5ae"/></mesh>
    {[-1, 1].map(side => <group key={side} position={[side * 4.9, 7.8, 3.18]}>
      <PointedArch width={2.15} height={4.4} color="#746d60" z={0.06}/>
      <PointedArch width={1.48} height={3.8} color={palette.glass} z={0.12}/>
      <mesh position={[0, 1.65, 0.18]}><boxGeometry args={[0.11, 3.3, 0.1]}/><meshStandardMaterial color="#d0c4ae"/></mesh>
    </group>)}

    {/* Side windows, vertical piers and flying buttresses expose the nave's depth. */}
    {[-1, 1].map(side => <React.Fragment key={side}>
      {[-4, -11, -18, -25].map(z => <group key={z} position={[side * 10.92, 3.9, z]} rotation={[0, side * Math.PI / 2, 0]}>
        <PointedArch width={1.75} height={3.8} color="#716b5e" z={0.08}/>
        <PointedArch width={1.18} height={3.2} color={palette.glass} z={0.14}/>
        <mesh position={[0, 1.45, 0.2]}><boxGeometry args={[0.09, 2.9, 0.08]}/><meshStandardMaterial color="#c7baa3"/></mesh>
      </group>)}
      {[-5, -13, -21, -29].map(z => <group key={z} position={[side * 12.1, 0, z]}>
        <mesh position={[0, 6.0, 0]}><boxGeometry args={[1.25, 12.0, 1.7]}/><meshStandardMaterial color="#a49a87"/></mesh>
        <mesh position={[0, 10.55, 0]}><boxGeometry args={[1.8, 0.65, 2.2]}/><meshStandardMaterial color="#c9bda7"/></mesh>
        <mesh position={[side * -1.05, 11.5, 0]} rotation={[0, 0, side * 0.48]}><boxGeometry args={[1.15, 8.8, 1.45]}/><meshStandardMaterial color="#b5aa95"/></mesh>
      </group>)}
    </React.Fragment>)}
  </group>
);

const MarketStall: React.FC<{x: number; z: number; color: string; phase: number}> = ({x, z, color, phase}) => {
  const frame = useCurrentFrame();
  const awningSway = Math.sin(frame / 16 + phase) * 0.018;
  return <group position={[x, 0, z]}>
    <mesh position={[0, 1.45, 0]} castShadow receiveShadow><boxGeometry args={[3.5, 0.28, 2.3]}/><meshStandardMaterial color="#76533b" roughness={0.95}/></mesh>
    {[-1, 1].map(s => <React.Fragment key={s}>
      <mesh position={[s * 1.55, 1.65, 0]}><boxGeometry args={[0.13, 3.3, 0.13]}/><meshStandardMaterial color="#49382c"/></mesh>
      <mesh position={[s * 1.55, 3.05, -0.9]}><boxGeometry args={[0.13, 0.13, 0.13]}/><meshStandardMaterial color="#49382c"/></mesh>
    </React.Fragment>)}
    <group position={[0, 3.0, 0]} rotation={[0, 0, awningSway]}>
      <GableRoof width={4.2} depth={3.0} height={0.95} color={color}/>
      {Array.from({length: 7}, (_, i) => <mesh key={i} position={[-1.8 + i * 0.6, -0.12, 1.52]}><boxGeometry args={[0.55, 0.28, 0.08]}/><meshStandardMaterial color={i % 2 === 0 ? "#e5d6b8" : color}/></mesh>)}
    </group>
    <mesh position={[0, 2.05, 1.12]}><boxGeometry args={[3.25, 0.95, 0.12]}/><meshStandardMaterial color="#513e30"/></mesh>
    {Array.from({length: 7}, (_, i) => <mesh key={i} position={[-1.25 + i * 0.4, 1.68, 0.18]}><sphereGeometry args={[0.18, 9, 7]}/><meshStandardMaterial color={(["#a64f3d", "#c28a36", "#71834f"] as const)[i % 3]!}/></mesh>)}
    {[-1, 1].map(s => <mesh key={s} position={[s * 2.0, 0.65, -0.5]}><boxGeometry args={[0.7, 1.1, 0.75]}/><meshStandardMaterial color="#806044"/></mesh>)}
  </group>;
};

const Fountain: React.FC<{materials: CityMaterials}> = ({materials}) => (
  <group position={[4.5, 0, -37]}>
    <mesh position={[0, 0.35, 0]} castShadow receiveShadow><cylinderGeometry args={[2.65, 2.8, 0.7, 12]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.045} roughness={0.95}/></mesh>
    <mesh position={[0, 0.74, 0]} castShadow><cylinderGeometry args={[2.4, 2.4, 0.12, 12]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.035}/></mesh>
    <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[2.18, 2.18, 0.08, 16]}/><meshStandardMaterial color="#6f8989" roughness={0.28} metalness={0.12}/></mesh>
    <mesh position={[0, 1.35, 0]} castShadow><cylinderGeometry args={[0.55, 0.8, 1.15, 8]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.04}/></mesh>
    <mesh position={[0, 2.0, 0]}><cylinderGeometry args={[0.85, 0.95, 0.22, 10]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.035}/></mesh>
    <mesh position={[0, 2.4, 0]}><sphereGeometry args={[0.24, 10, 8]}/><meshStandardMaterial color="#6f8989" roughness={0.24}/></mesh>
  </group>
);


const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: {value: new THREE.Vector3(-38,22,-90).normalize()},
      uTime: {value: 0},
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vDirection;
      uniform vec3 uSunDirection;
      uniform float uTime;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),
                   mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
      }
      float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i=0; i<5; i++) {
          value += noise(p)*amplitude;
          p = p*2.03 + vec2(13.7,7.1);
          amplitude *= 0.5;
        }
        return value;
      }
      void main() {
        vec3 dir = normalize(vDirection);
        float elevation = dir.y;
        vec3 horizon = vec3(0.73,0.48,0.38);
        vec3 midSky = vec3(0.43,0.61,0.72);
        vec3 zenith = vec3(0.16,0.30,0.48);
        float blend = smoothstep(-0.12,0.72,elevation);
        vec3 sky = mix(horizon,zenith,blend);
        sky = mix(sky,midSky,smoothstep(0.02,0.32,elevation)*(1.0-smoothstep(0.34,0.72,elevation)));
        float warmHorizon = exp(-pow((elevation+0.025)*5.0,2.0));
        sky = mix(sky,horizon*1.18,warmHorizon*0.38);

        float sunDot = max(dot(dir,normalize(uSunDirection)),0.0);
        float aureole = pow(sunDot,10.0)*0.24;
        float corona = pow(sunDot,54.0)*0.55;
        sky += vec3(1.0,0.54,0.30)*aureole + vec3(1.0,0.78,0.52)*corona;

        // Direction-projected noise makes one seamless cloud field across the whole sky dome.
        vec2 cloudUv = dir.xz * (4.4 / max(0.48,elevation+0.86));
        cloudUv += vec2(uTime*0.014,uTime*0.0025);
        float broad = fbm(cloudUv*0.82);
        float detail = fbm(cloudUv*2.05 + vec2(6.7,2.9));
        float cloudField = broad*0.76 + detail*0.24;
        float cloudShape = smoothstep(0.47,0.67,cloudField);
        float cloudBand = smoothstep(-0.055,0.075,elevation) * (1.0-smoothstep(0.39,0.61,elevation));
        float cloudAlpha = cloudShape * cloudBand * 0.48;
        vec3 cloudShadow = vec3(0.49,0.43,0.45);
        vec3 cloudLit = mix(vec3(0.82,0.65,0.60),vec3(1.0,0.83,0.68),smoothstep(0.03,0.42,sunDot));
        vec3 cloudColor = mix(cloudShadow,cloudLit,smoothstep(0.47,0.76,cloudField));
        sky = mix(sky,cloudColor,cloudAlpha);
        gl_FragColor = vec4(sky,1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  }), []);
  material.uniforms.uTime!.value = frame / 30;
  return <mesh position={[0,20,-35]}><sphereGeometry args={[220,64,32]}/><primitive object={material} attach="material"/></mesh>;
};

const CathedralQuarter: React.FC<{materials: CityMaterials}> = ({materials}) => {
  const sideBuildings = [
    {x:-27,z:-37,w:5.8,d:8.2,h:6.8,c:"#b7a58d",r:"#805544"},
    {x:27,z:-38,w:6.4,d:8.5,h:7.7,c:"#a89c87",r:"#605c55"},
    {x:-27,z:-51,w:6.5,d:8.6,h:8.4,c:"#b5a28a",r:"#6f5146"},
    {x:27,z:-52,w:5.7,d:8.0,h:6.5,c:"#c0ad92",r:"#8b5946"},
    {x:-27,z:-65,w:5.6,d:8.4,h:6.2,c:"#9f9b8e",r:"#665f57"},
    {x:27,z:-66,w:6.8,d:8.2,h:7.6,c:"#b4a58f",r:"#735347"},
    {x:-27,z:-79,w:6.2,d:8.8,h:7.4,c:"#baa88e",r:"#795442"},
    {x:27,z:-80,w:5.8,d:8.0,h:6.8,c:"#a99a85",r:"#625d54"},
  ];
  const rearBuildings = Array.from({length:9},(_,i)=>({
    x:-36+i*9,
    z:-101-(i%3)*2.5,
    w:6.6+(i%3)*0.45,
    d:7.0+(i%2),
    h:6.4+(i%4)*0.65,
    c:["#849095","#92918a","#8a8e88"][i%3]!,
    r:["#5a6468","#6b5b54","#6c655b"][i%3]!,
  }));
  return <group>
    {sideBuildings.map((b,i) => {
      const side = b.x < 0 ? -1 : 1;
      return <group key={i} position={[b.x,0,b.z]} rotation={[0,side < 0 ? Math.PI/2 : -Math.PI/2,0]}>
        <mesh position={[0,0.045,0]} castShadow receiveShadow><boxGeometry args={[b.w+0.72,0.19,b.d+0.72]}/><meshStandardMaterial color="#81796b" roughness={1}/></mesh>
        <mesh position={[0,b.h/2,0]} castShadow receiveShadow><boxGeometry args={[b.w,b.h,b.d]}/><meshStandardMaterial color="#ffffff" map={i % 3 === 0 ? materials.masonry.map : materials.plaster.map} bumpMap={i % 3 === 0 ? materials.masonry.bump : materials.plaster.bump} bumpScale={i % 3 === 0 ? 0.045 : 0.018} roughness={0.96}/></mesh>
        <mesh position={[0,0.42,b.d/2+0.08]}><boxGeometry args={[b.w+0.18,0.84,0.18]}/><meshStandardMaterial color="#82796b" roughness={1}/></mesh>
        <group position={[0,b.h,0]}><GableRoof width={b.w+0.7} depth={b.d+0.7} height={b.w*0.29} color={b.r} surface={materials.roof}/></group>
        {[-1,1].map(side => <mesh key={side} position={[side*b.w*0.24,b.h*0.58,b.d/2+0.12]}><boxGeometry args={[0.82,1.35,0.12]}/><meshStandardMaterial color="#405765" roughness={0.8}/></mesh>)}
        <mesh position={[0,1.15,b.d/2+0.13]}><boxGeometry args={[1.0,2.1,0.12]}/><meshStandardMaterial color="#493a30"/></mesh>
        <mesh position={[0,2.25,b.d/2+0.2]}><boxGeometry args={[1.2,0.14,0.18]}/><meshStandardMaterial color="#6e5a46"/></mesh>
      </group>;
    })}
    {rearBuildings.map((b,i) => <group key={i} position={[b.x,0,b.z]}>
      <mesh position={[0,0.045,0]} castShadow receiveShadow><boxGeometry args={[b.w+0.72,0.19,b.d+0.72]}/><meshStandardMaterial color="#777a76" roughness={1}/></mesh>
      <mesh position={[0,b.h/2,0]} castShadow><boxGeometry args={[b.w,b.h,b.d]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.04} roughness={1}/></mesh>
      <group position={[0,b.h,0]}><GableRoof width={b.w+0.5} depth={b.d+0.6} height={2.2+(i%3)*0.35} color={b.r} surface={materials.roof}/></group>
      <mesh position={[0,1.8,b.d/2+0.08]}><boxGeometry args={[0.9,2.3,0.12]}/><meshStandardMaterial color="#403b35"/></mesh>
    </group>)}
  </group>;
};

const Street: React.FC<{materials: CityMaterials}> = ({materials}) => {
  const cobblestones = useMemo(() => {
    const random = createSeededRandom(17017);
    const placements: Array<{x: number; z: number; sx: number; sz: number; rotation: number; color: THREE.Color}> = [];
    const colors = ["#77736c", "#878176", "#958b7b", "#6e6c65", "#a19785", "#827b70"];
    for (let row = 0; row < 226; row++) {
      const zBase = 27.5 - row * 0.62;
      const plaza = zBase < -14;
      const width = plaza ? 46.5 : 13.2;
      const columns = Math.ceil(width / 0.66);
      const offset = row % 2 === 0 ? 0 : 0.33;
      for (let column = 0; column <= columns; column++) {
        const x = -width / 2 + column * 0.66 + offset + (random() - 0.5) * 0.04;
        const z = zBase + (random() - 0.5) * 0.04;
        if (x < -23.6 || x > 23.6) continue;
        if (plaza) {
          const dx = x - 4.5;
          const dz = z + 37;
          const radius = Math.sqrt(dx * dx + dz * dz);
          if (radius < 3.05 || (radius > 11.62 && radius < 12.43) || (radius > 13.32 && radius < 13.91)) continue;
        }
        placements.push({
          x, z,
          sx: 0.92 + random() * 0.16,
          sz: 0.92 + random() * 0.16,
          rotation: (random() - 0.5) * 0.62,
          color: new THREE.Color(colors[Math.floor(random() * colors.length)]!),
        });
      }
    }
    const geometry = new THREE.SphereGeometry(0.34, 8, 6);
    const material = new THREE.MeshStandardMaterial({color: "#ffffff", bumpMap: materials.cobble.bump, bumpScale: 0.012, roughness: 0.94, flatShading: true});
    const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
    mesh.name = "MedievalCityCobblestones";
    mesh.receiveShadow = true;
    const transform = new THREE.Object3D();
    placements.forEach((stone, index) => {
      transform.position.set(stone.x, 0.102, stone.z);
      transform.rotation.set(0, stone.rotation, 0);
      transform.scale.set(stone.sx, 0.30, stone.sz);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, stone.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, []);
  return <group>
    {/* One uninterrupted terrain slab reaches beneath the rear quarter and distant houses. */}
    <mesh position={[0, -0.26, -42]} receiveShadow><boxGeometry args={[104, 0.42, 164]}/><meshStandardMaterial color="#827d73" roughness={1}/></mesh>
    {/* The paved precinct and approach road are bedded into the substrate. */}
    <mesh position={[0, -0.01, -66]} receiveShadow><boxGeometry args={[48, 0.08, 104]}/><meshStandardMaterial color="#ffffff" map={materials.masonry.map} bumpMap={materials.masonry.bump} bumpScale={0.018} roughness={1}/></mesh>
    <mesh position={[0, -0.01, -42]} receiveShadow><boxGeometry args={[14, 0.08, 164]}/><meshStandardMaterial color="#8d877b" roughness={1}/></mesh>
    <mesh position={[4.5, 0.036, -37]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[11.8, 12.25, 48]}/><meshStandardMaterial color="#b2a791" roughness={1}/></mesh>
    <mesh position={[4.5, 0.036, -37]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[13.5, 13.72, 48]}/><meshStandardMaterial color="#716b60" roughness={1}/></mesh>
    <primitive object={cobblestones}/>
  </group>;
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


const CLOUD_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SUN_GLOW_FRAGMENT = `
precision highp float;
varying vec2 vUv;
void main() {
  vec2 q = (vUv - 0.5) * 2.0; float r = length(q);
  float halo = exp(-r*r*4.2); float core = exp(-r*r*19.0);
  float rays = pow(max(0.0,cos(atan(q.y,q.x)*16.0+r*5.0)),22.0) * (1.0 - smoothstep(0.12,1.0,r));
  float alpha = halo*0.20 + core*0.34 + rays*0.055;
  vec3 color = mix(vec3(1.0,0.48,0.20),vec3(1.0,0.82,0.57),core);
  gl_FragColor = vec4(color,alpha);
}`;
const SunGlow: React.FC = () => (
  <group position={[-38,42,-125]}>
    <mesh position={[0,0,-0.4]}><planeGeometry args={[27,27]}/><shaderMaterial vertexShader={CLOUD_VERTEX} fragmentShader={SUN_GLOW_FRAGMENT} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide}/></mesh>
    <mesh position={[0,0,0.03]}><circleGeometry args={[2.0,64]}/><meshBasicMaterial color="#ffdca8" transparent opacity={0.78}/></mesh>
  </group>
);

const Atmosphere: React.FC = () => (
  <group>
    <SunGlow/>
  </group>
);

const CityWorld: React.FC<{cameraPath: CameraPathDefinition; characters?: CharacterSystemSelection[]}> = ({cameraPath, characters}) => {
  const houses = useMemo(makeHouses, []);
  const materials = useCityMaterials();
  const cameraFrom = [...cameraPath.positionPoints[0]!] as [number, number, number];
  const cameraTo = [...cameraPath.positionPoints[cameraPath.positionPoints.length - 1]!] as [number, number, number];
  return <ThreeScene background="#b7c0c1" defaultLighting={false} cameraFrom={cameraFrom} cameraTo={cameraTo} cameraFov={70} cameraAnimation={false} shadows durationInFrames={450}>
    <hemisphereLight args={["#e7ece8", "#81705e", 0.90]}/>
    <directionalLight position={[-42, 52, -92]} intensity={2.55} color="#ffd09a" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-radius={4.5} shadow-camera-left={-72} shadow-camera-right={72} shadow-camera-top={72} shadow-camera-bottom={-72} shadow-camera-near={1} shadow-camera-far={240} shadow-bias={-0.00015}/>
    <directionalLight position={[18, 20, 10]} intensity={0.82} color="#a8c6de"/>
    <directionalLight position={[0, 18, 38]} intensity={1.32} color="#e7d8c6"/>
    <Sky/>
    <Atmosphere/>
    <Street materials={materials}/>
    <CathedralQuarter materials={materials}/>
    {houses.map((house, i) => <House key={i} house={house} materials={materials}/>)}
    <MarketStall x={-18} z={-39} color="#8b4639" phase={0.4}/>
    <MarketStall x={22} z={-40} color="#ad8c4e" phase={1.3}/>
    <Fountain materials={materials}/>
    <Cathedral materials={materials}/>
    <RecipeCharacterCast characters={characters} profile="medieval-city"/>
    <CameraMove cameraPath={cameraPath}/>
  </ThreeScene>;
};

export type MedievalCityProps = {recipe?: SceneRecipe};

export const MedievalCity: React.FC<MedievalCityProps> = ({recipe = medievalCityRecipe}) => {
  const adapted = useMemo(() => adaptMedievalCityRecipe(recipe), [recipe]);
  if (!adapted.success) {
    const details = adapted.issues.map(issue => `${issue.path}: ${issue.message}`).join("\\n");
    throw new Error(`Invalid Medieval City recipe:\\n${details}`);
  }
  return <CityWorld cameraPath={adapted.value.cameraPath} characters={adapted.value.characters}/>;
};
