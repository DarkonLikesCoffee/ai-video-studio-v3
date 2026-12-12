import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useFrame, useThree} from "@react-three/fiber";

export type BicepsRoutineMode = "intro" | "curl" | "hammer" | "outro";

const Dumbbell: React.FC<{hammer: boolean}> = ({hammer}) => (
  <group rotation={[0, 0, hammer ? Math.PI / 2 : 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.035, 0.035, 0.30, 12]} />
      <meshStandardMaterial color="#b9c3c5" metalness={0.78} roughness={0.28} />
    </mesh>
    {[-1, 1].map(side => (
      <mesh key={side} position={[side * 0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.125, 0.125, 0.075, 16]} />
        <meshStandardMaterial color="#20282c" metalness={0.48} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

const Arm: React.FC<{side: -1 | 1; curl: number; hammer: boolean}> = ({side, curl, hammer}) => {
  const forearmAngle = side * (0.50 - curl * 2.75);
  return (
    <group position={[side * 0.50, 1.94, 0]}>
      <mesh position={[side * 0.18, -0.30, 0]} rotation={[0, 0, side * 0.54]}>
        <cylinderGeometry args={[0.145, 0.18, 0.73, 16]} />
        <meshStandardMaterial color="#b98262" roughness={0.72} />
      </mesh>
      <mesh position={[side * 0.36, -0.61, 0]}>
        <sphereGeometry args={[0.155, 16, 12]} />
        <meshStandardMaterial color="#c58d6d" roughness={0.68} />
      </mesh>
      <group position={[side * 0.36, -0.61, 0]} rotation={[0, 0, forearmAngle]}>
        <mesh position={[0, -0.34, 0]}>
          <cylinderGeometry args={[0.105, 0.135, 0.70, 16]} />
          <meshStandardMaterial color="#bd8768" roughness={0.72} />
        </mesh>
        <mesh position={[0, -0.70, 0.02]}>
          <sphereGeometry args={[0.115, 14, 12]} />
          <meshStandardMaterial color="#c58d6d" roughness={0.68} />
        </mesh>
        <group position={[0, -0.79, 0.025]}>
          <Dumbbell hammer={hammer} />
        </group>
      </group>
    </group>
  );
};

const Trainer: React.FC<{mode: BicepsRoutineMode; frame: number; fps: number}> = ({mode, frame, fps}) => {
  const seconds = frame / fps;
  const alternating = (side: -1 | 1) => 0.5 - 0.5 * Math.cos(seconds * 2.05 + (side === 1 ? 0 : Math.PI));
  const talk = 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(seconds * 2.6));
  const leftCurl = mode === "curl" ? alternating(-1) : mode === "hammer" ? 0.5 - 0.5 * Math.cos(seconds * 2.05) : mode === "outro" ? 0.78 : talk;
  const rightCurl = mode === "curl" ? alternating(1) : mode === "hammer" ? 0.5 - 0.5 * Math.cos(seconds * 2.05) : mode === "outro" ? 0.78 : talk * 0.7;
  const bounce = Math.sin(seconds * 2.2) * 0.018;

  return (
    <group position={[0, bounce, 0]}>
      {/* Shorts and legs */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.39, 0.40, 0.42, 18]} />
        <meshStandardMaterial color="#202a30" roughness={0.88} />
      </mesh>
      {[-1, 1].map(side => (
        <group key={side} position={[side * 0.22, 0.48, 0]}>
          <mesh position={[0, -0.20, 0]}>
            <cylinderGeometry args={[0.17, 0.145, 0.62, 14]} />
            <meshStandardMaterial color="#26343a" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.53, 0.06]}>
            <boxGeometry args={[0.32, 0.16, 0.48]} />
            <meshStandardMaterial color="#e5e2d9" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Athletic torso and neck */}
      <mesh position={[0, 1.48, 0]}>
        <cylinderGeometry args={[0.38, 0.46, 0.92, 20]} />
        <meshStandardMaterial color="#18545a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.93, 0]}>
        <cylinderGeometry args={[0.42, 0.35, 0.24, 20]} />
        <meshStandardMaterial color="#18545a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <cylinderGeometry args={[0.115, 0.12, 0.24, 14]} />
        <meshStandardMaterial color="#bd8768" roughness={0.72} />
      </mesh>

      {/* Head, hair and simplified facial features */}
      <group position={[0, 2.42, 0]} rotation={[0.015 * Math.sin(seconds), 0.035 * Math.sin(seconds * 0.8), 0]}>
        <mesh scale={[0.78, 1, 0.78]}>
          <sphereGeometry args={[0.34, 24, 18]} />
          <meshStandardMaterial color="#c58d6d" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.19, -0.015]} scale={[0.82, 0.50, 0.84]}>
          <sphereGeometry args={[0.34, 20, 14]} />
          <meshStandardMaterial color="#1c252b" roughness={0.92} />
        </mesh>
        {[-1, 1].map(side => (
          <mesh key={side} position={[side * 0.105, 0.015, 0.245]}>
            <sphereGeometry args={[0.027, 10, 8]} />
            <meshStandardMaterial color="#22282a" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, -0.095, 0.255]}>
          <sphereGeometry args={[0.025, 10, 8]} />
          <meshStandardMaterial color="#80533f" roughness={0.8} />
        </mesh>
      </group>

      <Arm side={-1} curl={leftCurl} hammer={mode === "hammer"} />
      <Arm side={1} curl={rightCurl} hammer={mode === "hammer"} />

      {/* Small chest/shoulder highlights help the arms read against the shirt. */}
      {[-1, 1].map(side => (
        <mesh key={side} position={[side * 0.43, 1.86, 0.02]}>
          <sphereGeometry args={[0.22, 16, 12]} />
          <meshStandardMaterial color="#1d6267" roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
};

const PortraitCamera: React.FC = () => {
  const {camera} = useThree();
  useFrame(() => {
    camera.position.set(0, 1.35, 8.8);
    camera.lookAt(0, 1.35, 0);
  });
  return null;
};

const GymBackdrop: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const seconds = frame / fps;
  return (
    <>
      <color attach="background" args={["#081116"]} />
      <fog attach="fog" args={["#081116", 8, 24]} />
      <ambientLight intensity={0.82} />
      <directionalLight position={[3.5, 6, 5]} intensity={2.25} color="#fff0df" />
      <pointLight position={[-3, 2.5, -2]} intensity={18} distance={10} color="#3ed4c5" />
      <pointLight position={[3, 1.5, -1.5]} intensity={10} distance={8} color="#c9ff5f" />
      <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#111d22" roughness={0.94} metalness={0.08} />
      </mesh>
      <mesh position={[0, 1.5, -2.8]} rotation={[0, 0, seconds * 0.035]}>
        <torusGeometry args={[2.12, 0.018, 8, 120]} />
        <meshBasicMaterial color="#357c78" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 1.5, -2.65]} rotation={[0, 0, -seconds * 0.05]}>
        <torusGeometry args={[2.28, 0.009, 6, 120]} />
        <meshBasicMaterial color="#c9ff5f" transparent opacity={0.42} />
      </mesh>
      {[-2.65, 2.65].map((x, index) => (
        <mesh key={x} position={[x, 1.55, -2.4]} rotation={[0, 0, index === 0 ? 0.04 : -0.04]}>
          <boxGeometry args={[0.035, 4.9, 0.035]} />
          <meshBasicMaterial color={index === 0 ? "#2e7974" : "#7c9a52"} transparent opacity={0.62} />
        </mesh>
      ))}
      <mesh position={[0, 3.65, -2.7]}>
        <boxGeometry args={[3.4, 0.018, 0.018]} />
        <meshBasicMaterial color="#c9ff5f" transparent opacity={0.48} />
      </mesh>
    </>
  );
};

const RoutineOverlay: React.FC<{mode: BicepsRoutineMode; frame: number}> = ({mode, frame}) => {
  const {fps} = useVideoConfig();
  const enter = interpolate(frame, [0, 18], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const smallLabel = {
    position: "absolute" as const,
    top: 76,
    left: 66,
    color: "#c9ff5f",
    font: "800 22px Arial, Helvetica, sans-serif",
    letterSpacing: 4,
    opacity: enter,
  };
  const mainTitle = {
    position: "absolute" as const,
    top: 166,
    left: 62,
    right: 65,
    color: "#f4f4ee",
    font: "900 82px/0.93 Arial, Helvetica, sans-serif",
    letterSpacing: -4,
    textTransform: "uppercase" as const,
    textShadow: "0 5px 25px rgba(0,0,0,.42)",
    opacity: enter,
  };
  const card = {
    position: "absolute" as const,
    left: 58,
    right: 150,
    bottom: 435,
    padding: "25px 28px 28px",
    borderRadius: 24,
    background: "rgba(7, 17, 21, .88)",
    border: "1px solid rgba(201,255,95,.48)",
    boxShadow: "0 18px 50px rgba(0,0,0,.28)",
    opacity: enter,
  };
  const title = mode === "curl" ? "DUMBBELL CURL" : "HAMMER CURL";
  const cue = mode === "curl"
    ? "ELBOWS CLOSE  ·  WRISTS STRAIGHT"
    : "THUMBS UP  ·  ELBOWS STILL";
  const sub = mode === "curl"
    ? "Curl smoothly. Lower slowly. Don't swing."
    : "Palms face in. Keep your torso steady.";
  return (
    <AbsoluteFill style={{pointerEvents: "none", fontFamily: "Arial, Helvetica, sans-serif"}}>
      <div style={smallLabel}>FORM FIRST / BICEPS LAB</div>
      {mode === "intro" ? (
        <div style={mainTitle}>BUILD YOUR<br/><span style={{color: "#c9ff5f"}}>BICEPS.</span></div>
      ) : null}
      {mode === "curl" || mode === "hammer" ? (
        <>
          <div style={{...smallLabel, top: 126, color: "#bdc9c5", fontSize: 17, letterSpacing: 3}}>0{mode === "curl" ? "1" : "2"} / 02  ·  DUMBBELLS</div>
          <div style={{...mainTitle, top: 180, fontSize: 66}}>{title}</div>
          <div style={card}>
            <div style={{color: "#c9ff5f", fontSize: 18, fontWeight: 900, letterSpacing: 3, marginBottom: 12}}>FORM CHECK</div>
            <div style={{color: "#f4f4ee", fontSize: 27, fontWeight: 900, letterSpacing: -0.6}}>{cue}</div>
            <div style={{color: "#bdc9c5", fontSize: 22, fontWeight: 500, marginTop: 10}}>{sub}</div>
          </div>
        </>
      ) : null}
      {mode === "outro" ? (
        <>
          <div style={{...mainTitle, top: 200, fontSize: 76}}>OWN<br/><span style={{color: "#c9ff5f"}}>EVERY REP.</span></div>
          <div style={{...card, bottom: 465}}>
            <div style={{color: "#c9ff5f", fontSize: 18, fontWeight: 900, letterSpacing: 3, marginBottom: 12}}>THE ROUTINE</div>
            <div style={{color: "#f4f4ee", fontSize: 28, fontWeight: 900}}>2 MOVES · 2–3 SETS</div>
            <div style={{color: "#bdc9c5", fontSize: 22, marginTop: 8}}>15 reps each · rest about 60 sec</div>
          </div>
        </>
      ) : null}
      <div style={{
        position: "absolute",
        left: 66,
        bottom: 350,
        color: "#d8e3df",
        fontSize: 17,
        fontWeight: 800,
        letterSpacing: 2.5,
        opacity: 0.78,
      }}>SLOW ON THE WAY DOWN  /  CONTROL THE WEIGHT</div>
    </AbsoluteFill>
  );
};

export const BicepsRoutineScene: React.FC<{mode: BicepsRoutineMode}> = ({mode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: "#081116"}}>
      <ThreeCanvas
        width={1080}
        height={1920}
        camera={{position: [0, 1.35, 8.8], fov: 34, near: 0.1, far: 80}}
      >
        <PortraitCamera />
        <GymBackdrop frame={frame} fps={fps}/>
        <Trainer mode={mode} frame={frame} fps={fps}/>
      </ThreeCanvas>
      <RoutineOverlay mode={mode} frame={frame}/>
    </AbsoluteFill>
  );
};
