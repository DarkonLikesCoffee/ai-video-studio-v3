import React, {useEffect, useMemo} from "react";
import {useFrame, useLoader} from "@react-three/fiber";
import {staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {GLTFLoader, type GLTF} from "three/addons/loaders/GLTFLoader.js";
import {createQuaterniusCharacter} from "./create-character";
import type {QuaterniusCharacterConfig, QuaterniusOutfitId} from "./catalog";

export type QuaterniusCharacterProps = {
  config: QuaterniusCharacterConfig;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
};

/** A Remotion-frame-driven Quaternius character. Place inside ThreeScene. */
export const QuaterniusCharacter: React.FC<QuaterniusCharacterProps> = ({
  config,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}) => {
  const outfitIds = useMemo(
    () => Array.from(new Set<QuaterniusOutfitId>([
      ...Object.values(config.parts),
      ...config.accessories.map((id) => id.slice(0, id.lastIndexOf("/")) as QuaterniusOutfitId),
    ])),
    [config.parts, config.accessories],
  );
  const urls = useMemo(
    () => outfitIds.map((id) => staticFile("characters/quaternius/" + id + ".glb")),
    [outfitIds],
  );
  const loadedModels = useLoader(GLTFLoader, urls) as GLTF[];
  const sourceModels = useMemo(
    () => new Map(outfitIds.map((id, index) => [id, loadedModels[index]!] as const)),
    [outfitIds, loadedModels],
  );
  const character = useMemo(
    () => createQuaterniusCharacter(config, sourceModels),
    [config, sourceModels],
  );

  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  useFrame(() => {
    character.mixer.setTime(frame / fps);
  });

  useEffect(() => () => character.dispose(), [character]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={character.group} />
    </group>
  );
};
