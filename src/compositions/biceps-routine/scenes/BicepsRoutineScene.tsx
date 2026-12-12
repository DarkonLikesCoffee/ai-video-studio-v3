import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useFrame, useThree} from "@react-three/fiber";

export type BicepsRoutineMode = "intro" | "curl" | "hammer" | "outro";

const SKIN = "#c98f70";
const SKIN_LIGHT = "#dda486";
const HAIR = "#151a20";
const SHIRT = "#174b53";
const SHIRT_LIGHT = "#23616a";
const RUBBER = "#202a30";
const LIME = "#c9ff5f";

const Dumbbell: React.FC<{hammer: boolean}> = ({hammer}) => (
  <group rotation={[0, 0, hammer ? 0 : Math.PI / 2]}>
    <mesh>
      <cylinderGeometry args={[0.032, 0.032, 0.34, 16]} />
      <meshStandardMaterial color="#aebbc0" metalness={0.82} roughness={0.25} />
    </mesh>
    {[-1, 1].map((side) => (
      <group key={side} position={[0, side * 0.205, 0]}>
        <mesh>
          <cylinderGeometry args={[0.128, 0.128, 0.10, 12]} />
          <meshStandardMaterial color="#20262b" metalness={0.12} roughness={0.78} />
        </mesh>
        <mesh position={[0, side * 0.052, 0]}>
          <cylinderGeometry args={[0.074, 0.074, 0.012, 16]} />
          <meshStandardMaterial color="#4d5b60" metalness={0.66} roughness={0.33} />
        </mesh>
      </group>
    ))}
  </group>
);

const Arm: React.FC<{
  side: -1 | 1;
  curl: number;
  hammer: boolean;
  showWeight: boolean;
}> = ({side, curl, hammer, showWeight}) => {
  // The elbow stays beside the ribs. Only the forearm rotates around it.
  const forearmAngle = side * (0.08 - curl * 2.0);
  return (
    <group position={[side * 0.49, 1.91, 0.30]}>
      {/* Upper arm, with rounded shoulder and elbow joints. */}
      <mesh position={[side * 0.15, -0.30, 0]} rotation={[0, 0, side * 0.42]}>
        <cylinderGeometry args={[0.155, 0.183, 0.69, 20]} />
        <meshStandardMaterial color={SKIN} roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.015, 0]}>
        <sphereGeometry args={[0.205, 20, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.65} />
      </mesh>
      <mesh position={[side * 0.29, -0.605, 0.025]}>
        <sphereGeometry args={[0.155, 18, 14]} />
        <meshStandardMaterial color={SKIN_LIGHT} roughness={0.62} />
      </mesh>
      {/* A soft biceps volume sits on the front plane of the arm. */}
      <mesh position={[side * 0.19, -0.32, 0.105]} rotation={[0, 0, side * 0.38]} scale={[0.145, 0.245, 0.105]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color="#d29a7a" roughness={0.62} />
      </mesh>

      <group position={[side * 0.29, -0.61, 0.10]} rotation={[0, 0, forearmAngle]}>
        <mesh position={[0, -0.31, 0]}>
          <cylinderGeometry args={[0.108, 0.145, 0.64, 18]} />
          <meshStandardMaterial color={SKIN} roughness={0.66} />
        </mesh>
        <mesh position={[0, -0.625, 0]}>
          <sphereGeometry args={[0.112, 16, 12]} />
          <meshStandardMaterial color={SKIN_LIGHT} roughness={0.62} />
        </mesh>
        {/* Wrist wrap and palm make the dumbbell grip easier to read. */}
        <mesh position={[0, -0.535, 0]}>
          <cylinderGeometry args={[0.115, 0.115, 0.075, 16]} />
          <meshStandardMaterial color="#202b31" roughness={0.72} />
        </mesh>
        <mesh position={[0, -0.69, 0.018]} scale={[0.13, 0.15, 0.095]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={SKIN_LIGHT} roughness={0.66} />
        </mesh>
        {showWeight ? (
          <group position={[0, -0.78, 0.02]}>
            <Dumbbell hammer={hammer} />
          </group>
        ) : (
          <mesh position={[0, -0.78, 0.025]} scale={[0.10, 0.11, 0.085]}>
            <sphereGeometry args={[1, 14, 12]} />
            <meshStandardMaterial color={SKIN_LIGHT} roughness={0.66} />
          </mesh>
        )}
      </group>
    </group>
  );
};

const Trainer: React.FC<{mode: BicepsRoutineMode; frame: number; fps: number}> = ({mode, frame, fps}) => {
  const seconds = frame / fps;
  const alternatingCurl = (side: -1 | 1) =>
    0.5 - 0.5 * Math.cos(seconds * 2.05 + (side === -1 ? Math.PI : 0));
  const synchronizedCurl = 0.5 - 0.5 * Math.cos(seconds * 1.9);
  const talk = 0.08 + 0.045 * Math.sin(seconds * 2.2);

  const leftCurl =
    mode === "curl" ? alternatingCurl(-1) :
    mode === "hammer" ? synchronizedCurl :
    mode === "outro" ? 0.82 : talk;
  const rightCurl =
    mode === "curl" ? alternatingCurl(1) :
    mode === "hammer" ? synchronizedCurl :
    mode === "outro" ? 0.82 : talk * 0.75;
  const breathe = Math.sin(seconds * 1.45) * 0.012;
  const headTurn = Math.sin(seconds * 0.65) * 0.025;

  return (
    <group position={[0, breathe, 0]} rotation={[0, headTurn, 0]}>
      {/* Shoes and legs. The close exercise shots crop these naturally. */}
      <mesh position={[0, 0.80, 0]}>
        <cylinderGeometry args={[0.37, 0.39, 0.42, 20]} />
        <meshStandardMaterial color="#202a30" roughness={0.86} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.205, 0.48, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.145, 0.165, 0.66, 18]} />
            <meshStandardMaterial color="#273239" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.54, 0.055]} scale={[1, 0.46, 1.25]}>
            <sphereGeometry args={[0.16, 16, 12]} />
            <meshStandardMaterial color="#e5e3dc" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.62, 0.16]}>
            <boxGeometry args={[0.30, 0.105, 0.38]} />
            <meshStandardMaterial color="#202a30" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Athletic torso: overlapping rounded forms create a tapered chest and waist. */}
      <mesh position={[0, 1.40, 0]} scale={[0.38, 0.61, 0.235]}>
        <sphereGeometry args={[1, 28, 22]} />
        <meshStandardMaterial color={SHIRT} roughness={0.76} />
      </mesh>
      <mesh position={[0, 1.73, 0.015]} scale={[0.465, 0.31, 0.25]}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial color={SHIRT} roughness={0.76} />
      </mesh>
      {/* Chest panels and garment seams add form without noisy detail. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.205, 1.70, 0.22]} scale={[0.22, 0.16, 0.055]}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={SHIRT_LIGHT} roughness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, 1.97, 0]}>
        <cylinderGeometry args={[0.145, 0.15, 0.25, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.955, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.018, 8, 24]} />
        <meshStandardMaterial color="#285d63" roughness={0.65} />
      </mesh>

      {/* Head, jaw, ears and facial detail. */}
      <group position={[0, 2.42, 0.02]} rotation={[0, headTurn, 0]}>
        <mesh scale={[0.80, 1.04, 0.79]}>
          <sphereGeometry args={[0.33, 28, 22]} />
          <meshStandardMaterial color={SKIN} roughness={0.72} />
        </mesh>
        <mesh position={[0, -0.13, 0.02]} scale={[0.69, 0.48, 0.74]}>
          <sphereGeometry args={[0.25, 20, 16]} />
          <meshStandardMaterial color={SKIN} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.18, -0.025]} scale={[0.86, 0.50, 0.84]}>
          <sphereGeometry args={[0.33, 22, 16]} />
          <meshStandardMaterial color={HAIR} roughness={0.94} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.265, -0.02, 0.005]}>
              <sphereGeometry args={[0.07, 14, 12]} />
              <meshStandardMaterial color={SKIN} roughness={0.72} />
            </mesh>
            <mesh position={[side * 0.105, 0.015, 0.243]} scale={[1.0, 0.82, 0.48]}>
              <sphereGeometry args={[0.046, 14, 12]} />
              <meshStandardMaterial color="#f0e2d7" roughness={0.55} />
            </mesh>
            <mesh position={[side * 0.105, 0.015, 0.267]}>
              <sphereGeometry args={[0.021, 12, 10]} />
              <meshStandardMaterial color="#342b29" roughness={0.5} />
            </mesh>
            <mesh position={[side * 0.105, 0.095, 0.235]} rotation={[0, 0, side * -0.12]}>
              <boxGeometry args={[0.105, 0.024, 0.025]} />
              <meshStandardMaterial color="#322725" roughness={0.86} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.055, 0.27]} scale={[0.055, 0.08, 0.065]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color="#bd8063" roughness={0.74} />
        </mesh>
        <mesh position={[0, -0.17, 0.245]} scale={[0.065, 0.018, 0.018]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#875b4e" roughness={0.8} />
        </mesh>
      </group>

      <Arm side={-1} curl={leftCurl} hammer={mode === "hammer"} showWeight={mode !== "outro"} />
      <Arm side={1} curl={rightCurl} hammer={mode === "hammer"} showWeight={mode !== "outro"} />
    </group>
  );
};

const PortraitCamera: React.FC<{mode: BicepsRoutineMode; fps: number}> = ({mode, fps}) => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const duration = mode === "intro" ? 105 : mode === "outro" ? 189 : 360;
  useFrame(() => {
    const progress = interpolate(frame, [0, duration], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    let x = 0;
    let y = 1.48;
    let z = 8.2;
    if (mode === "intro") {
      x = interpolate(progress, [0, 1], [0.3, 0]);
      z = interpolate(progress, [0, 1], [9.0, 8.0]);
    } else if (mode === "curl") {
      x = interpolate(progress, [0, 1], [1.35, 0.68]);
      y = interpolate(progress, [0, 1], [1.48, 1.56]);
      z = interpolate(progress, [0, 1], [7.05, 6.55]);
    } else if (mode === "hammer") {
      x = interpolate(progress, [0, 1], [-1.35, -0.68]);
      y = interpolate(progress, [0, 1], [1.48, 1.56]);
      z = interpolate(progress, [0, 1], [7.05, 6.55]);
    } else {
      x = interpolate(progress, [0, 1], [0.1, 0]);
      z = interpolate(progress, [0, 1], [8.4, 7.7]);
    }
    camera.position.set(x, y, z);
    camera.lookAt(0, 1.47, 0);
  });
  return null;
};

const GymBackdrop: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const seconds = frame / fps;
  return (
    <>
      <color attach="background" args={["#070e12"]} />
      <fog attach="fog" args={["#070e12", 8, 19]} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[3.5, 6, 5]} intensity={2.2} color="#ffe7d7" />
      <pointLight position={[-3.4, 2.8, -1.5]} intensity={19} distance={10} color="#36bdb2" />
      <pointLight position={[3.5, 2.5, -1.6]} intensity={15} distance={9} color="#b4e95b" />
      <spotLight position={[0, 5.8, 1.2]} angle={0.58} penumbra={0.8} intensity={34} distance={12} color="#f3f5de" />

      <mesh position={[0, 2.15, -3.4]}>
        <boxGeometry args={[14, 6, 0.18]} />
        <meshStandardMaterial color="#101b20" roughness={0.93} />
      </mesh>
      {[-2.8, -1.9, 1.9, 2.8].map((x, index) => (
        <mesh key={x} position={[x, 2.0, -3.22]}>
          <boxGeometry args={[0.055, 4.1, 0.06]} />
          <meshBasicMaterial color={index % 2 === 0 ? "#235b5c" : "#33423d"} />
        </mesh>
      ))}

      {/* A restrained squat rack gives the setting a recognisable gym context. */}
      {[-2.3, 2.3].map((x) => (
        <mesh key={x} position={[x, 1.8, -2.35]}>
          <boxGeometry args={[0.095, 3.55, 0.12]} />
          <meshStandardMaterial color="#263238" metalness={0.62} roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0, 3.50, -2.35]}>
        <boxGeometry args={[4.7, 0.10, 0.13]} />
        <meshStandardMaterial color="#39464a" metalness={0.7} roughness={0.38} />
      </mesh>
      <mesh position={[0, 1.18, -2.45]}>
        <boxGeometry args={[4.7, 0.09, 0.14]} />
        <meshStandardMaterial color="#303c40" metalness={0.65} roughness={0.43} />
      </mesh>
      {[-2.0, 2.0].map((x) => (
        <group key={x} position={[x, 0.8, -2.24]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.13, 20]} />
            <meshStandardMaterial color="#1a2328" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <torusGeometry args={[0.15, 0.022, 8, 24]} />
            <meshBasicMaterial color="#5e7779" />
          </mesh>
        </group>
      ))}

      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#111a1e" roughness={0.94} metalness={0.08} />
      </mesh>
      {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
        <mesh key={x} position={[x, -0.067, -2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.012, 14]} />
          <meshBasicMaterial color="#27373b" transparent opacity={0.48} />
        </mesh>
      ))}
      <mesh position={[0, 0.01, 0.08]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.62, 1]}>
        <circleGeometry args={[1, 40]} />
        <meshBasicMaterial color="#020609" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* Slow, frame-driven dust motes add a little atmosphere without distracting. */}
      {Array.from({length: 12}, (_, index) => {
        const x = Math.sin(index * 2.17) * 2.7;
        const y = 0.55 + ((index * 0.47 + seconds * 0.13) % 3.0);
        const z = -1.8 + Math.cos(index * 1.71) * 0.4;
        return (
          <mesh key={index} position={[x, y, z]}>
            <sphereGeometry args={[0.018 + (index % 3) * 0.004, 8, 8]} />
            <meshBasicMaterial color="#a8d7c8" transparent opacity={0.15 + 0.06 * Math.sin(seconds + index)} />
          </mesh>
        );
      })}
    </>
  );
};

const RoutineOverlay: React.FC<{mode: BicepsRoutineMode; frame: number}> = ({mode, frame}) => {
  const enter = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const brand: React.CSSProperties = {
    position: "absolute",
    top: 70,
    left: 64,
    color: LIME,
    font: "800 21px Arial, Helvetica, sans-serif",
    letterSpacing: 4,
    opacity: enter,
  };
  const title: React.CSSProperties = {
    position: "absolute",
    top: 158,
    left: 60,
    right: 60,
    color: "#f5f4ed",
    font: "900 76px/0.98 Arial, Helvetica, sans-serif",
    letterSpacing: -3.8,
    textTransform: "uppercase",
    textShadow: "0 5px 24px rgba(0,0,0,.5)",
    opacity: enter,
  };
  const card: React.CSSProperties = {
    position: "absolute",
    left: 58,
    right: 58,
    bottom: 470,
    padding: "22px 26px 24px",
    borderRadius: 22,
    background: "rgba(5, 14, 18, .91)",
    border: "1px solid rgba(201,255,95,.46)",
    boxShadow: "0 16px 42px rgba(0,0,0,.32)",
    opacity: enter,
  };
  const isCurl = mode === "curl";
  const isHammer = mode === "hammer";
  const rep = Math.min(3, Math.floor(frame / 120) + 1);
  const cueTitle = isCurl ? "ELBOWS STAY CLOSE" : "THUMBS UP · PALMS IN";
  const cueSub = isCurl
    ? "Curl smoothly. Keep wrists straight. Lower slowly."
    : "Keep wrists neutral. Don't shrug or swing.";
  return (
    <AbsoluteFill style={{pointerEvents: "none", fontFamily: "Arial, Helvetica, sans-serif"}}>
      <div style={brand}>FORM FIRST / BICEPS LAB</div>

      {mode === "intro" ? (
        <>
          <div style={title}>
            BUILD YOUR<br/><span style={{color: LIME}}>BICEPS.</span>
          </div>
          <div style={{
            position: "absolute", top: 360, left: 66, color: "#c5d0ca",
            fontSize: 24, fontWeight: 700, letterSpacing: 2.2, opacity: enter,
          }}>
            2 DUMBBELL MOVES · CLEAN REPS
          </div>
          <div style={{
            position: "absolute", top: 430, left: 66, padding: "12px 18px",
            borderRadius: 999, background: "rgba(201,255,95,.12)",
            border: "1px solid rgba(201,255,95,.4)", color: LIME,
            fontSize: 19, fontWeight: 900, letterSpacing: 2, opacity: enter,
          }}>
            SAVE THIS WORKOUT
          </div>
        </>
      ) : null}

      {isCurl || isHammer ? (
        <>
          <div style={{
            ...brand, top: 123, color: "#b8c5c0", fontSize: 17,
            letterSpacing: 3,
          }}>
            0{isCurl ? "1" : "2"} / 02 · DUMBBELLS
          </div>
          <div style={{...title, top: 165, fontSize: 70}}>
            {isCurl ? "DUMBBELL CURL" : "HAMMER CURL"}
          </div>

          <div style={{
            position: "absolute", top: 275, right: 64,
            padding: "12px 17px", borderRadius: 13,
            border: "1px solid rgba(201,255,95,.42)",
            background: "rgba(4,12,16,.72)", color: "#f5f4ed",
            fontSize: 19, fontWeight: 900, letterSpacing: 1.5, opacity: enter,
          }}>
            REP <span style={{color: LIME}}>0{rep}</span> / 03
          </div>

          <div style={card}>
            <div style={{color: LIME, fontSize: 17, fontWeight: 900, letterSpacing: 3, marginBottom: 10}}>
              FORM CHECK
            </div>
            <div style={{color: "#f5f4ed", fontSize: 27, fontWeight: 900, letterSpacing: -0.6}}>
              {cueTitle}
            </div>
            <div style={{color: "#c0cbc7", fontSize: 21, fontWeight: 500, marginTop: 9}}>
              {cueSub}
            </div>
          </div>
        </>
      ) : null}

      {mode === "outro" ? (
        <>
          <div style={{...title, top: 198, fontSize: 82}}>
            SAVE THIS<br/><span style={{color: LIME}}>ROUTINE.</span>
          </div>
          <div style={{...card, bottom: 470}}>
            <div style={{color: LIME, fontSize: 17, fontWeight: 900, letterSpacing: 3, marginBottom: 12}}>
              THE PLAN
            </div>
            <div style={{color: "#f5f4ed", fontSize: 30, fontWeight: 900}}>
              2 MOVES · 2–3 SETS
            </div>
            <div style={{color: "#c0cbc7", fontSize: 23, marginTop: 9}}>
              8–12 controlled reps · Rest about 60 sec
            </div>
          </div>
          <div style={{
            position: "absolute", left: 64, bottom: 385,
            color: "#c9ff5f", fontSize: 18, fontWeight: 800, letterSpacing: 2,
          }}>
            CHOOSE A WEIGHT YOU CAN CONTROL
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const BicepsRoutineScene: React.FC<{mode: BicepsRoutineMode}> = ({mode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: "#070e12"}}>
      <ThreeCanvas
        width={1080}
        height={1920}
        camera={{position: [0, 1.48, 8.2], fov: 34, near: 0.1, far: 80}}
      >
        <PortraitCamera mode={mode} fps={fps}/>
        <GymBackdrop frame={frame} fps={fps}/>
        <Trainer mode={mode} frame={frame} fps={fps}/>
      </ThreeCanvas>
      <RoutineOverlay mode={mode} frame={frame}/>
    </AbsoluteFill>
  );
};
