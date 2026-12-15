import React, {useMemo} from "react";
import {AbsoluteFill, staticFile, useCurrentFrame} from "remotion";
import {ThreeWebGPUCanvas} from "@remotion/three/webgpu";
import {useLoader, useThree} from "@react-three/fiber";
import * as THREE from "three";
import {GLTFLoader, type GLTF} from "three/addons/loaders/GLTFLoader.js";
import {TerrainGenerator} from "three/addons/generators/TerrainGenerator.js";
import {ForestGenerator} from "three/addons/generators/ForestGenerator.js";
import catalogueJson from "../../shared/assets/catalogue.json";

type TreeAsset = {
  id: string;
  pack: string;
  modelFile: string;
  pivotOffsetMeters: [number, number, number];
  sizeMeters: [number, number, number];
};

const TREE_ASSET_IDS = [
  "stylized-nature/common-tree-1",
  "stylized-nature/common-tree-2",
  "stylized-nature/pine-1",
] as const;
const catalogue = catalogueJson as unknown as Record<string, TreeAsset>;
const treeAssets = TREE_ASSET_IDS.map((id) => {
  const asset = catalogue[id];
  if (!asset) throw new Error("Missing tree asset in catalogue: " + id);
  return asset;
});

type GeneratedWorld = {
  leftPlot: THREE.Group;
  rightTerrain: THREE.Group;
  forest: ForestGenerator;
  placements: THREE.Matrix4[];
  placementCount: number;
};

const createWorld = (): GeneratedWorld => {
  const terrain = new TerrainGenerator({
    seed: 20261215,
    size: 130,
    segments: 128,
    heightScale: 38,
    frequency: 0.014,
    erosion: 0.7,
    valleyBias: 1.15,
    talusPasses: 8,
  });
  const terrainGroup = terrain.build();

  const forest = new ForestGenerator({
    seed: 4317,
    count: 1800,
    radius: 1.3,
    height: 4,
    minScale: 0.55,
    maxScale: 1.35,
    altitudeMin: 0.08,
    altitudeMax: 0.78,
    minSlope: 0.45,
    densityFrequency: 0.014,
    from: 0,
    to: 1000,
    castShadow: false,
  });
  const primitiveForest = forest.build(terrain);
  if (!forest.mesh) throw new Error("ForestGenerator did not create its placement mesh.");

  const placements: THREE.Matrix4[] = [];
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < forest.mesh.count; i++) {
    forest.mesh.getMatrixAt(i, matrix);
    placements.push(matrix.clone());
  }

  const leftPlot = new THREE.Group();
  leftPlot.position.x = -72;
  leftPlot.add(terrainGroup, primitiveForest);

  const rightTerrain = new THREE.Group();
  rightTerrain.position.x = 72;
  rightTerrain.add(terrainGroup.clone(true));

  return {leftPlot, rightTerrain, forest, placements, placementCount: placements.length};
};

const AssetForest: React.FC<{placements: THREE.Matrix4[]}> = ({placements}) => {
  const urls = treeAssets.map((asset) => staticFile("assets/" + asset.pack + "/" + asset.modelFile));
  const gltfs = useLoader(GLTFLoader, urls) as GLTF[];

  const group = useMemo(() => {
    const result = new THREE.Group();
    result.name = "Existing GLTF trees placed by ForestGenerator";
    result.position.x = 72;

    treeAssets.forEach((asset, assetIndex) => {
      const gltf = gltfs[assetIndex];
      if (!gltf) return;
      gltf.scene.updateMatrixWorld(true);

      const placementIndices = placements
        .map((_, index) => index)
        .filter((index) => index % treeAssets.length === assetIndex);
      if (placementIndices.length === 0) return;

      const sourceMeshes: THREE.Mesh[] = [];
      gltf.scene.traverse((object) => {
        const candidate = object as THREE.Mesh;
        if (candidate.isMesh) sourceMeshes.push(candidate);
      });

      const fitToGeneratorHeight = 4 / asset.sizeMeters[1];
      const fitMatrix = new THREE.Matrix4().makeScale(
        fitToGeneratorHeight,
        fitToGeneratorHeight,
        fitToGeneratorHeight,
      );
      const pivotMatrix = new THREE.Matrix4().makeTranslation(...asset.pivotOffsetMeters);

      sourceMeshes.forEach((source, meshIndex) => {
        const instance = new THREE.InstancedMesh(
          source.geometry,
          source.material,
          placementIndices.length,
        );
        instance.name = asset.id + "-mesh-" + meshIndex;
        instance.castShadow = true;
        instance.receiveShadow = true;

        const modelMatrix = pivotMatrix.clone().multiply(source.matrixWorld);
        placementIndices.forEach((placementIndex, instanceIndex) => {
          const transform = placements[placementIndex]!
            .clone()
            .multiply(fitMatrix)
            .multiply(modelMatrix);
          instance.setMatrixAt(instanceIndex, transform);
        });
        instance.instanceMatrix.needsUpdate = true;
        instance.computeBoundingSphere();
        result.add(instance);
      });
    });

    return result;
  }, [gltfs, placements]);

  return <primitive object={group} />;
};

const EvaluationCamera: React.FC<{forest: ForestGenerator}> = ({forest}) => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const progress = Math.min(1, frame / 89);
  camera.position.set(-5 + progress * 10, 112, 282 - progress * 12);
  camera.lookAt(0, 3, 0);
  camera.updateMatrixWorld();
  forest.setCameraPosition(camera.position);
  return null;
};

const GeneratorEvaluationScene: React.FC = () => {
  const world = useMemo(createWorld, []);

  return (
    <>
      <color attach="background" args={["#b7d0dd"]} />
      <fog attach="fog" args={["#b7d0dd", 150, 430]} />
      <hemisphereLight args={["#e5f2ff", "#59634b", 1.25]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[-90, 120, 70]} intensity={2.8} color="#fff0d3" />
      <directionalLight position={[80, 65, -80]} intensity={0.9} color="#c7ddff" />
      <primitive object={world.leftPlot} />
      <primitive object={world.rightTerrain} />
      <AssetForest placements={world.placements} />
      <EvaluationCamera forest={world.forest} />
    </>
  );
};

export const ThreeGeneratorEvaluation: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: "#b7d0dd"}}>
    <ThreeWebGPUCanvas
      width={1920}
      height={1080}
      camera={{position: [0, 112, 282], fov: 45, near: 0.1, far: 1000}}
      style={{width: "100%", height: "100%"}}
    >
      <GeneratorEvaluationScene />
    </ThreeWebGPUCanvas>
    <div style={{
      position: "absolute",
      top: 28,
      left: "4%",
      width: "42%",
      color: "#182b35",
      fontFamily: "Arial, sans-serif",
      fontSize: 24,
      fontWeight: 700,
      textShadow: "0 1px 2px rgba(255,255,255,.55)",
    }}>
      A — OFFICIAL FOREST GENERATOR
      <div style={{fontSize: 15, fontWeight: 400}}>Its built-in instanced tree geometry</div>
    </div>
    <div style={{
      position: "absolute",
      top: 28,
      right: "4%",
      width: "42%",
      textAlign: "right",
      color: "#182b35",
      fontFamily: "Arial, sans-serif",
      fontSize: 24,
      fontWeight: 700,
      textShadow: "0 1px 2px rgba(255,255,255,.55)",
    }}>
      B — EXISTING ASSET LIBRARY
      <div style={{fontSize: 15, fontWeight: 400}}>Same generated positions, GLTF tree models</div>
    </div>
  </AbsoluteFill>
);
