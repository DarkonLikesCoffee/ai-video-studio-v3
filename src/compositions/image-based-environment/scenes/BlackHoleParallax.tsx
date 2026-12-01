import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraPush } from "../../../shared/parallax";
import { Fog, Vignette } from "../../../shared/overlays";

type DepthPlaneProps = {
  imageSrc: string;
  depth: number;
  baseScale: number;
  clipPath: string;
  filter?: string;
};

// First experiment only: keep depth masks local until this technique proves reusable.
const UPPER_LENSING_ARC =
  "polygon(32% 49%, 34% 41%, 38% 33%, 43% 27%, 48% 23%, 54% 23%, 59% 27%, 64% 34%, 68% 42%, 70% 49%, 66% 47%, 62% 40%, 57% 33%, 53% 29%, 48% 29%, 43% 33%, 38% 40%, 35% 47%)";

const LEFT_DISK =
  "polygon(0 46%, 10% 44%, 21% 42%, 31% 42%, 40% 44%, 47% 48%, 48% 57%, 40% 57%, 30% 55%, 20% 55%, 10% 57%, 0 60%)";

const RIGHT_DISK =
  "polygon(53% 48%, 60% 44%, 69% 42%, 79% 43%, 90% 45%, 100% 44%, 100% 60%, 90% 58%, 80% 57%, 69% 55%, 60% 57%, 53% 57%)";

const EVENT_HORIZON =
  "circle(14% at 54% 50%)";

const LOWER_LENSED_ARC =
  "polygon(38% 57%, 43% 61%, 48% 64%, 54% 66%, 60% 64%, 65% 61%, 69% 57%, 66% 64%, 61% 69%, 54% 72%, 47% 70%, 41% 65%)";

const DepthPlane: React.FC<DepthPlaneProps> = ({
  imageSrc,
  depth,
  baseScale,
  clipPath,
  filter = "none",
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const offset = interpolate(frame, [0, durationInFrames - 1], [-1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const driftX = -offset * 15 * depth;
  const driftY = -offset * 1.8 * depth;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const scale = baseScale + progress * 0.008;

  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <Img
        src={imageSrc}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          clipPath,
          transform: `translate3d(${driftX}px, ${driftY}px, 0) scale(${scale})`,
          transformOrigin: "50% 50%",
          filter,
        }}
      />
    </AbsoluteFill>
  );
};

export const BlackHoleParallax: React.FC<{ imageSrc: string }> = ({ imageSrc }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(frame, [0, durationInFrames - 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const frameNumber = String(frame + 1).padStart(3, "0");

  return (
    <CameraPush fromScale={1.012} toScale={1.052} panX={-10} panY={1}>
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#03060c" }}>
        {/* The softened full plate fills gaps; crisp cropped planes provide the parallax. */}
        <Img
          src={imageSrc}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scale(1.08)",
            filter: "blur(5px) brightness(0.72) saturate(0.9)",
          }}
        />

        <DepthPlane imageSrc={imageSrc} depth={0.28} baseScale={1.04}
          clipPath="polygon(0 0, 100% 0, 100% 100%, 0 100%)"
          filter="blur(1.3px) brightness(0.88) saturate(0.92)" />
        <DepthPlane imageSrc={imageSrc} depth={0.55} baseScale={1.045}
          clipPath={UPPER_LENSING_ARC}
          filter="brightness(1.06) saturate(1.04)" />
        <DepthPlane imageSrc={imageSrc} depth={1.35} baseScale={1.06}
          clipPath={LEFT_DISK}
          filter="contrast(1.04) saturate(1.06)" />
        <DepthPlane imageSrc={imageSrc} depth={1.35} baseScale={1.06}
          clipPath={RIGHT_DISK}
          filter="contrast(1.04) saturate(1.06)" />
        <DepthPlane imageSrc={imageSrc} depth={0.35} baseScale={1.04}
          clipPath={LOWER_LENSED_ARC}
          filter="brightness(1.04)" />
        <DepthPlane imageSrc={imageSrc} depth={0} baseScale={1.02}
          clipPath={EVENT_HORIZON}
          filter="contrast(1.08) brightness(0.85)" />

        <Fog opacity={0.045} color="#0b1320" />
        <Vignette strength={0.24} />

        {/* Diagnostic readout is intentionally restrained and benchmark-specific. */}
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              left: 58,
              bottom: 42,
              color: "rgba(222, 237, 247, 0.68)",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              textShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ fontSize: 13, letterSpacing: "0.19em", fontWeight: 600 }}>
              IMAGE ENVIRONMENT / SPACE 01
            </div>
            <div style={{ marginTop: 7, fontSize: 10, letterSpacing: "0.14em", opacity: 0.78 }}>
              DEPTH_STACK [ SPACE / LENS / DISK / HORIZON ] · {frameNumber}
            </div>
            <div style={{ width: 170, height: 2, marginTop: 10, background: "rgba(222,237,247,0.2)" }}>
              <div style={{ height: "100%", width: `${progress}%`, background: "rgba(180,225,248,0.88)" }} />
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </CameraPush>
  );
};
