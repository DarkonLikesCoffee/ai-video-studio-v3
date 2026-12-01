import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraPush } from "../../../shared/parallax";
import { Fog, Vignette } from "../../../shared/overlays";

type ImagePlaneProps = {
  imageSrc: string;
  depth: number;
  baseScale: number;
  maskImage: string;
  filter?: string;
};

// Complementary soft masks avoid hard polygon edges and keep the original
// image continuous. These masks are intentionally local to this benchmark.
const BACKGROUND_MASK =
  "linear-gradient(180deg, #000 0%, #000 38%, transparent 46%, transparent 68%, #000 76%, #000 100%)";

const DISK_MASK =
  "linear-gradient(180deg, transparent 0%, transparent 39%, rgba(0,0,0,0.22) 44%, #000 49%, #000 63%, rgba(0,0,0,0.7) 70%, transparent 76%, transparent 100%)";

const EVENT_HORIZON_MASK =
  "radial-gradient(circle at 54% 50%, #000 0 10.5%, rgba(0,0,0,0.82) 12.5%, transparent 16%)";

const ImagePlane: React.FC<ImagePlaneProps> = ({
  imageSrc,
  depth,
  baseScale,
  maskImage,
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
  const scale = baseScale + progress * 0.006 * depth;

  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <Img
        src={imageSrc}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          maskImage,
          WebkitMaskImage: maskImage,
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
    <CameraPush fromScale={1.012} toScale={1.052} panX={-12} panY={1}>
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#03060c" }}>
        {/* The background mask removes the disk band so it cannot appear twice. */}
        <ImagePlane
          imageSrc={imageSrc}
          depth={0.22}
          baseScale={1.055}
          maskImage={BACKGROUND_MASK}
          filter="brightness(0.86) saturate(0.92)"
        />

        {/* One broad, softly feathered disk plane replaces the round-1 cutouts. */}
        <ImagePlane
          imageSrc={imageSrc}
          depth={1.25}
          baseScale={1.06}
          maskImage={DISK_MASK}
          filter="contrast(1.035) saturate(1.05)"
        />

        {/* Keep the central dark shadow anchored while the disk drifts around it. */}
        <ImagePlane
          imageSrc={imageSrc}
          depth={0}
          baseScale={1.02}
          maskImage={EVENT_HORIZON_MASK}
          filter="contrast(1.08) brightness(0.82)"
        />

        <Fog opacity={0.04} color="#0b1320" />
        <Vignette strength={0.22} />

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
              DEPTH_STACK [ SPACE 0.22 / DISK 1.25 / HORIZON 0 ] · {frameNumber}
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
