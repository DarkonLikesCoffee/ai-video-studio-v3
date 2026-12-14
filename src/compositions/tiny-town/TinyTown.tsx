import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {AssetModel} from "../../shared/assets/AssetModel";
import {GroundPlane, ThreeScene} from "../../shared/three-scene";

export const TINY_TOWN_DURATION = 360;

const House: React.FC<{position: [number, number, number]; variant?: boolean}> = ({position, variant = false}) => (
  <group position={position} rotation={[0, variant ? Math.PI / 2 : 0, 0]}>
    {/* Four complete walls assembled from the pack's two-metre modular pieces. */}
    <AssetModel id="medieval-village/wall-plaster-straight" position={[-1, 0, -2]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[1, 0, -2]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[-2, 0, -1]} rotation={[0, Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[-2, 0, 1]} rotation={[0, Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[2, 0, -1]} rotation={[0, -Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[2, 0, 1]} rotation={[0, -Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/wall-plaster-door-round" position={[-1, 0, 2]} />
    <AssetModel id="medieval-village/wall-plaster-window-wide-flat" position={[1, 0, 2]} />
    <AssetModel id="medieval-village/roof-round-tiles-4x4" position={[0, 3.0, 0]} scale={0.92} />
    <AssetModel id="medieval-village/roof-dormer-round-tile" position={[0.2, 3.75, -1.35]} scale={0.78} />
  </group>
);

const StreetLayer: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]}>
      <planeGeometry args={[26, 20]} />
      <meshStandardMaterial color="#b49a76" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 1.9]}>
      <planeGeometry args={[4.2, 15]} />
      <meshStandardMaterial color="#74614f" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 1.9]}>
      <planeGeometry args={[0.07, 15]} />
      <meshStandardMaterial color="#ddc9a7" roughness={1} />
    </mesh>
  </group>
);

const VillageFoliage: React.FC = () => (
  <>
    <AssetModel id="stylized-nature/pine-1" position={[-8, 0, 1.2]} scale={0.82} />
    <AssetModel id="stylized-nature/pine-1" position={[7.2, 0, -6.8]} scale={0.92} />
    <AssetModel id="stylized-nature/bush-common-flowers" position={[-6.4, 0, 4.0]} scale={0.7} />
    <AssetModel id="stylized-nature/bush-common-flowers" position={[5.1, 0, 4.6]} scale={0.8} />
    <AssetModel id="stylized-nature/rock-medium-1" position={[-4.2, 0, 4.4]} scale={0.72} />
  </>
);

const TownHud: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = 0.78 + Math.sin(frame / 11) * 0.12;
  const scan = (frame * 4) % 500;
  return (
    <div style={{position:"absolute", inset:0, pointerEvents:"none", color:"#f8f2e7", fontFamily:"Arial, sans-serif"}}>
      <div style={{position:"absolute", left:64, top:50, fontSize:14, fontWeight:700, letterSpacing:4, textShadow:"0 2px 8px rgba(20,35,42,.35)"}}>
        ASSET LIBRARY <span style={{color:"#f0be71"}}>/ V1 FIELD TEST</span>
      </div>
      <div style={{position:"absolute", left:64, top:88, fontSize:44, fontWeight:800, letterSpacing:1, textShadow:"0 3px 22px rgba(20,35,42,.42)"}}>
        TINY TOWN
      </div>
      <div style={{position:"absolute", left:64, top:148, textAlign:"left", fontSize:12, lineHeight:1.55, fontWeight:700, letterSpacing:2, color:"#263a42", textShadow:"0 1px 3px rgba(255,255,255,.25)"}}>
        <div>10 CURATED ASSETS</div>
        <div style={{opacity:pulse}}>3 PACKS · VERIFIED CC0</div>
      </div>
      <div style={{position:"absolute", left:64, bottom:56, width:500, height:2, background:"rgba(35,49,54,.25)"}}>
        <div style={{height:2, width:scan, maxWidth:500, background:"#b66f43"}} />
      </div>
      <div style={{position:"absolute", left:64, bottom:72, fontSize:13, fontWeight:700, letterSpacing:2, color:"#34464b", textShadow:"0 1px 3px rgba(255,255,255,.35)"}}>
        MEDIEVAL VILLAGE · STYLIZED NATURE · ANIMATED ANIMALS
      </div>
      <div style={{position:"absolute", right:64, bottom:56, fontSize:12, fontWeight:700, letterSpacing:2, color:"#34464b"}}>
        REMOTION / THREE.JS / GLTF
      </div>
    </div>
  );
};

export const TinyTown: React.FC = () => {
  const frame = useCurrentFrame();
  const foxX = interpolate(frame, [0, 260, 359], [-1.45, 0.2, 0.95], {extrapolateLeft:"clamp", extrapolateRight:"clamp"});
  const foxZ = 2.15 + Math.sin(frame / 18) * 0.12;
  return (
    <AbsoluteFill style={{background:"#9eb9c4"}}>
      <ThreeScene
        background="#9eb9c4"
        defaultLighting={false}
        cameraFrom={[11.8, 8.0, 14.6]}
        cameraTo={[9.9, 7.1, 12.2]}
        cameraFov={40}
        durationInFrames={TINY_TOWN_DURATION}
      >
        <hemisphereLight args={["#e2efff", "#6e563b", 1.25]} />
        <directionalLight position={[7, 12, 8]} intensity={2.1} />
        <directionalLight position={[-6, 7, -4]} intensity={0.65} color="#c2dbe5" />
        <GroundPlane color="#b49a76" width={30} depth={22} />
        <StreetLayer />
        <House position={[-5.2, 0, -2.7]} />
        <House position={[3.2, 0, -4.1]} variant />
        <VillageFoliage />
        <AssetModel id="medieval-village/prop-wagon" position={[3.7, 0, 3.6]} rotation={[0, -0.25, 0]} scale={0.75} />
        <AssetModel id="animated-animals/fox" position={[foxX, 0.02, foxZ]} rotation={[0, Math.PI / 2, 0]} scale={0.2} animation="Walk" />
      </ThreeScene>
      <TownHud />
    </AbsoluteFill>
  );
};
