import React from "react";
import {AbsoluteFill} from "remotion";
import {ForestValleyWorld} from "./scenes/ForestValleyWorld";
import {Vignette} from "../../shared/overlays";

export const ProceduralForestValley: React.FC = () => <AbsoluteFill style={{background:"#b7c9c9"}}>
  <ForestValleyWorld />
  <Vignette strength={0.24} />
</AbsoluteFill>;
