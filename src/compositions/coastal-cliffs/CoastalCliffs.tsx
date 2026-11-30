import React from "react";
import {AbsoluteFill} from "remotion";
import {CoastalCliffsWorld} from "./scenes/CoastalCliffsWorld";
import {Vignette} from "../../shared/overlays";

export const CoastalCliffs: React.FC = () => <AbsoluteFill style={{background: "#a9d1e2"}}>
  <CoastalCliffsWorld />
  <Vignette strength={0.075} />
</AbsoluteFill>;
