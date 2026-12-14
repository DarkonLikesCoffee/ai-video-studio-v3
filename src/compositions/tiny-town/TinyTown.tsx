import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {AssetModel} from "../../shared/assets/AssetModel";
import {GroundPlane, ThreeScene} from "../../shared/three-scene";

export const TINY_TOWN_DURATION = 360;

const House: React.FC<{position: [number, number, number]; variant?: boolean}> = ({position, variant = false}) => (
  <group position={position}>
    <AssetModel id="medieval-village/wall-plaster-straight" position={[-2, 0, -2]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[0, 0, -2]} />
    <AssetModel id="medieval-village/wall-plaster-straight" position={[-2, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
    <AssetModel id={variant ? "medieval-village/wall-unevenbrick-straight" : "medieval-village/wall-plaster-door-round"} position={[0, 0, 0]} />
    <AssetModel id="medieval-village/wall-plaster-window-wide-flat" position={[-2, 0, 2]} rotation={[0, Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/roof-roundtiles-4x4" position={[-1, 3.05, -1]} scale={1.08} />
    <AssetModel id="medieval-village/roof-dormer-roundtile" position={[-1, 3.85, -1.25]} scale={0.9} />
    <AssetModel id="medieval-village/roof-front-brick4" position={[-1, 3.05, 1.05]} rotation={[0, Math.PI, 0]} scale={0.9} />
    <AssetModel id="medieval-village/door-2-round" position={[0, 0.05, 0.15]} scale={0.9} />
  </group>
);

const StreetLayer: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]}>
      <planeGeometry args={[26, 20]} />
      <meshStandardMaterial color="#b9a17c" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 1.9]}>
      <planeGeometry args={[4.2, 15]} />
      <meshStandardMaterial color="#89745d" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 1.9]}>
      <planeGeometry args={[0.07, 15]} />
      <meshStandardMaterial color="#d7c6a7" roughness={1} />
    </mesh>
  </group>
);

const VillageFoliage: React.FC = () => (
  <>
    <AssetModel id="stylized-nature/pine-1" position={[-8, 0, -5]} scale={1.0} />
    <AssetModel id="stylized-nature/pine-2" position={[7, 0, -6]} scale={0.92} />
    <AssetModel id="stylized-nature/common-tree-2" position={[8, 0, 1]} scale={0.78} />
    <AssetModel id="stylized-nature/bush-common-flowers" position={[-5.3, 0, 2.8]} scale={0.8} />
    <AssetModel id="stylized-nature/bush-common" position={[4.8, 0, 2.3]} scale={0.85} />
    <AssetModel id="stylized-nature/rock-medium-1" position={[-3.1, 0, 4.2]} scale={0.8} />
    <AssetModel id="stylized-nature/flower-3-group" position={[5.1, 0, 4.2]} scale={0.65} />
  </>
);

const MarketDetails: React.FC = () => (
  <>
    <AssetModel id="medieval-village/prop-wagon" position={[2.8, 0, 3.5]} rotation={[0, -0.25, 0]} scale={0.85} />
    <AssetModel id="medieval-village/prop-crate" position={[3.8, 0, 3.7]} scale={0.75} />
    <AssetModel id="medieval-village/prop-woodenfence-single" position={[-5.0, 0, 4.0]} rotation={[0, Math.PI / 2, 0]} />
    <AssetModel id="medieval-village/prop-chimney" position={[-2.2, 3.5, -4.4]} />
  </>
);

const TownHud: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = 0.55 + Math.sin(frame / 11) * 0.15;
  const scan = (frame * 4) % 500;
  return (
    <div style={{position:"absolute", inset:0, pointerEvents:"none", color:"#f2eadc", fontFamily:"Arial, sans-serif"}}>
      <div style={{position:"absolute", left:64, top:50, fontSize:14, fontWeight:700, letterSpacing:4}}>
        ASSET LIBRARY <span style={{color:"#d5a65f"}}>/ V1 FIELD TEST</span>
      </div>
      <div style={{position:"absolute", left:64, top:88, fontSize:42, fontWeight:800, letterSpacing:1, textShadow:"0 3px 22px rgba(0,0,0,.4)"}}>
        TINY TOWN
      </div>
      <div style={{position:"absolute", right:62, top:58, textAlign:"right", fontSize:12, letterSpacing:2, color:"#e1d3b9"}}>
        <div>10 CURATED ASSETS</div>
        <div style={{marginTop:8, opacity:pulse}}>3 PACKS · CC0</div>
      </div>
      <div style={{position:"absolute", left:64, bottom:56, width:500, height:2, background:"rgba(242,234,220,.25)"}}>
        <div style={{height:2, width:scan, maxWidth:500, background:"#e0b36b"}} />
      </div>
      <div style={{position:"absolute", left:64, bottom:72, fontSize:12, letterSpacing:2, color:"#e4d3b4"}}>
        MEDIEVAL VILLAGE · STYLIZED NATURE · ANIMATED ANIMALS
      </div>
      <div style={{position:"absolute", right:64, bottom:56, fontSize:12, letterSpacing:2, color:"#e4d3b4"}}>
        REMOTION / THREE.JS / GLTF
      </div>
    </div>
  );
};

export const TinyTown: React.FC = () => {
  const frame = useCurrentFrame();
  const foxX = interpolate(frame, [0, 260, 359], [-3.6, 2.4, 3.2], {extrapolateLeft:"clamp", extrapolateRight:"clamp"});
  const foxZ = 3.0 + Math.sin(frame / 18) * 0.12;
  return (
    <AbsoluteFill style={{background:"#a7bac0"}}>
      <ThreeScene
        background="#a7bac0"
        fog="#a7bac0"
        cameraFrom={[13.5, 9.2, 16.5]}
        cameraTo={[10.8, 7.8, 12.2]}
        cameraFov={40}
        durationInFrames={TINY_TOWN_DURATION}
      >
        <hemisphereLight args={["#dce9ec", "#70624d", 1.15]} />
        <directionalLight position={[7, 12, 5]} intensity={2.2} />
        <directionalLight position={[-6, 7, -4]} intensity={0.75} color="#c1d9e3" />
        <pointLight position={[0, 5, 3]} color="#ffd49b" intensity={16} distance={20} />
        <GroundPlane color="#b9a17c" width={30} depth={22} />
        <StreetLayer />
        <House position={[-5.2, 0, -2.7]} />
        <House position={[3.2, 0, -4.1]} variant />
        <VillageFoliage />
        <MarketDetails />
        <AssetModel id="animated-animals/fox" position={[foxX, 0.02, foxZ]} rotation={[0, Math.PI / 2, 0]} scale={1.05} animation="Walk" />
      </ThreeScene>
      <TownHud />
    </AbsoluteFill>
  );
};
