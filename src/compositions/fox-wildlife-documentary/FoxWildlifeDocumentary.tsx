import React, {useMemo} from "react";
import * as THREE from "three";
import {useCurrentFrame, AbsoluteFill, staticFile, interpolate} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import {WordCaptions} from "../../shared/captions/WordCaptions";
import {narrationWords, speechIntervals} from "../../generated/fox-wildlife-documentary-narration";
import {AudioSystem} from "../../shared/audio/AudioSystem";

export const FOX_DURATION = 1080;
export const FOX_FPS = 30;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const seeded = (seed: number) => {
  let value = seed | 0;
  return () => {
    value = (value + 0x6D2B79F5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const groundHeight = (x: number, z: number) =>
  0.20 * Math.sin(x * 0.28 + z * 0.08) +
  0.11 * Math.sin(z * 0.31 - x * 0.19) +
  0.05 * Math.cos(x * 0.68 + z * 0.17);

const SkyDome: React.FC = () => {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying float vHeight;
      void main() {
        vHeight = normalize(position).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHeight;
      void main() {
        float horizon = smoothstep(-0.22, 0.72, vHeight);
        vec3 low = vec3(0.66, 0.76, 0.68);
        vec3 high = vec3(0.19, 0.34, 0.34);
        vec3 color = mix(low, high, horizon);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  }), []);
  return <mesh>
    <sphereGeometry args={[125, 32, 20]} />
    <primitive object={material} attach="material" />
  </mesh>;
};

const ForestFloor: React.FC = () => {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(80, 148, 88, 132);
    mesh.rotateX(-Math.PI / 2);
    const positions = mesh.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      positions.setY(i, groundHeight(x, z));
      const moss = 0.5 + 0.5 * Math.sin(x * 0.19 + z * 0.13);
      const light = 0.5 + 0.5 * Math.sin(z * 0.055);
      colors.push(
        0.105 + moss * 0.055 + light * 0.025,
        0.19 + moss * 0.095 + light * 0.035,
        0.11 + moss * 0.035 + light * 0.02,
      );
    }
    mesh.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  return <mesh geometry={geometry} position={[0, -0.06, -38]} receiveShadow>
    <meshStandardMaterial vertexColors roughness={1} />
  </mesh>;
};

const trailCenter=(z:number)=>-.75+clamp01((-z-4)/32)*3.75+Math.sin(z*.08)*.12;
const WoodlandTrail:React.FC=()=>{
 const geometry=useMemo(()=>{const vertices:number[]=[],colors:number[]=[],indices:number[]=[],segments=112;for(let i=0;i<=segments;i++){const z=-3-i*.41,center=trailCenter(z),width=2.15+.12*Math.sin(z*.16);for(const side of [-1,1]){const x=center+side*width;vertices.push(x,groundHeight(x,z)+.014,z);const shade=.5+.5*Math.sin(z*.49+side*.8);colors.push(.20+shade*.035,.16+shade*.025,.11+shade*.02);}if(i<segments){const a=i*2,b=a+1;indices.push(a,b,a+2,b,a+3,a+2);}}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;},[]);
 return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide}/></mesh>;
};
const GrassDetails:React.FC=()=>{
 const data=useMemo(()=>{const random=seeded(7701);return Array.from({length:1050},()=>{const side=random()>.5?1:-1;return{x:side*(4.8+random()*11.5),z:-100+random()*112,scale:.32+random()*.68,rotation:random()*Math.PI,shade:random()};});},[]);
 const geometry=useMemo(()=>new THREE.ConeGeometry(.045,.34,3),[]);
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:"#ffffff",roughness:1,flatShading:true}),[]);
 const ref=React.useRef<THREE.InstancedMesh|null>(null);
 React.useLayoutEffect(()=>{const object=new THREE.Object3D();data.forEach((blade,index)=>{object.position.set(blade.x,groundHeight(blade.x,blade.z)+.15*blade.scale,blade.z);object.rotation.set(0,blade.rotation,(blade.shade-.5)*.2);object.scale.setScalar(blade.scale);object.updateMatrix();ref.current?.setMatrixAt(index,object.matrix);ref.current?.setColorAt(index,new THREE.Color().setHSL(.27+blade.shade*.035,.36,.25+blade.shade*.13));});if(ref.current){ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;}},[data]);
 return <instancedMesh ref={ref} args={[geometry,material,data.length]}/>;
};
type TreePoint = {x: number; z: number; height: number; radius: number; tint: number; lean: number};
const makeTrees = (): TreePoint[] => {
  const random = seeded(18173);
  const trees: TreePoint[] = [];
  for (let i = 0; i < 215; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (3.0 + random() * 6.9);
    const z = -106 + random() * 114;
    if (Math.abs(x) < 4.1 && z > -27 && z < -7) continue;
    trees.push({
      x, z,
      height: 5.7 + random() * 8.3,
      radius: 0.72 + random() * 0.92,
      tint: random(),
      lean: (random() - 0.5) * 0.12,
    });
  }
  return trees;
};

const makePineGeometry=()=>{
  const radial=11;
  const rings=[{y:0,r:.88},{y:.16,r:.81},{y:.38,r:.66},{y:.60,r:.48},{y:.81,r:.27},{y:1,r:.015}];
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let ring=0;ring<rings.length;ring++){
    for(let slice=0;slice<radial;slice++){
      const angle=slice/radial*Math.PI*2;
      const wobble=1+.045*Math.sin(slice*2.1+ring*.8);
      vertices.push(Math.cos(angle)*rings[ring]!.r*wobble,rings[ring]!.y,Math.sin(angle)*rings[ring]!.r*wobble);
      const tint=.5+.5*Math.sin(slice*1.7+ring*.6);
      colors.push(.14+tint*.03,.25+tint*.07+ring*.003,.13+tint*.03);
    }
  }
  for(let ring=0;ring<rings.length-1;ring++)for(let slice=0;slice<radial;slice++){
    const next=(slice+1)%radial,a=ring*radial+slice,b=ring*radial+next;
    const d=(ring+1)*radial+next,e=(ring+1)*radial+slice;
    indices.push(a,e,b,b,e,d);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
};
const ForestTrees:React.FC=()=>{
  const trees=useMemo(makeTrees,[]);
  const trunkGeometry=useMemo(()=>new THREE.CylinderGeometry(.10,.23,1,7),[]);
  const crownGeometry=useMemo(makePineGeometry,[]);
  const trunkMaterial=useMemo(()=>new THREE.MeshStandardMaterial({color:"#55422f",roughness:1}),[]);
  const crownMaterial=useMemo(()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}),[]);
  const trunks=React.useRef<THREE.InstancedMesh|null>(null);
  const crowns=React.useRef<THREE.InstancedMesh|null>(null);
  React.useLayoutEffect(()=>{
    const object=new THREE.Object3D();
    trees.forEach((tree,index)=>{
      const base=groundHeight(tree.x,tree.z);
      object.position.set(tree.x,base+tree.height*.20,tree.z);
      object.rotation.set(tree.lean,tree.tint*5,tree.lean*.5);
      object.scale.set(tree.radius*.14,tree.height*.40,tree.radius*.14);
      object.updateMatrix();trunks.current?.setMatrixAt(index,object.matrix);
      object.position.set(tree.x,base+tree.height*.18,tree.z);
      object.scale.set(tree.radius,tree.height*.84,tree.radius);
      object.updateMatrix();crowns.current?.setMatrixAt(index,object.matrix);
      crowns.current?.setColorAt(index,new THREE.Color().setHSL(.30+tree.tint*.045,.29,.20+tree.tint*.10));
    });
    [trunks.current,crowns.current].forEach(mesh=>{
      if(!mesh)return;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    });
  },[trees]);
  return <>
    <instancedMesh ref={trunks} args={[trunkGeometry,trunkMaterial,trees.length]}/>
    <instancedMesh ref={crowns} args={[crownGeometry,crownMaterial,trees.length]}/>
  </>;
};

type FernPoint = {x: number; z: number; scale: number; rotation: number};
const Ferns: React.FC = () => {
  const data = useMemo(() => {
    const random = seeded(811);
    return Array.from({length: 72}, () => ({
      x: (random() - 0.5) * 17,
      z: -92 + random() * 98,
      scale: 0.58 + random() * 0.72,
      rotation: random() * Math.PI * 2,
    })) as FernPoint[];
  }, []);
  const stemGeometry = useMemo(() => new THREE.CylinderGeometry(0.014, 0.026, 0.78, 5), []);
  const leafGeometry = useMemo(() => new THREE.SphereGeometry(0.5, 8, 6), []);
  const stemMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#486d39", roughness: 1}), []);
  const leafMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1}), []);
  const stemRef = React.useRef<THREE.InstancedMesh | null>(null);
  const leafRef = React.useRef<THREE.InstancedMesh | null>(null);
  React.useLayoutEffect(() => {
    const object = new THREE.Object3D();
    const leafRotation = new THREE.Euler();
    const offset = new THREE.Vector3();
    data.forEach((fern, index) => {
      const baseY = groundHeight(fern.x, fern.z);
      object.position.set(fern.x, baseY + 0.39 * fern.scale, fern.z);
      object.rotation.set(0, fern.rotation, -0.18);
      object.scale.set(fern.scale, fern.scale, fern.scale);
      object.updateMatrix();
      stemRef.current?.setMatrixAt(index, object.matrix);
      for (let leaf = 0; leaf < 7; leaf++) {
        leafRotation.set(0, leaf * 1.1 + fern.rotation, 0.35 + (leaf - 3) * -0.13);
        offset.set(0.32, 0.37, 0).applyEuler(leafRotation).multiplyScalar(fern.scale);
        object.position.set(fern.x + offset.x, baseY + offset.y, fern.z + offset.z);
        object.rotation.copy(leafRotation);
        object.rotateZ(0.12);
        object.scale.set(0.65 * fern.scale, 0.09 * fern.scale, 0.16 * fern.scale);
        object.updateMatrix();
        const instance = index * 7 + leaf;
        leafRef.current?.setMatrixAt(instance, object.matrix);
        leafRef.current?.setColorAt(instance, new THREE.Color().setHSL(
          0.27 + leaf * 0.003,
          0.32,
          leaf % 2 ? 0.28 : 0.38,
        ));
      }
    });
    [stemRef.current, leafRef.current].forEach((mesh) => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [data]);
  return <>
    <instancedMesh ref={stemRef} args={[stemGeometry, stemMaterial, data.length]} />
    <instancedMesh ref={leafRef} args={[leafGeometry, leafMaterial, data.length * 7]} />
  </>;
};

const UnderstoryLogs: React.FC = () => {
  const logs = [
    {x: -6.5, z: -58, length: 2.5, radius: 0.20, rotation: -0.22},
    {x: 6.4, z: -36, length: 2.2, radius: 0.18, rotation: 0.38},
    {x: -6.2, z: -17, length: 2.7, radius: 0.22, rotation: -0.52},
    {x: 7.0, z: -73, length: 2.3, radius: 0.19, rotation: 0.16},
  ];
  return <group>
    {logs.map((log, index) => <group key={index} position={[log.x, groundHeight(log.x, log.z) + log.radius, log.z]} rotation={[0, log.rotation, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[log.radius * 0.86, log.radius, log.length, 9]} />
        <meshStandardMaterial color="#5a422e" roughness={1} />
      </mesh>
      <mesh position={[0, log.length * 0.27, 0]} scale={[log.radius * 0.9, 0.06, log.radius * 0.65]}>
        <sphereGeometry args={[1, 9, 6]} />
        <meshStandardMaterial color="#657d47" roughness={1} />
      </mesh>
    </group>)}
  </group>;
};

const StreamSurface: React.FC = () => {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(7.2, 66, 52, 132);
    mesh.rotateX(-Math.PI / 2);
    const positions = mesh.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const bend = Math.sin((z - 42) * 0.095) * 1.18 + Math.sin(z * 0.21) * 0.23;
      positions.setX(i, x + bend);
      positions.setY(i, 0.025 * Math.sin(x * 2.3 + z * 0.72));
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  const waterMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#3d7780",
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  }), []);
  return <mesh geometry={geometry} position={[0, 0.08, -42]} material={waterMaterial} />;
};

const RiverDetails: React.FC = () => {
  const frame = useCurrentFrame();
  const randomData = useMemo(() => {
    const random = seeded(4412);
    const stones = Array.from({length: 38}, () => {
      const side = random() > 0.5 ? 1 : -1;
      const localZ = -31 + random() * 62;
      const center = Math.sin((localZ - 42) * 0.095) * 1.18 + Math.sin(localZ * 0.21) * 0.23;
      return {
        x: center + side * (3.2 + random() * 0.55),
        y: 0.13 + random() * 0.10,
        z: localZ,
        scale: 0.20 + random() * 0.38,
        rotation: random() * Math.PI * 2,
        tint: random(),
      };
    });
    const glints = Array.from({length: 34}, () => ({
      x: (random() - 0.5) * 5.2,
      y: 0.12 + random() * 0.08,
      z: -31 + random() * 62,
      scale: 0.025 + random() * 0.035,
      phase: random() * 10,
    }));
    return {stones, glints};
  }, []);
  const stoneGeometry = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const stoneMaterial = useMemo(() => new THREE.MeshStandardMaterial({color: "#ffffff", roughness: 1, flatShading: true}), []);
  const glintGeometry = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const glintMaterial = useMemo(() => new THREE.MeshBasicMaterial({color: "#d8ede3", transparent: true, opacity: 0.32, depthWrite: false}), []);
  const stoneRef = React.useRef<THREE.InstancedMesh | null>(null);
  const glintRef = React.useRef<THREE.InstancedMesh | null>(null);
  React.useLayoutEffect(() => {
    const object = new THREE.Object3D();
    randomData.stones.forEach((stone, index) => {
      object.position.set(stone.x, stone.y, stone.z);
      object.rotation.set(stone.rotation * 0.4, stone.rotation, 0.2);
      object.scale.set(stone.scale * 1.35, stone.scale * 0.78, stone.scale);
      object.updateMatrix();
      stoneRef.current?.setMatrixAt(index, object.matrix);
      stoneRef.current?.setColorAt(index, new THREE.Color().setHSL(0.34, 0.08, 0.30 + stone.tint * 0.18));
    });
    randomData.glints.forEach((glint, index) => {
      const drift = ((frame * 0.025 + glint.phase) % 62) - 31;
      object.position.set(glint.x + Math.sin(frame * 0.018 + glint.phase) * 0.18, glint.y, drift);
      object.scale.set(glint.scale * 1.6, glint.scale * 0.22, glint.scale * 0.55);
      object.rotation.set(0, 0, Math.sin(frame * 0.02 + glint.phase) * 0.16);
      object.updateMatrix();
      glintRef.current?.setMatrixAt(index, object.matrix);
    });
    [stoneRef.current, glintRef.current].forEach((mesh) => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [randomData, frame]);
  return <group position={[0, 0.08, -42]}>
    <instancedMesh ref={stoneRef} args={[stoneGeometry, stoneMaterial, randomData.stones.length]} />
    <instancedMesh ref={glintRef} args={[glintGeometry, glintMaterial, randomData.glints.length]} />
  </group>;
};

const Motes: React.FC = () => {
  const frame = useCurrentFrame();
  const data = useMemo(() => {
    const random = seeded(321);
    return Array.from({length: 145}, () => ({
      x: (random() - 0.5) * 21,
      y: 0.5 + random() * 9,
      z: -88 + random() * 76,
      size: 0.012 + random() * 0.026,
      phase: random() * 10,
    }));
  }, []);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 6, 5), []);
  const material = useMemo(() => new THREE.MeshBasicMaterial({
    color: "#f7e6bd",
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }), []);
  const ref = React.useRef<THREE.InstancedMesh | null>(null);
  React.useLayoutEffect(() => {
    const object = new THREE.Object3D();
    data.forEach((mote, index) => {
      object.position.set(
        mote.x + Math.sin(frame / 45 + mote.phase) * 0.20,
        mote.y + Math.sin(frame / 60 + mote.phase) * 0.22,
        mote.z,
      );
      object.scale.setScalar(mote.size * (0.82 + 0.18 * Math.sin(frame / 24 + mote.phase)));
      object.updateMatrix();
      ref.current?.setMatrixAt(index, object.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [data, frame]);
  return <instancedMesh ref={ref} args={[geometry, material, data.length]} />;
};

const Fox: React.FC<{sceneFrame: number}> = ({sceneFrame}) => {
  const seconds = sceneFrame / FOX_FPS;
  const walking = sceneFrame < 510 || sceneFrame > 810;
  const gait = Math.sin(seconds * 7.2);
  const root = React.useRef<THREE.Group | null>(null);
  const head = React.useRef<THREE.Group | null>(null);
  const tail = React.useRef<THREE.Group | null>(null);
  const legs = React.useRef<Array<THREE.Group | null>>([]);
  const orange = useMemo(() => new THREE.MeshStandardMaterial({color: "#c9602c", roughness: 0.86}), []);
  const orangeLight = useMemo(() => new THREE.MeshStandardMaterial({color: "#df7836", roughness: 0.88}), []);
  const cream = useMemo(() => new THREE.MeshStandardMaterial({color: "#f0dfc5", roughness: 0.94}), []);
  const charcoal = useMemo(() => new THREE.MeshStandardMaterial({color: "#292b2a", roughness: 0.9}), []);
  const innerEar = useMemo(() => new THREE.MeshStandardMaterial({color: "#a94c37", roughness: 0.9}), []);
  const eye = useMemo(() => new THREE.MeshStandardMaterial({color: "#171615", roughness: 0.24}), []);
  const glint = useMemo(() => new THREE.MeshBasicMaterial({color: "#fff2dd"}), []);

  const x = sceneFrame < 510
    ? interpolate(sceneFrame, [0, 510], [-0.8, 1.2])
    : sceneFrame < 810 ? 1.2 : interpolate(sceneFrame, [810, 1079], [1.2, 3.6]);
  const z = sceneFrame < 510
    ? interpolate(sceneFrame, [0, 510], [-5, -14])
    : sceneFrame < 810 ? -14 : interpolate(sceneFrame, [810, 1079], [-14, -35]);
  const y = 0.78 + (walking ? Math.abs(gait) * 0.035 : 0.012 * Math.sin(seconds * 2.2));

  React.useLayoutEffect(() => {
    if (!root.current) return;
    root.current.position.set(x, y, z);
    root.current.rotation.y = sceneFrame < 540 ? -0.16 : sceneFrame < 810 ? -0.18 : -0.30;
    head.current?.rotation.set(
      0.035 * Math.sin(seconds * 1.4),
      0.08 * Math.sin(seconds * 1.8) + (sceneFrame > 510 && sceneFrame < 810 ? 0.16 : 0),
      sceneFrame > 510 && sceneFrame < 810 ? -0.07 : 0.015 * Math.sin(seconds * 1.5),
    );
    tail.current?.rotation.set(
      0.16 + 0.06 * Math.sin(seconds * 2.5),
      0.06 * Math.sin(seconds * 1.8),
      0.12 + 0.09 * Math.sin(seconds * 2.1),
    );
    legs.current.forEach((leg, index) => {
      if (!leg) return;
      const phase = seconds * 7.2 + (index === 0 || index === 3 ? 0 : Math.PI);
      leg.rotation.x = walking ? Math.sin(phase) * 0.40 : 0.025 * Math.sin(seconds * 1.8 + index);
    });
  }, [sceneFrame, seconds, x, y, z, walking]);

  const makeLeg = (legX: number, legZ: number, index: number) => (
    <group
      key={index}
      ref={(element) => { legs.current[index] = element; }}
      position={[legX, 0, legZ]}
    >
      <mesh position={[0, -0.18, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.34, 4, 8]} />
        <primitive object={orange} attach="material" />
      </mesh>
      <mesh position={[0, -0.44, -0.015]} castShadow>
        <capsuleGeometry args={[0.065, 0.25, 4, 8]} />
        <primitive object={charcoal} attach="material" />
      </mesh>
      <mesh position={[0, -0.67, -0.07]} scale={[1.22, 0.66, 1.55]} castShadow>
        <sphereGeometry args={[0.085, 10, 8]} />
        <primitive object={charcoal} attach="material" />
      </mesh>
    </group>
  );

  return <group ref={root} scale={1.04}>
    {/* Long, narrow torso and raised shoulders form a fox-like side silhouette. */}
    <mesh position={[0, 0.62, 0.05]} scale={[0.50, 0.42, 1.02]} castShadow>
      <sphereGeometry args={[1, 22, 16]} />
      <primitive object={orange} attach="material" />
    </mesh>
    <mesh position={[0, 0.76, -0.68]} scale={[0.39, 0.37, 0.58]} castShadow>
      <sphereGeometry args={[1, 18, 14]} />
      <primitive object={orangeLight} attach="material" />
    </mesh>
    <mesh position={[0, 0.38, -0.60]} scale={[0.30, 0.24, 0.40]}>
      <sphereGeometry args={[1, 16, 12]} />
      <primitive object={cream} attach="material" />
    </mesh>

    {/* A lifted, pointed head with cheek, muzzle, nose, eyes and tall ears. */}
    <group ref={head} position={[0, 1.00, -0.95]}>
      <mesh scale={[0.34, 0.31, 0.40]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        <primitive object={orange} attach="material" />
      </mesh>
      <mesh position={[0, -0.13, -0.29]} scale={[0.22, 0.16, 0.34]}>
        <sphereGeometry args={[1, 16, 12]} />
        <primitive object={cream} attach="material" />
      </mesh>
      <mesh position={[0, -0.055, -0.50]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.88, 0.22, 0.88]}>
        <coneGeometry args={[0.23, 0.78, 10]} />
        <primitive object={orangeLight} attach="material" />
      </mesh>
      <mesh position={[0, -0.055, -0.88]} scale={[0.072, 0.052, 0.075]}>
        <sphereGeometry args={[1, 12, 8]} />
        <primitive object={charcoal} attach="material" />
      </mesh>
      {[-1, 1].map((side, index) => <group key={index} position={[side * 0.245, 0.25, -0.04]} rotation={[0, 0, side * -0.12]}>
        <mesh position={[0, 0.22, 0]} scale={[0.12, 0.27, 0.10]} castShadow>
          <coneGeometry args={[1, 1, 7]} />
          <primitive object={orange} attach="material" />
        </mesh>
        <mesh position={[0, 0.19, -0.018]} scale={[0.060, 0.17, 0.052]}>
          <coneGeometry args={[1, 1, 7]} />
          <primitive object={innerEar} attach="material" />
        </mesh>
        <mesh position={[0, 0.43, 0]} scale={[0.075, 0.12, 0.075]}>
          <coneGeometry args={[1, 1, 7]} />
          <primitive object={charcoal} attach="material" />
        </mesh>
        <mesh position={[side * 0.06, 0.02, -0.31]} scale={[0.048, 0.057, 0.036]}>
          <sphereGeometry args={[1, 12, 8]} />
          <primitive object={eye} attach="material" />
        </mesh>
        <mesh position={[side * 0.072, 0.042, -0.34]} scale={[0.014, 0.018, 0.012]}>
          <sphereGeometry args={[1, 8, 6]} />
          <primitive object={glint} attach="material" />
        </mesh>
      </group>)}
    </group>

    {/* Bushy tail, with a soft cream tip rather than a round ball. */}
    <group ref={tail} position={[0, 0.54, 0.83]} rotation={[0.20, 0, 0.10]}>
      <mesh position={[0, 0.04, 0.65]} scale={[0.34, 0.36, 0.92]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        <primitive object={orange} attach="material" />
      </mesh>
      <mesh position={[0, 0.04, 1.28]} scale={[0.25, 0.27, 0.34]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <primitive object={cream} attach="material" />
      </mesh>
      <mesh position={[0, 0.09, 0.30]} scale={[0.30, 0.28, 0.34]}>
        <sphereGeometry args={[1, 16, 12]} />
        <primitive object={orangeLight} attach="material" />
      </mesh>
    </group>

    {makeLeg(-0.30, -0.56, 0)}
    {makeLeg(0.30, -0.56, 1)}
    {makeLeg(-0.31, 0.56, 2)}
    {makeLeg(0.31, 0.56, 3)}
  </group>;
};

const CameraRig: React.FC<{frame: number}> = ({frame}) => {
  const {camera} = useThree();
  const keys: Array<{frame: number; position: [number, number, number]; lookAt: [number, number, number]}> = [
    {frame: 0, position: [4.0, 5.0, 8.0], lookAt: [-0.5, 1.0, -4.5]},
    {frame: 230, position: [4.8, 2.8, -1.5], lookAt: [0.0, 1.0, -8.5]},
    {frame: 480, position: [5.0, 2.4, -10.5], lookAt: [1.0, 1.0, -14.0]},
    {frame: 540, position: [4.5, 2.5, -21.0], lookAt: [1.2, 1.0, -14.0]},
    {frame: 780, position: [-3.6, 2.8, -21.0], lookAt: [1.2, 1.0, -14.0]},
    {frame: 810, position: [4.2, 4.0, -23.0], lookAt: [1.3, 1.0, -14.0]},
    {frame: 1079, position: [5.4, 6.2, -42.0], lookAt: [3.6, 1.0, -35.0]},
  ];
  let from = keys[0]!;
  let to = keys[1]!;
  for (let index = 0; index < keys.length - 1; index++) {
    if (frame >= keys[index]!.frame && frame <= keys[index + 1]!.frame) {
      from = keys[index]!;
      to = keys[index + 1]!;
      break;
    }
  }
  const progress = smooth(from.frame, to.frame, frame);
  camera.position.set(
    ...from.position.map((value, index) => THREE.MathUtils.lerp(value, to.position[index]!, progress)) as [number, number, number],
  );
  camera.lookAt(
    ...from.lookAt.map((value, index) => THREE.MathUtils.lerp(value, to.lookAt[index]!, progress)) as [number, number, number],
  );
  camera.updateProjectionMatrix();
  return null;
};

const TitleOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12, 48, 66], [0, 1, 1, 0], {extrapolateRight: "clamp"});
  return <div style={{
    position: "absolute",
    top: 260,
    left: 0,
    right: 0,
    textAlign: "center",
    opacity,
    color: "#fff0d6",
    fontFamily: "Georgia, serif",
    textShadow: "0 3px 22px #17231e",
  }}>
    <div style={{fontSize: 24, letterSpacing: 7}}>WOODLAND CHRONICLES</div>
    <div style={{fontSize: 64, letterSpacing: 1.5, marginTop: 16}}>A QUIET MORNING</div>
  </div>;
};

export const FoxWildlifeDocumentary: React.FC = () => (
  <AbsoluteFill style={{background: "#9bb6a5"}}>
    <ThreeCanvas width={1080} height={1920} shadows camera={{position: [4, 5, 8], fov: 42, near: 0.1, far: 180}}>
      <SkyDome />
      <color attach="background" args={["#9bb6a5"]} />
      <fog attach="fog" args={["#aabda8", 34, 112]} />
      <hemisphereLight args={["#e5f0e2", "#495d3e", 1.8]} />
      <ambientLight intensity={0.46} />
      <directionalLight position={[-10, 18, 5]} intensity={2.55} color="#ffe7bd" castShadow />
      <directionalLight position={[9, 9, -18]} intensity={0.92} color="#b4d8d1" />
      <spotLight position={[-8, 13, -20]} angle={0.42} penumbra={0.9} intensity={45} color="#ffe1af" distance={55} />
      <pointLight position={[1, 6, -42]} intensity={8} color="#83c2bd" distance={26} />
      <ForestFloor />
      <ForestTrees />
      <Ferns />
      <UnderstoryLogs />
      <StreamSurface />
      <RiverDetails />
      <Motes />
      <Fox sceneFrame={useCurrentFrame()} />
      <CameraRig frame={useCurrentFrame()} />
    </ThreeCanvas>
    <TitleOverlay />
    <WordCaptions words={narrationWords} fps={FOX_FPS} presetId="documentary-ocean" />
    <AudioSystem
      narration={{src: staticFile("audio/fox-wildlife-documentary-narration.wav"), volume: 0.97, fadeInFrames: 10, fadeOutFrames: 34}}
      music={{src: staticFile("audio/fox-wildlife-documentary-soundscape.wav"), volume: 0.45, fadeInFrames: 45, fadeOutFrames: 75}}
      speechIntervals={speechIntervals}
      musicDucking={{enabled: true, targetVolume: 0.2, fadeFrames: 16}}
    />
  </AbsoluteFill>
);
