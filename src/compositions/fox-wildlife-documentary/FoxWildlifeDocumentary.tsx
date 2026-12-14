import React, {useMemo} from "react";
import * as THREE from "three";
import {useCurrentFrame, useVideoConfig, AbsoluteFill, staticFile, interpolate, Easing} from "remotion";
import {ThreeCanvas, useThree} from "@remotion/three";
import {useCurrentFrame as useFrameValue} from "remotion";
import {WordCaptions, type TimedWord} from "../../shared/captions/WordCaptions";
import {AudioSystem} from "../../shared/audio/AudioSystem";

export const FOX_DURATION = 1080;
export const FOX_FPS = 30;

const narration: TimedWord[] = [
  {text:"At",start:0.3,end:0.48},{text:"first",start:0.48,end:0.75},{text:"light,",start:0.75,end:1.12},
  {text:"the",start:1.12,end:1.25},{text:"forest",start:1.25,end:1.62},{text:"begins",start:1.62,end:1.98},{text:"to",start:1.98,end:2.1},{text:"stir.",start:2.1,end:2.55},
  {text:"And",start:2.85,end:3.1},{text:"one",start:3.1,end:3.35},{text:"of",start:3.35,end:3.48},{text:"its",start:3.48,end:3.62},{text:"quietest",start:3.62,end:4.15},{text:"residents",start:4.15,end:4.7},{text:"is",start:4.7,end:4.85},{text:"already",start:4.85,end:5.25},{text:"awake.",start:5.25,end:5.8},
  {text:"The",start:6.15,end:6.35},{text:"red",start:6.35,end:6.62},{text:"fox",start:6.62,end:7.02},{text:"moves",start:7.02,end:7.38},{text:"through",start:7.38,end:7.75},{text:"the",start:7.75,end:7.88},{text:"understory",start:7.88,end:8.55},{text:"with",start:8.55,end:8.82},{text:"careful",start:8.82,end:9.25},{text:"confidence.",start:9.25,end:9.95},
  {text:"Every",start:10.35,end:10.72},{text:"step",start:10.72,end:11.05},{text:"is",start:11.05,end:11.2},{text:"measured.",start:11.2,end:11.85},
  {text:"Its",start:12.25,end:12.48},{text:"large",start:12.48,end:12.85},{text:"ears",start:12.85,end:13.18},{text:"turn",start:13.18,end:13.48},{text:"toward",start:13.48,end:13.9},{text:"sounds",start:13.9,end:14.35},{text:"we",start:14.35,end:14.5},{text:"can",start:14.5,end:14.7},{text:"barely",start:14.7,end:15.12},{text:"hear.",start:15.12,end:15.6},
  {text:"At",start:16.0,end:16.18},{text:"the",start:16.18,end:16.32},{text:"water's",start:16.32,end:16.75},{text:"edge,",start:16.75,end:17.1},{text:"the",start:17.1,end:17.22},{text:"fox",start:17.22,end:17.55},{text:"pauses.",start:17.55,end:18.05},
  {text:"A",start:18.45,end:18.62},{text:"ripple",start:18.62,end:19.1},{text:"breaks",start:19.1,end:19.5},{text:"the",start:19.5,end:19.62},{text:"reflection.",start:19.62,end:20.3},
  {text:"For",start:20.7,end:20.95},{text:"a",start:20.95,end:21.08},{text:"moment,",start:21.08,end:21.58},{text:"curiosity",start:21.58,end:22.2},{text:"replaces",start:22.2,end:22.7},{text:"movement.",start:22.7,end:23.35},
  {text:"Then",start:23.8,end:24.12},{text:"the",start:24.12,end:24.25},{text:"woodland",start:24.25,end:24.85},{text:"calls",start:24.85,end:25.18},{text:"again.",start:25.18,end:25.65},
  {text:"The",start:26.05,end:26.22},{text:"fox",start:26.22,end:26.55},{text:"slips",start:26.55,end:26.9},{text:"between",start:26.9,end:27.28},{text:"the",start:27.28,end:27.4},{text:"trees,",start:27.4,end:27.82},
  {text:"leaving",start:28.12,end:28.55},{text:"only",start:28.55,end:28.85},{text:"soft",start:28.85,end:29.12},{text:"footprints",start:29.12,end:29.82},{text:"behind.",start:29.82,end:30.3},
  {text:"In",start:30.75,end:30.95},{text:"a",start:30.95,end:31.08},{text:"forest",start:31.08,end:31.55},{text:"full",start:31.55,end:31.82},{text:"of",start:31.82,end:31.95},{text:"life,",start:31.95,end:32.3},
  {text:"the",start:32.65,end:32.78},{text:"smallest",start:32.78,end:33.3},{text:"journeys",start:33.3,end:33.82},{text:"can",start:33.82,end:34.02},{text:"be",start:34.02,end:34.15},{text:"the",start:34.15,end:34.28},{text:"most",start:34.28,end:34.62},{text:"remarkable.",start:34.62,end:35.4},
];

const speechIntervals = [
 {startSeconds:0.3,endSeconds:5.8},{startSeconds:6.15,endSeconds:9.95},{startSeconds:10.35,endSeconds:15.6},
 {startSeconds:16,endSeconds:18.05},{startSeconds:18.45,endSeconds:23.35},{startSeconds:23.8,endSeconds:25.65},
 {startSeconds:26.05,endSeconds:30.3},{startSeconds:30.75,endSeconds:35.4},
];

const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(a:number,b:number,x:number)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
const seeded=(seed:number)=>{let x=seed|0;return ()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t=(t+Math.imul(t^t>>>7,61|t))^t;return ((t^t>>>14)>>>0)/4294967296;};};

const ForestFloor:React.FC=()=>{
 const geo=useMemo(()=>{
  const g=new THREE.PlaneGeometry(90,150,90,120);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute;
  const colors:number[]=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   const y=0.16*Math.sin(x*.31)*Math.cos(z*.13)+0.08*Math.sin(z*.45+x*.18);
   p.setY(i,y);
   const moss=0.5+0.5*Math.sin(x*.35+z*.18);
   colors.push(.10+moss*.07,.18+moss*.12,.10+moss*.04);
  }
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
 },[]);
 return <mesh geometry={geo} position={[0,-.08,-38]} receiveShadow><meshStandardMaterial vertexColors roughness={1}/></mesh>;
};

type Tree={x:number;z:number;h:number;r:number;shade:number};
const makeTrees=()=>{
 const rand=seeded(18173);const out:Tree[]=[];
 for(let i=0;i<185;i++){
  const side=i%2?1:-1;const x=side*(2.5+rand()*19);
  const z=-105+rand()*112;
  out.push({x,z,h:4.6+rand()*7.8,r:.36+rand()*.65,shade:rand()});
 }
 for(let i=0;i<30;i++){
  const x=(rand()-.5)*38,z=-105+rand()*22;
  out.push({x,z,h:8+rand()*6,r:.8+rand()*.7,shade:rand()});
 }
 return out;
};
const ForestTrees:React.FC=()=>{
 const trees=useMemo(makeTrees,[]);
 const trunk=useMemo(()=>new THREE.CylinderGeometry(.13,.25,1,7),[]);
 const leaves=useMemo(()=>new THREE.ConeGeometry(1,1,8,2),[]);
 const matrix=useMemo(()=>{const dummy=new THREE.Object3D();return trees.map(t=>{
  const parts:THREE.Matrix4[]=[];
  for(let k=0;k<4;k++){
   dummy.position.set(t.x,t.h*(.16+k*.18),t.z);
   dummy.rotation.set(0,t.shade*5,0);
   const scale=(1-k*.19)*t.r;
   dummy.scale.set(scale,t.h*(.48-k*.055),scale);
   dummy.updateMatrix();parts.push(dummy.matrix.clone());
  }
  return parts;
 });},[trees]);
 const trunkRef=React.useRef<THREE.InstancedMesh>(null);
 const leafRefs=React.useRef<Array<THREE.InstancedMesh|null>>([]);
 React.useLayoutEffect(()=>{
  const o=new THREE.Object3D();
  trees.forEach((t,i)=>{
   o.position.set(t.x,t.h*.34,t.z);o.scale.set(t.r*.22,t.h*.68,t.r*.22);o.updateMatrix();trunkRef.current?.setMatrixAt(i,o.matrix);
   for(let k=0;k<4;k++){
    o.position.set(t.x,t.h*(.22+k*.18),t.z);o.rotation.set(0,t.shade*5,0);
    const s=(1-k*.18)*t.r;o.scale.set(s,t.h*(.43-k*.055),s);o.updateMatrix();
    leafRefs.current[k]?.setMatrixAt(i,o.matrix);
    leafRefs.current[k]?.setColorAt(i,new THREE.Color().setHSL(.31+t.shade*.055,.28,.19+t.shade*.11));
   }
  });
  [trunkRef.current,...leafRefs.current].forEach(m=>{if(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}});
 },[trees]);
 return <>
  <instancedMesh ref={trunkRef} args={[trunk,new THREE.MeshStandardMaterial({color:"#4c3a2a",roughness:1}),trees.length]}/>
  {[0,1,2,3].map(k=><instancedMesh key={k} ref={el=>{leafRefs.current[k]=el;}} args={[leaves,new THREE.MeshStandardMaterial({color:"#fff",roughness:1,flatShading:true}),trees.length]}/>)}
 </>;
};

const Fern:React.FC<{position:[number,number,number];scale:number;rotation:number}> = ({position,scale,rotation})=><group position={position} rotation={[0,rotation,0]} scale={scale}>
 <mesh position={[0,.42,0]} rotation={[0,0,-.2]}><cylinderGeometry args={[.018,.035,.8,5]}/><meshStandardMaterial color="#466d39"/></mesh>
 {Array.from({length:7},(_,i)=><group key={i} rotation={[0,i*1.1,.35+(i-3)*-.13]}>
  <mesh position={[.32,.37,0]} scale={[.65,.09,.16]} rotation={[0,0,.12]}><sphereGeometry args={[.5,9,6]}/><meshStandardMaterial color={i%2?"#547f3e":"#6c954c"} roughness={1}/></mesh>
  <mesh position={[.32,.39,0]} scale={[.42,.022,.03]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#95b46b"/></mesh>
 </group>)}
 </group>;

const Understory:React.FC=()=>{
 const rand=useMemo(()=>seeded(811),[]);
 const ferns=useMemo(()=>Array.from({length:58},()=>({x:(rand()-.5)*25,z:-90+rand()*92,s:.45+rand()*.9,r:rand()*Math.PI*2})),[]);
 const logs=useMemo(()=>Array.from({length:8},(_,i)=>({x:(rand()-.5)*18,z:-82+i*13,r:rand()*1.5,s:1.5+rand()*2.2})),[rand]);
 return <>
  {ferns.map((f,i)=><Fern key={i} position={[f.x,0,f.z]} scale={f.s} rotation={f.r}/>)}
  {logs.map((l,i)=><group key={i} position={[l.x,.3,l.z]} rotation={[0,l.r,Math.PI/2]}>
   <mesh castShadow receiveShadow><cylinderGeometry args={[.28*l.s,.32*l.s,2.4*l.s,9]}/><meshStandardMaterial color="#59402c" roughness={1}/></mesh>
   <mesh position={[0,1.22*l.s,0]} scale={[.55,.08,.55]}><circleGeometry args={[.5,9]}/><meshStandardMaterial color="#66814b" roughness={1}/></mesh>
  </group>)}
 </>;
};

const Stream:React.FC=()=>{
 const frame=useCurrentFrame();
 const geo=useMemo(()=>{
  const g=new THREE.PlaneGeometry(13,60,55,120);g.rotateX(-Math.PI/2);
  const p=g.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   p.setY(i,.035*Math.sin(x*2+z*.8));
  }g.computeVertexNormals();return g;
 },[]);
 return <group position={[0,.08,-42]}>
  <mesh geometry={geo}><meshPhysicalMaterial color="#315e67" roughness={.22} metalness={.06} clearcoat={.85} transparent opacity={.88}/></mesh>
  <mesh position={[-7,.2,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.45,.8,60,8]}/><meshStandardMaterial color="#596452" roughness={1}/></mesh>
  <mesh position={[7,.2,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.55,.9,60,8]}/><meshStandardMaterial color="#64715d" roughness={1}/></mesh>
  {Array.from({length:34},(_,i)=><mesh key={i} position={[(i%7-3)*1.5,.12+Math.sin(frame*.08+i)*.035,-58+Math.floor(i/7)*6+((frame*.035+i*2)%6)]}>
   <sphereGeometry args={[.045+(i%3)*.025,8,6]}/><meshBasicMaterial color="#d3e6dc" transparent opacity={.3}/>
  </mesh>)}
  {Array.from({length:36},(_,i)=><mesh key={"stone"+i} position={[(i%2?1:-1)*(6.1+(i%3)*.4),.15,-65+i*1.4]} rotation={[.4,i*1.7,.2]} scale={[.4+(i%4)*.12,.25,.32+(i%3)*.14]}>
   <dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#718078":"#4e625b"} roughness={1} flatShading/>
  </mesh>)}
 </group>;
};

const Fox:React.FC<{sceneFrame:number}> = ({sceneFrame})=>{
 const t=sceneFrame/30;
 const walk=sceneFrame<540?Math.sin(t*7):sceneFrame<810?0.12*Math.sin(t*2):Math.sin(t*7);
 const root=React.useRef<THREE.Group>(null);
 const tail=React.useRef<THREE.Group>(null);
 const head=React.useRef<THREE.Group>(null);
 const legs=React.useRef<THREE.Group[]>([]);
 const bodyMat=useMemo(()=>new THREE.MeshStandardMaterial({color:"#c9682d",roughness:.83}),[]);
 const cream=useMemo(()=>new THREE.MeshStandardMaterial({color:"#f2dfbd",roughness:.9}),[]);
 const black=useMemo(()=>new THREE.MeshStandardMaterial({color:"#302c2c",roughness:.92}),[]);
 const eye=useMemo(()=>new THREE.MeshStandardMaterial({color:"#211814",roughness:.25}),[]);
 const phase=sceneFrame<510?sceneFrame/510:sceneFrame<810?1:1+(sceneFrame-810)/270;
 const x=sceneFrame<510?interpolate(sceneFrame,[0,510],[-1.4,1.4]):sceneFrame<810?1.4:interpolate(sceneFrame,[810,1079],[1.4,3.8]);
 const z=sceneFrame<510?interpolate(sceneFrame,[0,510],[-3,-14]):sceneFrame<810?-14:interpolate(sceneFrame,[810,1079],[-14,-35]);
 const y=.42+Math.abs(walk)*.045;
 React.useLayoutEffect(()=>{
  if(!root.current)return;
  root.current.position.set(x,y,z);
  root.current.rotation.y=sceneFrame<540?.28:sceneFrame<810?-.22:-.38;
  tail.current?.rotation.set(0,0,.22+Math.sin(t*2.7)*.14);
  head.current?.rotation.set(.05*Math.sin(t*1.5),.05*Math.sin(t*2.1),sceneFrame>510&&sceneFrame<810?-.08:0);
  legs.current.forEach((leg,i)=>{
   const phase=t*7+(i===0||i===3?0:Math.PI);
   leg.rotation.x=sceneFrame>510&&sceneFrame<810?-.03:Math.sin(phase)*.5;
  });
 },[sceneFrame,x,y,z,t]);
 const leg=(x0:number,z0:number,i:number)=><group key={i} ref={el=>{if(el)legs.current[i]=el;}} position={[x0,-.17,z0]}>
  <mesh position={[0,-.19,0]} castShadow><capsuleGeometry args={[.105,.48,5,8]}/><primitive object={black} attach="material"/></mesh>
  <mesh position={[0,-.44,.05]} scale={[1.1,.5,1.5]} castShadow><sphereGeometry args={[.12,10,8]}/><primitive object={black} attach="material"/></mesh>
 </group>;
 return <group ref={root} scale={1.22}>
  <mesh position={[0,.3,0]} scale={[.92,.48,.42]} castShadow><sphereGeometry args={[1,20,14]}/><primitive object={bodyMat} attach="material"/></mesh>
  <mesh position={[0,.08,.05]} scale={[.68,.22,.38]}><sphereGeometry args={[1,16,10]}/><primitive object={cream} attach="material"/></mesh>
  <mesh position={[0,.36,-.61]} rotation={[-.1,0,0]} scale={[.38,.35,.5]} castShadow><sphereGeometry args={[1,16,12]}/><primitive object={bodyMat} attach="material"/></mesh>
  <mesh position={[0,.18,-.93]} rotation={[.05,0,0]} scale={[.18,.16,.34]}><coneGeometry args={[.2,.72,12]}/><primitive object={cream} attach="material"/></mesh>
  <group ref={head} position={[0,.58,-.8]}>
   <mesh scale={[.34,.3,.38]} castShadow><sphereGeometry args={[1,18,14]}/><primitive object={bodyMat} attach="material"/></mesh>
   <mesh position={[0,-.12,-.27]} scale={[.17,.12,.32]} rotation={[-.18,0,0]}><coneGeometry args={[.22,.55,12]}/><primitive object={cream} attach="material"/></mesh>
   <mesh position={[0,-.1,-.53]} scale={[.105,.085,.12]}><sphereGeometry args={[1,12,8]}/><primitive object={black} attach="material"/></mesh>
   {[[-.2,.17,-.16],[.2,.17,-.16]].map((p,i)=><group key={i} position={p as [number,number,number]}>
    <mesh rotation={[0,0,i===0?-.2:.2]} scale={[.12,.27,.11]} castShadow><coneGeometry args={[1,1,9]}/><primitive object={bodyMat} attach="material"/></mesh>
    <mesh position={[0,0,-.012]} scale={[.065,.16,.055]}><coneGeometry args={[1,1,8]}/><primitive object={black} attach="material"/></mesh>
    <mesh position={[i===0?-.1:.1,-.01,-.02]} scale={[.04,.045,.035]}><sphereGeometry args={[1,10,8]}/><primitive object={eye} attach="material"/></mesh>
   </group>)}
   {[-1,1].map((s,i)=><mesh key={i} position={[s*.22,.02,-.26]} scale={[.045,.055,.03]}><sphereGeometry args={[1,10,8]}/><primitive object={eye} attach="material"/></mesh>)}
  </group>
  <group ref={tail} position={[0,.38,.66]} rotation={[.28,0,0]}>
   <mesh position={[0,.04,.62]} rotation={[Math.PI/2,0,0]} scale={[.34,.94,.33]} castShadow><capsuleGeometry args={[.32,.88,7,12]}/><primitive object={bodyMat} attach="material"/></mesh>
   <mesh position={[0,.04,1.18]} rotation={[Math.PI/2,0,0]} scale={[.25,.32,.25]}><sphereGeometry args={[1,16,12]}/><primitive object={cream} attach="material"/></mesh>
  </group>
  {leg(-.48,-.22,0)}{leg(.48,-.22,1)}{leg(-.48,.24,2)}{leg(.48,.24,3)}
 </group>;
};

const Motes:React.FC<{frame:number}> = ({frame})=>{
 const rand=useMemo(()=>seeded(321),[]);
 const data=useMemo(()=>Array.from({length:170},()=>({x:(rand()-.5)*30,y:rand()*12,z:-90+rand()*70,s:.012+rand()*.028,p:rand()*10})),[rand]);
 return <group>{data.map((d,i)=><mesh key={i} position={[d.x+Math.sin(frame/45+d.p)*.22,d.y+Math.sin(frame/60+d.p)*.28,d.z]}>
  <sphereGeometry args={[d.s,6,6]}/><meshBasicMaterial color="#f4dca5" transparent opacity={.17+.2*(.5+.5*Math.sin(frame/24+d.p))}/>
 </mesh>)}</group>;
};

const CameraRig:React.FC<{frame:number}> = ({frame})=>{
 const {camera}=useThree();
 const keys=[
  {f:0,p:[10,8,13],look:[0,1,-17]},
  {f:230,p:[4.5,3.1,4],look:[0,1,-8]},
  {f:480,p:[-4.8,2.1,-8],look:[0,1,-15]},
  {f:540,p:[-4.2,2.25,-8.8],look:[1,1,-14]},
  {f:780,p:[4.2,2.4,-9.6],look:[1,1,-14]},
  {f:810,p:[4,3.1,-8],look:[1,1,-14]},
  {f:1079,p:[7,7,-23],look:[0,1,-27]},
 ] as const;
 let a=keys[0]!,b=keys[1]!;
 for(let i=0;i<keys.length-1;i++){if(frame>=keys[i]!.f&&frame<=keys[i+1]!.f){a=keys[i]!;b=keys[i+1]!;break;}}
 const t=smooth(a.f,b.f,frame);
 camera.position.set(...a.p.map((v,i)=>THREE.MathUtils.lerp(v,b.p[i]!,t)) as [number,number,number]);
 camera.lookAt(...a.look.map((v,i)=>THREE.MathUtils.lerp(v,b.look[i]!,t)) as [number,number,number]);
 camera.updateProjectionMatrix();return null;
};

const World:React.FC=()=>{
 const frame=useCurrentFrame();
 return <ThreeCanvas width={1080} height={1920} camera={{position:[10,8,13],fov:48,near:.1,far:180}}>
  <color attach="background" args={["#172b27"]}/>
  <fog attach="fog" args={["#8b9b77",38,115]}/>
  <hemisphereLight args={["#d7e9d8","#364b36",1.65]}/>
  <ambientLight intensity={.48}/>
  <directionalLight position={[-8,14,5]} intensity={3.1} color="#ffe0a6" castShadow/>
  <directionalLight position={[7,7,-16]} intensity={1.25} color="#b4d7d1"/>
  <spotLight position={[-7,12,-14]} angle={.45} penumbra={.8} intensity={65} color="#f8dca6" distance={45}/>
  <pointLight position={[6,5,-36]} intensity={12} color="#8bbec0" distance={28}/>
  <ForestFloor/><ForestTrees/><Understory/><Stream/><Motes frame={frame}/><Fox sceneFrame={frame}/><CameraRig frame={frame}/>
 </ThreeCanvas>;
};

const TitleOverlay:React.FC=()=>{
 const f=useCurrentFrame();
 const opacity=interpolate(f,[0,28,185,225],[0,1,1,0],{extrapolateRight:"clamp"});
 return <div style={{position:"absolute",top:150,left:0,right:0,textAlign:"center",opacity,color:"#fff0d6",fontFamily:"Georgia,serif",textShadow:"0 3px 22px #17231e"}}>
  <div style={{fontSize:25,letterSpacing:8}}>WOODLAND CHRONICLES</div>
  <div style={{fontSize:65,letterSpacing:2,marginTop:16}}>A QUIET MORNING</div>
 </div>;
};

export const FoxWildlifeDocumentary:React.FC=()=>{
 const {durationInFrames}=useVideoConfig();
 return <AbsoluteFill style={{background:"#172b27"}}>
  <World/>
  <TitleOverlay/>
  <WordCaptions words={narrationWords} fps={FOX_FPS} presetId="documentary-ocean"/>
  <AudioSystem
   narration={{src:staticFile("audio/fox-wildlife-narration.wav"),volume:.97,fadeInFrames:10,fadeOutFrames:34}}
   music={{src:staticFile("audio/fox-wildlife-ambient.wav"),volume:.45,fadeInFrames:45,fadeOutFrames:75}}
   speechIntervals={speechIntervals}
   musicDucking={{enabled:true,targetVolume:.2,fadeFrames:16}}
  />
 </AbsoluteFill>;
};
