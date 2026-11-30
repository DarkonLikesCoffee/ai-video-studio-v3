import React from "react";
import {AbsoluteFill} from "remotion";
import {ForestValleyWorld} from "./scenes/ForestValleyWorld";
import {Vignette} from "../../shared/overlays";

export const ProceduralForestValley: React.FC = () => <AbsoluteFill style={{background:"#a9d5ee"}}>
  <ForestValleyWorld />
  <Vignette strength={0.12} />
</AbsoluteFill>;
