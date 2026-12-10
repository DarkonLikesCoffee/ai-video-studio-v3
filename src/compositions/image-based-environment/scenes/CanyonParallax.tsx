import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type DepthPlaneProps = {
  src: string;
  driftX: number;
  driftY: number;
  scaleGain: number;
  brightness?: number;
};

const DepthPlane: React.FC<DepthPlaneProps> = ({
  src,
  driftX,
  driftY,
  scaleGain,
  brightness = 1,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <Img
      src={src}
      style={{
        position: "absolute",
        left: "-9%",
        top: "-9%",
        width: "118%",
        height: "118%",
        objectFit: "cover",
        transform: `translate3d(${-driftX * progress}px, ${-driftY * progress}px, 0) scale(${1 + scaleGain * progress})`,
        transformOrigin: "50% 50%",
        filter: `brightness(${brightness})`,
        willChange: "transform",
      }}
    />
  );
};

/**
 * Round-3 generated canyon environment.
 *
 * The three image planes share one aligned 16:9 canvas. Their different
 * frame-driven translations create the depth cue; a restrained global push
 * adds camera movement without flattening the relative plane motion.
 */
export const CanyonParallax: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const asset = (name: string) =>
    staticFile(`image-based-environment/canyon/${name}.webp`);

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#11131a" }}>
      <AbsoluteFill
        style={{
          overflow: "hidden",
          transform: `translate3d(${-18 * progress}px, 0, 0) scale(${1 + 0.035 * progress})`,
          transformOrigin: "50% 50%",
        }}
      >
        <DepthPlane
          src={asset("background")}
          driftX={24}
          driftY={1}
          scaleGain={0.018}
          brightness={0.96}
        />
        <DepthPlane
          src={asset("midground")}
          driftX={92}
          driftY={3}
          scaleGain={0.045}
          brightness={1}
        />
        <DepthPlane
          src={asset("foreground")}
          driftX={190}
          driftY={7}
          scaleGain={0.075}
          brightness={1.04}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
