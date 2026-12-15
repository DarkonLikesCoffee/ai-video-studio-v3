import React from "react";
import {ThreeCanvas} from "@remotion/three";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";

type CameraRigProps = {from?: [number, number, number]; to?: [number, number, number]; lookAt?: [number, number, number]; durationInFrames?: number};
const CameraRig: React.FC<CameraRigProps> = ({from = [5, 3, 8], to = [3.8, 2.5, 7], lookAt = [0, 1, 0], durationInFrames: sceneDuration}) => {
  const frame = useCurrentFrame();
  const {durationInFrames: compositionDuration} = useVideoConfig();
  const {camera} = useThree();
  const durationInFrames = sceneDuration ?? compositionDuration;
  const t = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  camera.position.set(...from.map((v, i) => THREE.MathUtils.lerp(v, to[i]!, t)) as [number, number, number]);
  camera.lookAt(...lookAt);
  return null;
};

type ThreeSceneProps = {children?: React.ReactNode; background?: string; fog?: string; fogNear?: number; fogFar?: number; shadows?: boolean; defaultLighting?: boolean; cameraFrom?: [number, number, number]; cameraTo?: [number, number, number]; cameraFov?: number; cameraAnimation?: boolean; durationInFrames?: number};
export const ThreeScene: React.FC<ThreeSceneProps> = ({children, background = "#111a2a", fog, fogNear = 8, fogFar = 26, shadows = false, defaultLighting = true, cameraFrom, cameraTo, cameraFov = 38, cameraAnimation = true, durationInFrames}) => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows={shadows} camera={{position: cameraFrom ?? [5, 3, 8], fov: cameraFov}}>
      <color attach="background" args={[background]} />
      {fog ? <fog attach="fog" args={[fog, fogNear, fogFar]} /> : null}
      {defaultLighting ? <>
        <ambientLight intensity={0.55} />
        <directionalLight position={[5, 8, 4]} intensity={2.1} castShadow={false} />
        <directionalLight position={[-5, 4, -3]} intensity={0.75} color="#8db9ff" />
        <pointLight position={[0, 5, -5]} intensity={1.1} color="#ffd3a1" />
      </> : null}
      {cameraAnimation ? <CameraRig {...(cameraFrom ? {from: cameraFrom} : {})} {...(cameraTo ? {to: cameraTo} : {})} {...(durationInFrames ? {durationInFrames} : {})} /> : null}
      {children}
    </ThreeCanvas>
  );
};

export const GroundPlane: React.FC<{color?: string; width?: number; depth?: number}> = ({color = "#293648", width = 18, depth = 18}) => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow={false}><planeGeometry args={[width, depth, 1, 1]} /><meshStandardMaterial color={color} roughness={1} /></mesh>;

export const LowPolyRock: React.FC<{position?: [number, number, number]; scale?: [number, number, number]; color?: string}> = ({position = [0, 0, 0], scale = [1, 1.4, 1], color = "#596477"}) => <mesh position={position} scale={scale} castShadow={false}><coneGeometry args={[1, 2, 6, 1]} /><meshStandardMaterial color={color} roughness={0.95} flatShading /></mesh>;

export const LowPolyCharacter: React.FC<{position?: [number, number, number]; color?: string}> = ({position = [0, 0, 0], color = "#d8b68a"}) => <group position={position}><mesh position={[0, 0.65, 0]}><capsuleGeometry args={[0.28, 0.68, 3, 5]} /><meshStandardMaterial color={color} roughness={0.82} flatShading /></mesh><mesh position={[0, 1.25, 0]}><icosahedronGeometry args={[0.28, 1]} /><meshStandardMaterial color="#e5c8a5" roughness={0.9} flatShading /></mesh></group>;
