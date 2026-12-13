import React, {useMemo} from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {orbitalHangarRecipe} from "../../shared/scene-recipe/examples";
import type {SceneRecipe} from "../../shared/scene-recipe/types";
import {adaptOrbitalHangarRecipe} from "./recipe-adapter";
import {HangarWorld} from "./scenes/HangarWorld";

const HangarHUD: React.FC = () => {
  const frame = useCurrentFrame();
  const sweep = (frame % 150) / 150;
  const pulse = 0.52 + 0.18 * Math.sin(frame * 0.09);
  return <AbsoluteFill style={{pointerEvents: "none", color: "#b9e8e9", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", opacity: 0.88}}>
    <div style={{position: "absolute", top: 44, left: 58, borderLeft: "2px solid #55d0dc", paddingLeft: 15, textShadow: "0 0 12px #164c59"}}>
      <div style={{fontSize: 15, letterSpacing: 4, color: "#d7f2ef"}}>ORBITAL MAINTENANCE // BAY 07</div>
      <div style={{fontSize: 10, letterSpacing: 2, marginTop: 8, color: "#79b8c0"}}>AUTOMATED SERVICE FACILITY / SECTOR 04</div>
      <div style={{fontSize: 10, letterSpacing: 1.5, marginTop: 5, color: "#6b939f"}}>VESSEL: CARGO MULE 06  /  INSPECTION PASS</div>
    </div>
    <div style={{position: "absolute", top: 48, right: 60, textAlign: "right", fontSize: 10, letterSpacing: 2, lineHeight: 2.0, color: "#82bfc5"}}>
      <div><span style={{color: "#e5aa5e"}}>●</span> SYSTEMS NOMINAL</div>
      <div>DOCKING GRID // LOCKED</div>
      <div>ATMOSPHERE // SEALED</div>
    </div>
    <div style={{position: "absolute", left: 60, bottom: 52, width: 300}}>
      <div style={{display: "flex", justifyContent: "space-between", fontSize: 9, letterSpacing: 2, color: "#83bac0", marginBottom: 8}}>
        <span>STRUCTURAL SCAN</span><span>{Math.round(sweep * 100).toString().padStart(3, "0")}%</span>
      </div>
      <div style={{height: 2, background: "rgba(102,194,203,.18)", overflow: "hidden"}}>
        <div style={{height: 2, width: `${18 + 72 * sweep}%`, background: "#65d6dc", boxShadow: "0 0 9px #65d6dc"}}/>
      </div>
      <div style={{marginTop: 9, fontSize: 9, letterSpacing: 1.5, color: "#648d98"}}>FRAME {frame.toString().padStart(3, "0")}  /  MOTION TRACK ACTIVE</div>
    </div>
    <div style={{position: "absolute", right: 60, bottom: 52, textAlign: "right"}}>
      <div style={{fontSize: 9, letterSpacing: 2, color: "#7dbbc0"}}>BAY PRESSURE</div>
      <div style={{fontSize: 24, letterSpacing: 2, color: "#d9e8e3", marginTop: 3}}>0.92 <span style={{fontSize: 10, color: "#7ea8af"}}>ATM</span></div>
      <div style={{fontSize: 9, letterSpacing: 1, color: "#d8a15b", marginTop: 4, opacity: pulse}}>SERVICE ARMS ENGAGED</div>
    </div>
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{position: "absolute", inset: 0}}>
      <g fill="none" stroke="#7ed6dc" strokeWidth="1" opacity="0.48">
        <path d="M36 90V36H90 M1830 36H1884V90 M36 990V1044H90 M1830 1044H1884V990"/>
        <path d="M948 518h24 M960 506v24" opacity="0.38"/>
        <circle cx="960" cy="540" r="32" opacity="0.18"/>
        <circle cx="960" cy="540" r="46" strokeDasharray="2 12" opacity="0.22"/>
      </g>
      <path d={`M90 ${235 + 610 * sweep} H1830`} stroke="#61d6df" strokeWidth="1" opacity="0.12"/>
    </svg>
  </AbsoluteFill>;
};

export type OrbitalHangarProps = {
  recipe?: SceneRecipe;
};

export const OrbitalHangar: React.FC<OrbitalHangarProps> = ({recipe = orbitalHangarRecipe}) => {
  const adapted = useMemo(() => adaptOrbitalHangarRecipe(recipe), [recipe]);
  if (!adapted.success) {
    const details = adapted.issues.map(issue => `${issue.path}: ${issue.message}`).join("\\n");
    throw new Error(`Invalid Orbital Hangar recipe:\\n${details}`);
  }

  return <AbsoluteFill style={{background: "#07121c"}}>
    <HangarWorld cameraPath={adapted.value.cameraPath} characters={adapted.value.characters}/>
    <HangarHUD/>
  </AbsoluteFill>;
};
