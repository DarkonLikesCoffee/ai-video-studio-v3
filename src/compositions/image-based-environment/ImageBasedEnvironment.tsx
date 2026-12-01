import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { BlackHoleParallax } from "./scenes/BlackHoleParallax";

export const ImageBasedEnvironment: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#05070c" }}>
    <BlackHoleParallax imageSrc={staticFile("image-based-environment/black-hole.jpg")} />
  </AbsoluteFill>
);
