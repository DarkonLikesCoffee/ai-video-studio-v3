import React, {useEffect, useMemo} from "react";
import {useFrame, useLoader} from "@react-three/fiber";
import {staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import * as THREE from "three";
import {GLTFLoader, type GLTF} from "three/addons/loaders/GLTFLoader.js";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import catalogueJson from "./catalogue.json";

type CatalogueAsset = {
  id: string;
  modelFile: string;
  animationNames: string[];
};
const catalogue = catalogueJson as Record<string, CatalogueAsset>;

export type AssetModelProps = {
  id: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  animation?: string;
};

/** Loads a catalogue GLTF/GLB once and clones it safely for static or animated scene instances. */
export const AssetModel: React.FC<AssetModelProps> = ({
  id,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  animation,
}) => {
  const asset = catalogue[id];
  if (!asset) throw new Error("Unknown AssetModel id: " + id);
  const url = staticFile("assets/" + id + "/" + asset.modelFile);
  const gltf = useLoader(GLTFLoader, url) as GLTF;
  const object = useMemo(() => clone(gltf.scene), [gltf.scene]);
  const mixer = useMemo(() => {
    if (!animation) return null;
    const clip = gltf.animations.find((candidate) => candidate.name === animation);
    if (!clip) {
      throw new Error("Asset " + id + " has no animation named \"" + animation + "\". Available: " + gltf.animations.map((item) => item.name).join(", "));
    }
    const next = new THREE.AnimationMixer(object);
    next.clipAction(clip).play();
    return next;
  }, [animation, gltf.animations, id, object]);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  useFrame(() => {
    if (mixer) mixer.setTime(frame / fps);
  });
  useEffect(() => {\n    return () => {\n      mixer?.stopAllAction();\n    };\n  }, [mixer]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={object} />
    </group>
  );
};
