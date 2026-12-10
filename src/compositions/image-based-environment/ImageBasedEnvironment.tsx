import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const CanyonParallax: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const drift = (distance: number) => -distance * progress;

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#15151a" }}>
      <Img
        src={staticFile("image-based-environment/canyon/canyon-background.jpg")}
        style={{
          position: "absolute",
          inset: "-7%",
          width: "114%",
          height: "114%",
          objectFit: "cover",
          transform: `translate3d(${drift(22)}px, ${drift(2)}px, 0) scale(${1 + 0.035 * progress})`,
          transformOrigin: "50% 50%",
        }}
      />
      <Img
        src={staticFile("image-based-environment/canyon/canyon-foreground.png")}
        style={{
          position: "absolute",
          inset: "-7%",
          width: "114%",
          height: "114%",
          objectFit: "cover",
          transform: `translate3d(${drift(78)}px, ${drift(5)}px, 0) scale(${1 + 0.065 * progress})`,
          transformOrigin: "50% 50%",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(10,12,18,0.04) 0%, transparent 42%, rgba(12,10,12,0.12) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

export const ImageBasedEnvironment: React.FC = () => <CanyonParallax />;
