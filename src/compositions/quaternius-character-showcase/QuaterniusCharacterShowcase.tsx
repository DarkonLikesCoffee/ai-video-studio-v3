import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {ThreeScene, GroundPlane} from "../../shared/three-scene";
import {QuaterniusCharacter} from "../../shared/characters/quaternius/QuaterniusCharacter";
import type {QuaterniusCharacterConfig} from "../../shared/characters/quaternius/catalog";

const adventurer: QuaterniusCharacterConfig = {
  name: "Trail Adventurer",
  parts: {
    head: "Male/Adventurer",
    body: "Male/Casual_Hoodie",
    legs: "Male/Casual_2",
    feet: "Male/Casual_2",
  },
  accessories: ["Male/Adventurer/Backpack"],
  colors: {
    Skin: "#b97950",
    Hair: "#241a16",
    Purple: "#17a7ad",
  },
  animation: "Walk",
};

const worker: QuaterniusCharacterConfig = {
  name: "Field Technician",
  parts: {
    head: "Male/Worker",
    body: "Male/Worker",
    legs: "Male/Farmer",
    feet: "Male/Farmer",
  },
  accessories: [],
  colors: {
    Skin: "#d49a70",
    Worker_Yellow: "#e5a72c",
    Worker_Vest: "#287d71",
  },
  animation: "Wave",
};

const scout: QuaterniusCharacterConfig = {
  name: "Explorer",
  parts: {
    head: "Female/Adventurer",
    body: "Female/SciFi",
    legs: "Female/SciFi",
    feet: "Female/SciFi",
  },
  accessories: [],
  colors: {
    Skin: "#8e5a3d",
    Hair_Black: "#181d28",
    Blue: "#287fbd",
  },
  animation: "Idle",
};

const Halo: React.FC<{x: number; color: string}> = ({x, color}) => (
  <mesh position={[x, 1.35, -1.65]}>
    <torusGeometry args={[1.12, 0.015, 8, 80]} />
    <meshBasicMaterial color={color} transparent opacity={0.42} />
  </mesh>
);

const Pedestal: React.FC<{x: number; color: string}> = ({x, color}) => (
  <group position={[x, 0, 0]}>
    <mesh position={[0, 0.03, 0]} receiveShadow>
      <cylinderGeometry args={[0.92, 0.98, 0.18, 64]} />
      <meshStandardMaterial color="#273546" metalness={0.28} roughness={0.62} />
    </mesh>
    <mesh position={[0, 0.126, 0]}>
      <cylinderGeometry args={[0.78, 0.78, 0.018, 64]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.22} metalness={0.45} roughness={0.42} />
    </mesh>
  </group>
);

export const QUATERNIUS_SHOWCASE_DURATION = 420;

export const QuaterniusCharacterShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const lightSweep = Math.sin(frame / 54) * 2.4;
  return (
    <AbsoluteFill style={{background:"#0b111a"}}>
      <ThreeScene
        background="#0b111a"
        fog="#0b111a"
        defaultLighting={false}
        cameraFrom={[0, 2.9, 8.9]}
        cameraTo={[0.4, 2.55, 7.7]}
        cameraFov={38}
        durationInFrames={QUATERNIUS_SHOWCASE_DURATION}
      >
        <ambientLight intensity={0.72} />
        <directionalLight position={[4, 8, 5]} intensity={2.2} castShadow />
        <directionalLight position={[-5, 5, -4]} intensity={1.05} color="#7ab9ed" />
        <pointLight position={[lightSweep, 3.8, 2.5]} color="#43d5d0" intensity={26} distance={13} />
        <pointLight position={[-4, 2.4, -2]} color="#b47cf1" intensity={13} distance={11} />
        <GroundPlane color="#111d2a" width={28} depth={24} />

        <Halo x={-2.25} color="#24b8c5" />
        <Halo x={0} color="#edb34d" />
        <Halo x={2.25} color="#9d83e8" />
        <Pedestal x={-2.25} color="#24b8c5" />
        <Pedestal x={0} color="#edb34d" />
        <Pedestal x={2.25} color="#9d83e8" />

        <QuaterniusCharacter config={adventurer} position={[-2.25, 0.13, 0]} rotation={[0, 0.1, 0]} scale={1.34} />
        <QuaterniusCharacter config={worker} position={[0, 0.13, -0.08]} rotation={[0, -0.12, 0]} scale={1.38} />
        <QuaterniusCharacter config={scout} position={[2.25, 0.13, 0]} rotation={[0, -0.16, 0]} scale={1.24} />
      </ThreeScene>

      <div style={{
        position:"absolute", left:76, top:58, color:"#eef5fb",
        fontFamily:"Arial, sans-serif", letterSpacing:5, fontSize:18, fontWeight:700,
      }}>
        AI VIDEO STUDIO <span style={{color:"#5bd3d0"}}>/ CHARACTER SYSTEMS</span>
      </div>
      <div style={{
        position:"absolute", left:76, top:98, color:"#ffffff",
        fontFamily:"Arial, sans-serif", fontSize:43, fontWeight:800,
        letterSpacing:1.2, textShadow:"0 3px 20px rgba(0,0,0,.4)",
      }}>
        QUATERNIUS MODULAR CHARACTERS
      </div>
      <div style={{
        position:"absolute", left:76, bottom:74, right:76,
        display:"flex", justifyContent:"space-between",
        color:"#e4edf5", fontFamily:"Arial, sans-serif",
      }}>
        {[
          {name:"ADVENTURER", detail:"MIXED OUTFIT · WALK", color:"#5bd3d0"},
          {name:"FIELD TECH", detail:"RECOLOURED · WAVE", color:"#edbd65"},
          {name:"EXPLORER", detail:"FEMALE PACK · IDLE", color:"#b59cf0"},
        ].map((item) => (
          <div key={item.name} style={{width:310, borderTop:"2px solid " + item.color, paddingTop:14}}>
            <div style={{fontSize:21, fontWeight:800, letterSpacing:2}}>{item.name}</div>
            <div style={{fontSize:13, marginTop:7, letterSpacing:1.6, color:"#9fb1c2"}}>{item.detail}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
