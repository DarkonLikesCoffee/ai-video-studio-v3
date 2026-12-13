import React from "react";
import {AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {WordCaptions, type TimedWord} from "../../shared/captions/WordCaptions";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {WhaleTopDown, OrcaIllustration} from "./style-test/SpermWhaleStyleTest";
import {narrationWords, speechIntervals} from "../../generated/sperm-whale-explainer-narration";

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)};
const Chip:React.FC<{x:number;y:number;label:string;frame:number;delay?:number}> = ({x,y,label,frame,delay=0})=>{
 const p=smooth((frame-delay)/12);
 return <g opacity={p} transform={`translate(${x} ${y+(1-p)*34}) scale(${0.92+p*.08})`}>
  <rect width="270" height="88" rx="24" fill="#061a34" stroke="#75d2dc" strokeWidth="2.5" strokeOpacity=".8"/>
  <text x="135" y="58" fill="#e1fbfa" fontSize="42" fontWeight="800" textAnchor="middle">{label}</text>
 </g>;
};
const Orca:React.FC<{x:number;y:number;s:number;r:number;f:number;delay?:number}> = ({x,y,s,r,f,delay=0})=>{
 const drift=Math.sin((f+delay)/24)*16;
 return <g transform={`translate(${x+drift} ${y}) rotate(${r+Math.sin((f+delay)/42)*3}) scale(${s})`}>
  <OrcaIllustration x={0} y={0} scale={1}/>
 </g>;
};
const Whale:React.FC<{x:number;y:number;s:number;r:number;f:number;delay?:number}> = ({x,y,s,r,f,delay=0})=>{
 const drift=Math.sin((f+delay)/30)*12;
 return <g transform={`translate(${x+drift} ${y}) rotate(${r}) scale(${s})`}>
  <WhaleTopDown x={0} y={0} scale={1}/>
 </g>;
};
const Brain:React.FC<{x:number;y:number;f:number}> = ({x,y,f})=>(
 <g transform={`translate(${x} ${y}) scale(${1+Math.sin(f/12)*.025})`}>
  <path d="M0 50 C-38 12 -12 -24 20 -12 C40 -44 82 -22 76 8 C112 18 105 60 78 68 C80 102 37 108 20 82 C-14 103 -42 78 -30 54Z" fill="#e4b7a9" stroke="#f3d4c8" strokeWidth="5"/>
  <path d="M20 -8 Q4 16 24 31 Q5 48 24 79 M51 -10 Q37 12 57 29 Q42 49 64 66" fill="none" stroke="#9e6870" strokeWidth="5" strokeLinecap="round"/>
 </g>
);
const Fish:React.FC<{x:number;y:number;f:number;delay:number}> = ({x,y,f,delay})=>{
 const p=Math.max(0,f-delay);
 return <g transform={`translate(${x+Math.sin(p/13)*40} ${y+Math.cos(p/16)*18}) scale(.9)`} opacity={.8}>
  <path d="M-36 0 Q0 -25 36 0 Q0 25 -36 0Z" fill="#9bd4d8"/><path d="M-34 0 L-58 -18 L-56 18Z" fill="#72afb9"/><circle cx="22" cy="-4" r="3" fill="#102b43"/>
 </g>;
};
const SceneLabel:React.FC<{eyebrow:string;title:string;frame:number}> = ({eyebrow,title,frame})=>{
 const p=smooth(frame/16);
 return <g opacity={p}>
  <text x="72" y="1540" fill="#83d5dc" fontSize="24" fontWeight="800" letterSpacing="5">{eyebrow}</text>
  <text x="72" y="1610" fill="#effbfa" fontSize="49" fontWeight="900" letterSpacing="-1">{title}</text>
 </g>;
};

export const SpermWhaleExplainer:React.FC=()=>{
 const frame=useCurrentFrame();
 const {fps}=useVideoConfig();
 const durationSeconds=(narrationWords[narrationWords.length-1]?.endSeconds??55)+1.4;
 const durationFrames=Math.ceil(durationSeconds*fps);
 const phase=frame/durationFrames;
 const cuts=[0,.135,.255,.425,.555,.695,.835,1];
 const scene=Math.max(0,Math.min(6,cuts.findIndex((v,i)=>i<cuts.length-1&&phase>=v&&phase<(cuts[i+1]??1))));
 const sceneStart=cuts[scene]??0;
 const sceneEnd=cuts[scene+1]??1;
 const start=sceneStart*durationFrames;
 const local=frame-start;
 const fadeIn=smooth(local/14);
 const fadeOut=smooth((sceneEnd*durationFrames-frame)/14);
 const alpha=Math.min(fadeIn,fadeOut);
 const dark=smooth((phase-.68)/.25);
 const whaleX=interpolate(local,[0,80,170],[610,520,450],{extrapolateRight:"clamp"});
 const sceneArt=()=>{
  if(scene===0) return <g opacity={alpha}>
   <Orca x={-70} y={360} s={2.25} r={8} f={frame} delay={0}/>
   <Orca x={560} y={210} s={2.05} r={-12} f={frame} delay={30}/>
   <Orca x={760} y={700} s={1.85} r={18} f={frame} delay={55}/>
   <g transform={`translate(${whaleX} 850) rotate(-8) scale(5.1 8.5)`}><path d="M 34 3 C 31 5 29 10 29 17 L 29 29 C 30 43 36 60 43 76 L 22 95 L 42 94 L 50 87 L 58 94 L 78 95 L 57 76 C 64 60 70 43 71 29 L 71 17 C 71 10 69 5 66 3 C 59 -1 41 -1 34 3 Z" fill="#657f91" stroke="#b3c8d0" strokeWidth="1.8"/></g>
   <SceneLabel eyebrow="THE OCEAN'S TOP PREDATOR" title="ONE ANIMAL STANDS APART" frame={local}/>
  </g>;
  if(scene===1) return <g opacity={alpha}>
   <Whale x={280} y={220} s={5.3} r={-4} f={frame}/>
   <Orca x={730} y={850} s={1.8} r={12} f={frame}/>
   <Chip x={70} y={1210} label="18 m" frame={local} delay={8}/>
   <Chip x={730} y={1320} label="~50 tons" frame={local} delay={22}/>
   <SceneLabel eyebrow="BUILT ON A DIFFERENT SCALE" title="A GIANT OF THE OCEAN" frame={local}/>
  </g>;
  if(scene===2) return <g opacity={alpha}>
   <Whale x={390} y={230} s={4.5} r={-12} f={frame}/>
   <g transform={`translate(540 920)`}>
    {Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+frame*.0015;return <g key={i} transform={`translate(${Math.cos(a)*235} ${Math.sin(a)*235}) rotate(${i*45-90})`}><g transform="translate(-60 -120) scale(1.35 1.85)"><path d="M 34 3 C 31 5 29 10 29 17 L 29 29 C 30 43 36 60 43 76 L 22 95 L 42 94 L 50 87 L 58 94 L 78 95 L 57 76 C 64 60 70 43 71 29 L 71 17 C 71 10 69 5 66 3 C 59 -1 41 -1 34 3 Z" fill="#657f91" stroke="#b3c8d0" strokeWidth="2"/></g></g>})}
    <circle r="320" fill="none" stroke="#75d2dc" strokeWidth="3" strokeDasharray="10 18" opacity=".65"/>
   </g>
   <Orca x={50} y={420} s={1.35} r={72} f={frame}/><Orca x={800} y={1200} s={1.4} r={-100} f={frame} delay={25}/>
   <SceneLabel eyebrow="THE MARGUERITE" title="HEADS IN. TAILS OUT." frame={local}/>
  </g>;
  if(scene===3) return <g opacity={alpha}>
   <Whale x={350} y={250} s={4.5} r={-8} f={frame}/>
   <Brain x={640} y={620} f={frame}/>
   <path d="M620 720 Q780 840 740 1040" stroke="#9adce0" strokeWidth="4" fill="none" strokeDasharray="8 12" opacity=".8"/>
   <Whale x={160+Math.sin(frame/18)*24} y={1180} s={1.3} r={-12} f={frame}/>
   <Whale x={480} y={1240} s={1.3} r={8} f={frame} delay={12}/>
   <Whale x={760-Math.sin(frame/18)*24} y={1180} s={1.3} r={15} f={frame} delay={24}/>
   <SceneLabel eyebrow="THE LARGEST BRAIN ON EARTH" title="A POD THAT WORKS TOGETHER" frame={local}/>
  </g>;
  if(scene===4) return <g opacity={alpha}>
   <Whale x={330} y={260} s={4.5} r={-8} f={frame}/>
   {Array.from({length:5},(_,i)=><circle key={i} cx="540" cy="610" r={90+i*105+((frame*2)%105)} fill="none" stroke="#9adce0" strokeWidth="5" opacity={Math.max(0,.52-i*.08-((frame*2)%105)/180)}/>)}
   {Array.from({length:7},(_,i)=><Fish key={i} x={150+i*125} y={1000+(i%2)*100} f={frame} delay={i*3}/>)}
   <g transform={`translate(780 1260) rotate(-15)`}><path d="M0 0 Q90 -80 150 0 Q90 80 0 0Z" fill="#a5a1bc" stroke="#d0d5e7" strokeWidth="4"/><path d="M0 0 L-45 -30 L-42 28Z" fill="#777d9d"/></g>
   <Chip x={720} y={1390} label="230 dB" frame={local} delay={15}/>
   <SceneLabel eyebrow="A SOUND LIKE NO OTHER" title="CLICKS ECHO THROUGH WATER" frame={local}/>
  </g>;
  if(scene===5) return <g opacity={alpha}>
   <Whale x={420} y={200+local*.45} s={4.3} r={-5} f={frame}/>
   <rect x="0" y={Math.min(1500,local*1.1)} width="1080" height="420" fill="#010a1c" opacity={dark*.85}/>
   <Chip x={70} y={1290} label="2,000 m" frame={local} delay={12}/>
   <Chip x={710} y={1400} label="1 hour+" frame={local} delay={25}/>
   <SceneLabel eyebrow="INTO THE DEEP" title="A REMARKABLE DIVE" frame={local}/>
  </g>;
  return <g opacity={alpha}>
   <Whale x={250} y={360} s={2.6} r={-10} f={frame}/>
   <Whale x={510} y={260} s={2.3} r={8} f={frame} delay={20}/>
   <Whale x={700} y={500} s={2.1} r={-18} f={frame} delay={35}/>
   <Orca x={-30} y={1120} s={1.65} r={72} f={frame}/>
   <Orca x={790} y={1230} s={1.6} r={-90} f={frame} delay={20}/>
   <SceneLabel eyebrow="POWER IN NUMBERS" title="THE OCEAN'S GIANTS" frame={local}/>
  </g>;
 };
 return <AbsoluteFill style={{background:"#061a35"}}>
  <svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{position:"absolute",inset:0}}>
   <defs>
    <linearGradient id="ocean-bg" x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#0d3d69"/><stop offset=".5" stopColor="#082b53"/><stop offset="1" stopColor="#03152f"/></linearGradient>
    <radialGradient id="ocean-glow"><stop stopColor="#70c8d1" stopOpacity=".25"/><stop offset="1" stopColor="#70c8d1" stopOpacity="0"/></radialGradient>
   </defs>
   <rect width="1080" height="1920" fill="url(#ocean-bg)"/>
   <ellipse cx="550" cy="310" rx="760" ry="540" fill="url(#ocean-glow)"/>
   {Array.from({length:9},(_,i)=><path key={i} d={`M ${i*170-80} -100 L ${i*170+100} 2020`} stroke="#8bd0d9" strokeWidth={65+(i%3)*22} opacity={.035+.012*Math.sin(frame/42+i)}/>)}
   {Array.from({length:34},(_,i)=>{const x=(i*173+frame*(i%2?.12:-.07))%1080;const y=(i*257-frame*(.2+i%4*.04))%1920;return <circle key={i} cx={x} cy={y<0?y+1920:y} r={i%3===0?3:1.6} fill="#c6eff0" opacity=".25"/>;})}
   <rect width="1080" height="1920" fill="#00091c" opacity={dark*.5}/>
   {sceneArt()}
  </svg>
  <WordCaptions words={narrationWords as readonly TimedWord[]} fps={fps} groupSize={5} styles={{
   container:{position:"absolute",top:112,left:54,right:54,minHeight:116,display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:"0.25em",padding:"18px 22px",borderRadius:24,background:"rgba(3,14,30,.78)",border:"1px solid rgba(135,218,224,.28)",color:"#aebfc8",fontFamily:"Arial,Helvetica,sans-serif",fontSize:35,fontWeight:750,lineHeight:1.16,letterSpacing:-.5,textAlign:"center",textShadow:"0 2px 12px rgba(0,0,0,.7)"},
   activeWord:{color:"#ffffff",fontWeight:900},inactiveWord:{color:"#9eb1bf"}
  }}/>
  <AudioSystem narration={{src:staticFile("audio/sperm-whale-explainer-narration.wav"),volume:.98,fadeInFrames:10,fadeOutFrames:35}}
   music={{src:staticFile("audio/sperm-whale-underwater-bed.wav"),volume:.32,fadeInFrames:45,fadeOutFrames:65}}
   speechIntervals={speechIntervals} musicDucking={{enabled:true,targetVolume:.12,fadeFrames:16}}/>
 </AbsoluteFill>;
};
export const SPERM_WHALE_FPS=30;
export const SPERM_WHALE_DURATION=Math.ceil(((narrationWords[narrationWords.length-1]?.endSeconds??55)+1.4)*SPERM_WHALE_FPS);
