import React from "react";
import {AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {WordCaptions, type TimedWord} from "../../shared/captions/WordCaptions";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {WhaleTopDown, OrcaIllustration} from "./style-test/SpermWhaleStyleTest";
import {narrationWords, speechIntervals} from "../../generated/sperm-whale-explainer-narration";

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)};

const Chip:React.FC<{x:number;y:number;label:string;frame:number;delay?:number;width?:number;small?:string}> = ({x,y,label,frame,delay=0,width=270,small})=>{
 const p=smooth((frame-delay)/14);
 return <g opacity={p} transform={"translate("+x+" "+(y+(1-p)*28)+") scale("+(0.94+p*.06)+")"}>
  <rect width={width} height={small?112:88} rx="24" fill="#061a34" stroke="#75d2dc" strokeWidth="2.5" strokeOpacity=".86"/>
  <text x={width/2} y={small?52:57} fill="#e1fbfa" fontSize="42" fontWeight="800" textAnchor="middle">{label}</text>
  {small?<text x={width/2} y="86" fill="#a8dce1" fontSize="21" fontWeight="600" textAnchor="middle">{small}</text>:null}
 </g>;
};

type AnimalMotion={x:number;y:number;s:number;r?:number;frame:number;delay?:number};
const WhaleProfile:React.FC<AnimalMotion> = ({x,y,s,r=0,frame,delay=0})=>{
 const sway=Math.sin((frame+delay)/34)*9;
 const tailBeat=Math.sin((frame+delay)/10)*13;
 return <g transform={"translate("+x+" "+(y+sway)+") rotate("+r+") scale("+s+")"}>
  <path d="M32 31 C45 8 93 9 143 16 C196 24 235 39 280 51 C374 75 465 78 548 68 C580 64 607 56 632 48 L645 58 C631 69 616 78 597 85 C541 105 482 121 411 133 C326 149 241 143 170 128 C112 115 63 94 39 75 C25 62 23 43 32 31Z" fill="#6c8797" stroke="#c1d0d5" strokeWidth="3"/>
  <path d="M34 32 C50 13 96 14 145 21 C191 28 227 42 264 53 C209 47 157 50 106 45 C76 43 50 41 34 47Z" fill="#a8bbc3" opacity=".28"/>
  <path d="M46 83 C103 105 163 119 229 125 C318 134 420 125 498 102 C425 144 319 157 218 143 C137 132 75 111 46 83Z" fill="#304e63" opacity=".45"/>
  <path d="M52 91 Q133 112 233 116 Q278 118 318 111" fill="none" stroke="#c6d6d9" strokeWidth="3" opacity=".5"/>
  <path d="M76 25 Q130 17 180 33 Q216 44 247 59 Q189 55 146 48 Q102 43 76 48Z" fill="#829aa7" opacity=".42"/>
  <path d="M212 54 Q233 63 253 77" fill="none" stroke="#405b6e" strokeWidth="3" opacity=".7"/>
  <circle cx="244" cy="72" r="5.5" fill="#0b2338"/>
  <circle cx="245" cy="70.5" r="1.8" fill="#d5e5e6"/>
  <path d="M65 24 Q76 18 89 21" fill="none" stroke="#d3e1e3" strokeWidth="3" strokeLinecap="round" opacity=".65"/>
  <path d="M296 106 Q313 115 337 145 Q314 142 288 121Z" fill="#526f82" stroke="#9fb4be" strokeWidth="2"/>
  <path d="M475 75 Q487 58 510 61 L500 83Z" fill="#587589" opacity=".9"/>
  <g transform={"rotate("+tailBeat+" 628 66)"}>
   <path d="M617 62 C640 53 660 36 684 29 C680 51 666 64 646 70 C665 79 677 91 681 111 C655 102 640 86 617 73Z" fill="#607b8d" stroke="#b8cbd1" strokeWidth="3"/>
   <path d="M643 69 Q662 65 681 53 M643 73 Q663 83 677 98" fill="none" stroke="#344f64" strokeWidth="2.5" opacity=".7"/>
  </g>
  <g fill="none" stroke="#d2e0e1" strokeWidth="2" opacity=".24">
   <path d="M362 83 Q380 92 397 89"/><path d="M410 93 Q430 101 447 97"/><path d="M456 93 Q471 98 484 94"/>
  </g>
 </g>;
};

const OrcaProfile:React.FC<AnimalMotion> = ({x,y,s,r=0,frame,delay=0})=>{
 const tailBeat=Math.sin((frame+delay)/8)*16;
 const glide=Math.sin((frame+delay)/27)*6;
 return <g transform={"translate("+x+" "+(y+glide)+") rotate("+r+") scale("+s+")"}>
  <path d="M20 47 C34 20 86 11 133 20 C171 27 206 39 247 37 L277 20 L291 30 L278 51 L296 78 L267 70 C246 89 214 100 173 101 C123 103 67 91 39 74 C22 64 13 55 20 47Z" fill="#101d2a" stroke="#7894a2" strokeWidth="3"/>
  <path d="M115 23 Q133 -8 151 3 Q155 22 147 40 L125 42Z" fill="#101d2a" stroke="#7894a2" strokeWidth="2.5"/>
  <path d="M56 59 Q112 73 179 78 Q220 80 255 66 Q231 98 176 98 Q103 96 56 73Z" fill="#e1e9e9"/>
  <path d="M48 38 Q66 27 83 39 Q85 53 70 60 Q48 57 42 49Z" fill="#e5eeee"/>
  <path d="M94 72 Q116 75 124 96 Q105 95 87 82Z" fill="#dbe6e7"/>
  <path d="M271 46 Q286 44 294 37" stroke="#829ba7" strokeWidth="3" fill="none"/>
  <circle cx="53" cy="47" r="3.3" fill="#d8e6e7"/>
  <g transform={"rotate("+tailBeat+" 274 51)"}>
   <path d="M268 51 Q288 36 307 27 Q304 45 285 55 Q302 65 307 85 Q286 76 268 57Z" fill="#101d2a" stroke="#7894a2" strokeWidth="2.4"/>
  </g>
 </g>;
};

const Whale:React.FC<AnimalMotion> = ({x,y,s,r=0,frame,delay=0})=>{
 const drift=Math.sin((frame+delay)/23)*5;
 return <g transform={"translate("+x+" "+(y+drift)+") rotate("+r+") scale("+s+")"}>
  <WhaleTopDown x={0} y={0} scale={1}/>
 </g>;
};

const Brain:React.FC<{x:number;y:number;frame:number}> = ({x,y,frame})=>(
 <g transform={"translate("+x+" "+y+") scale("+(1+Math.sin(frame/12)*.025)+")"}>
  <path d="M0 50 C-38 12 -12 -24 20 -12 C40 -44 82 -22 76 8 C112 18 105 60 78 68 C80 102 37 108 20 82 C-14 103 -42 78 -30 54Z" fill="#e4b7a9" stroke="#f3d4c8" strokeWidth="5"/>
  <path d="M20 -8 Q4 16 24 31 Q5 48 24 79 M51 -10 Q37 12 57 29 Q42 49 64 66" fill="none" stroke="#9e6870" strokeWidth="5" strokeLinecap="round"/>
 </g>
);

const Fish:React.FC<{x:number;y:number;frame:number;delay:number}> = ({x,y,frame,delay})=>{
 const p=Math.max(0,frame-delay);
 return <g transform={"translate("+(x-Math.min(210,p*2.7)+Math.sin(p/13)*9)+" "+(y+Math.cos(p/16)*18)+")"} opacity=".9">
  <path d="M-36 0 Q0 -25 36 0 Q0 25 -36 0Z" fill="#9bd4d8"/><path d="M-34 0 L-58 -18 L-56 18Z" fill="#72afb9"/><circle cx="22" cy="-4" r="3" fill="#102b43"/>
 </g>;
};

const SceneLabel:React.FC<{eyebrow:string;title:string;frame:number}> = ({eyebrow,title,frame})=>{
 const p=smooth(frame/18);
 return <g opacity={p}>
  <text x="72" y="1530" fill="#83d5dc" fontSize="24" fontWeight="800" letterSpacing="5">{eyebrow}</text>
  <text x="72" y="1605" fill="#effbfa" fontSize="51" fontWeight="900" letterSpacing="-1">{title}</text>
 </g>;
};

const SceneVisual:React.FC<{scene:number;local:number;frame:number;duration:number}> = ({scene,local,frame,duration})=>{
 const p=smooth(local/Math.max(1,duration));
 const wave=Math.sin(frame/31)*1;
 if(scene===0) return <g>
  <g opacity=".32"><ellipse cx="530" cy="760" rx="480" ry="260" fill="none" stroke="#9adce0" strokeWidth="3"/><ellipse cx="530" cy="760" rx="390" ry="210" fill="none" stroke="#9adce0" strokeWidth="2" strokeDasharray="8 20"/></g>
  <WhaleProfile x={75+p*185} y={650} s={1.16} frame={frame}/>
  <OrcaProfile x={620-p*65} y={390} s={.78} r={8+wave*2} frame={frame} delay={12}/>
  <OrcaProfile x={40+p*160} y={1110} s={.68} r={-4} frame={frame} delay={40}/>
  <OrcaProfile x={780-p*35} y={1110} s={.62} r={178} frame={frame} delay={63}/>
  <SceneLabel eyebrow="THE OCEAN'S TOP PREDATOR" title="A WHALE EVEN ORCAS RESPECT" frame={local}/>
 </g>;
 if(scene===1) return <g>
  <WhaleProfile x={130} y={435+Math.sin(frame/40)*7} s={1.18} frame={frame}/>
  <path d="M150 700 H930 M150 678 V722 M930 678 V722" stroke="#9ee1e2" strokeWidth="3" fill="none" opacity=".82"/>
  {Array.from({length:9},(_,i)=><path key={i} d={"M"+(150+i*97.5)+" 688 V712"} stroke="#9ee1e2" strokeWidth="2" opacity=".65"/>)}
  <text x="540" y="760" fill="#b9e8e8" fontSize="28" fontWeight="700" textAnchor="middle" letterSpacing="3">UP TO 18 METRES LONG</text>
  <OrcaProfile x={355+Math.sin(frame/29)*14} y={1010} s={.78} frame={frame} delay={18}/>
  <text x="540" y="1200" fill="#a8c6cf" fontSize="26" textAnchor="middle" letterSpacing="3">A HUMAN-SIZED COMPARISON OF SCALE</text>
  <Chip x={75} y={1270} label="~45 tonnes" frame={local} delay={12} width={330}/>
  <Chip x={675} y={1270} label="ADULT MALE" frame={local} delay={25} width={330}/>
  <SceneLabel eyebrow="BUILT ON A DIFFERENT SCALE" title="AN OCEAN GIANT" frame={local}/>
 </g>;
 if(scene===2) return <g>
  <circle cx="540" cy="870" r="350" fill="none" stroke="#75d2dc" strokeWidth="3" strokeDasharray="10 18" opacity=".45"/>
  <circle cx="540" cy="870" r="210" fill="#7bc9d0" opacity=".045"/>
  {Array.from({length:8},(_,i)=>{
   const a=i*Math.PI/4+frame*.003;
   const x=540+Math.cos(a)*285;
   const y=870+Math.sin(a)*285;
   const rotation=a*180/Math.PI-90+Math.sin(frame/18+i)*2;
   return <g key={i}>
    <path d={"M"+(540+Math.cos(a)*350)+" "+(870+Math.sin(a)*350)+" Q"+(540+Math.cos(a)*385)+" "+(870+Math.sin(a)*385)+" "+(540+Math.cos(a)*410)+" "+(870+Math.sin(a)*410)} stroke="#bce9e9" strokeWidth="4" fill="none" opacity={.28+.12*Math.sin(frame/13+i)}/>
    <Whale x={x} y={y} s={1.58} r={rotation} frame={frame} delay={i*5}/>
   </g>;
  })}
  <circle cx="540" cy="870" r="100" fill="#8bcbd0" opacity=".07" stroke="#d4eeee" strokeWidth="2" strokeOpacity=".4"/>
  <text x="540" y="858" textAnchor="middle" fontSize="25" letterSpacing="3" fill="#c6e8e8" fontWeight="800">HEADS</text>
  <text x="540" y="895" textAnchor="middle" fontSize="25" letterSpacing="3" fill="#c6e8e8" fontWeight="800">INWARD</text>
  <OrcaProfile x={40+Math.sin(frame/25)*25} y={495} s={.65} r={-18} frame={frame}/>
  <OrcaProfile x={760+Math.sin(frame/30)*20} y={1120} s={.65} r={172} frame={frame} delay={20}/>
  <SceneLabel eyebrow="THE MARGUERITE" title="A WALL OF TAILS" frame={local}/>
 </g>;
 if(scene===3) return <g>
  <WhaleProfile x={120+Math.sin(frame/45)*18} y={650} s={1.02} frame={frame}/>
  <path d="M340 730 Q520 640 700 650" stroke="#a8dfe2" strokeWidth="3" fill="none" strokeDasharray="7 12" opacity=".65"/>
  <circle cx="770" cy="645" r="140" fill="#a6dce0" opacity=".06" stroke="#8bd3d9" strokeWidth="3" strokeOpacity=".62"/>
  <Brain x={740} y={590} frame={frame}/>
  <Chip x={650} y={840} label="UP TO 9 kg" frame={local} delay={12} width={290}/>
  <WhaleProfile x={210} y={1120} s={.55} frame={frame} delay={20}/>
  <WhaleProfile x={490} y={1160} s={.49} frame={frame} delay={34}/>
  <WhaleProfile x={675} y={1080} s={.44} frame={frame} delay={48}/>
  <path d="M180 1040 Q520 970 830 1025" stroke="#82cad2" strokeWidth="3" fill="none" strokeDasharray="5 16" opacity=".5"/>
  <SceneLabel eyebrow="THE LARGEST BRAIN OF ANY ANIMAL" title="A POD BUILT ON TRUST" frame={local}/>
 </g>;
 if(scene===4) return <g>
  <WhaleProfile x={315} y={705} s={1.02} frame={frame}/>
  <path d="M320 770 Q190 610 55 590 Q170 770 55 940 Q205 910 320 790Z" fill="#7bd3dc" opacity=".09"/>
  {Array.from({length:4},(_,i)=><path key={i} d={"M310 "+(620-i*36)+" Q"+(185-i*30)+" 770 "+(42-i*10)+" "+(770+i*36)} fill="none" stroke="#91dfe2" strokeWidth="4" opacity={.75-i*.13} strokeLinecap="round"/>)}
  {Array.from({length:7},(_,i)=><Fish key={i} x={105+i*46} y={610+(i%3)*115} frame={frame} delay={i*6}/>)}
  <g transform={"translate(115 "+(1120+Math.sin(frame/19)*18)+") rotate(-18)"}>
   <path d="M0 0 Q85 -75 155 0 Q85 76 0 0Z" fill="#a5a1bc" stroke="#d0d5e7" strokeWidth="4"/>
   <path d="M4 0 L-42 -34 L-39 30Z" fill="#777d9d"/>
   {Array.from({length:4},(_,i)=><path key={i} d={"M"+(25+i*24)+" "+(-10+i*4)+" Q"+(18+i*24)+" "+(20+i*3)+" "+(25+i*24)+" "+(36+i*3)} stroke="#d6d8e6" strokeWidth="2" fill="none"/>)}
  </g>
  <Chip x={690} y={1240} label="~230 dB" frame={local} delay={12} width={320} small="underwater · re 1 μPa"/>
  <SceneLabel eyebrow="A SOUND LIKE NO OTHER" title="SONAR THROUGH THE DARK" frame={local}/>
 </g>;
 if(scene===5) {
  const depth=Math.round(2000*smooth(local/Math.max(1,duration-1)));
  const dark=smooth(local/Math.max(1,duration-1));
  return <g>
   <rect width="1080" height="1920" fill="#001126" opacity={dark*.34}/>
   <ellipse cx="520" cy="460" rx="490" ry="330" fill="#72c8d3" opacity={.15*(1-dark)}/>
   <Whale x={450+Math.sin(frame/25)*16} y={350+dark*630} s={3.0} r={180} frame={frame}/>
   {Array.from({length:18},(_,i)=>{
    const bx=330+(i*79)%400;
    const by=(1480-(frame*1.1+i*101)%1200);
    return <circle key={i} cx={bx} cy={by} r={3+(i%3)*2} fill="none" stroke="#9edee1" strokeWidth="2" opacity={.2+.22*(1-dark)}/>;
   })}
   <path d="M920 410 V1350" stroke="#74d2db" strokeWidth="3" opacity=".55"/>
   {Array.from({length:6},(_,i)=><g key={i}><path d={"M900 "+(430+i*175)+" H940"} stroke="#9bdde0" strokeWidth="3" opacity=".65"/><text x="870" y={439+i*175} fill="#a7dfe2" fontSize="20" textAnchor="end">{i*400} m</text></g>)}
   <circle cx="920" cy={430+depth/2000*920} r="18" fill="#d6fbf7" stroke="#61c5d0" strokeWidth="5"/>
   <Chip x={650} y={1160} label={depth.toLocaleString("en-US")+" m"} frame={local} delay={10} width={300} small="DEPTH BELOW SURFACE"/>
   <SceneLabel eyebrow="INTO THE DEEP" title="BUILT FOR THE DARK" frame={local}/>
  </g>;
 }
 return <g>
  <circle cx="540" cy="900" r="435" fill="none" stroke="#7ed6dc" strokeWidth="3" strokeDasharray="9 16" opacity=".42"/>
  <WhaleProfile x={200} y={760} s={.99} frame={frame}/>
  <WhaleProfile x={330} y={555} s={.48} frame={frame} delay={20}/>
  <WhaleProfile x={450} y={1080} s={.43} frame={frame} delay={40}/>
  <OrcaProfile x={-10+smooth(local/Math.max(1,duration))*80} y={420} s={.77} r={25} frame={frame} delay={12}/>
  <OrcaProfile x={790-smooth(local/Math.max(1,duration))*65} y={490} s={.72} r={155} frame={frame} delay={25}/>
  <OrcaProfile x={-5+smooth(local/Math.max(1,duration))*70} y={1250} s={.72} r={-18} frame={frame} delay={37}/>
  <OrcaProfile x={790-smooth(local/Math.max(1,duration))*60} y={1325} s={.70} r={195} frame={frame} delay={49}/>
  <path d="M120 520 Q540 270 950 570 M110 1190 Q540 1510 970 1170" stroke="#9cdee1" strokeWidth="3" fill="none" strokeDasharray="8 18" opacity=".45"/>
  <text x="540" y="390" fill="#bde9e9" fontSize="24" textAnchor="middle" letterSpacing="4" fontWeight="800">A COORDINATED PACK</text>
  <SceneLabel eyebrow="POWER IN NUMBERS" title="A PACK TO TAKE ON A GIANT" frame={local}/>
 </g>;
};

export const SpermWhaleExplainer:React.FC=()=>{
 const frame=useCurrentFrame();
 const {fps}=useVideoConfig();
 const durationSeconds=(narrationWords[narrationWords.length-1]?.endSeconds??58)+1.4;
 const durationFrames=Math.ceil(durationSeconds*fps);
 const phase=frame/durationFrames;
 const cuts=[0,.135,.255,.425,.555,.695,.835,1];
 const scene=Math.max(0,Math.min(6,cuts.findIndex((v,i)=>i<cuts.length-1&&phase>=v&&(cuts[i+1]??1)>phase)));
 const start=(cuts[scene]??0)*durationFrames;
 const local=frame-start;
 const sceneDuration=Math.max(1,((cuts[scene+1]??1)-(cuts[scene]??0))*durationFrames);
 const transitionFrames=18;
 const blend=scene>0&&local<transitionFrames?smooth(local/transitionFrames):1;
 const previousSceneDuration=scene>0?((cuts[scene]??0)-(cuts[scene-1]??0))*durationFrames:0;
 const previousLocal=previousSceneDuration-transitionFrames+local;
 const finalFade=smooth((durationFrames-frame)/32);
 const dark=smooth((phase-.68)/.25);
 return <AbsoluteFill style={{background:"#061a35"}}>
  <svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{position:"absolute",inset:0}}>
   <defs>
    <linearGradient id="ocean-bg" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#0d3d69"/><stop offset=".48" stopColor="#082b53"/><stop offset="1" stopColor="#03152f"/></linearGradient>
    <radialGradient id="ocean-glow"><stop stopColor="#70c8d1" stopOpacity=".25"/><stop offset="1" stopColor="#70c8d1" stopOpacity="0"/></radialGradient>
    <linearGradient id="deep-water" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#00172d" stopOpacity="0"/><stop offset="1" stopColor="#000916" stopOpacity=".8"/></linearGradient>
   </defs>
   <rect width="1080" height="1920" fill="url(#ocean-bg)"/>
   <ellipse cx={550+Math.sin(frame/150)*70} cy="310" rx="760" ry="540" fill="url(#ocean-glow)"/>
   {Array.from({length:8},(_,i)=><path key={i} d={"M"+(i*170-80)+" -100 L"+(i*170+100)+" 2020"} stroke="#8bd0d9" strokeWidth={65+(i%3)*22} opacity={.032+.012*Math.sin(frame/42+i)}/>)}
   {Array.from({length:34},(_,i)=>{
    const x=(i*173+frame*(i%2?.12:-.07))%1080;
    const y=(i*257-frame*(.2+i%4*.04))%1920;
    return <circle key={i} cx={x} cy={y<0?y+1920:y} r={i%3===0?3:1.6} fill="#c6eff0" opacity=".24"/>;
   })}
   {Array.from({length:5},(_,i)=><path key={i} d={"M"+(70+i*235)+" "+(340+i%2*180)+" q 90 -45 180 0 t 180 0"} fill="none" stroke="#9cdae0" strokeWidth="3" opacity={.06+.02*Math.sin(frame/37+i)}/>)}
   <rect width="1080" height="1920" fill="url(#deep-water)" opacity={dark}/>
   {scene>0&&local<transitionFrames?<g opacity={(1-blend)*finalFade}><SceneVisual scene={scene-1} local={previousLocal} frame={frame} duration={previousSceneDuration}/></g>:null}
   <g opacity={blend*finalFade}><SceneVisual scene={scene} local={local} frame={frame} duration={sceneDuration}/></g>
  </svg>
  <WordCaptions words={narrationWords as readonly TimedWord[]} fps={fps} groupSize={4} styles={{
   container:{position:"absolute",top:72,left:56,right:56,minHeight:112,display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:"0.3em",padding:"16px 24px",borderRadius:24,background:"rgba(3,14,30,.86)",border:"1px solid rgba(135,218,224,.34)",color:"#aebfc8",fontFamily:"Arial,Helvetica,sans-serif",fontSize:34,fontWeight:750,lineHeight:1.18,letterSpacing:-.2,textAlign:"center",textShadow:"0 2px 12px rgba(0,0,0,.7)"},
   activeWord:{color:"#ffffff",fontWeight:900},inactiveWord:{color:"#a8bdc8"}
  }}/>
  <AudioSystem narration={{src:staticFile("audio/sperm-whale-explainer-narration.wav"),volume:1,fadeInFrames:10,fadeOutFrames:38}}
   music={{src:staticFile("audio/sperm-whale-underwater-bed.wav"),volume:.26,fadeInFrames:55,fadeOutFrames:80}}
   speechIntervals={speechIntervals} musicDucking={{enabled:true,targetVolume:.10,fadeFrames:20}}/>
 </AbsoluteFill>;
};
export const SPERM_WHALE_FPS=30;
export const SPERM_WHALE_DURATION=Math.ceil(((narrationWords[narrationWords.length-1]?.endSeconds??58)+1.4)*SPERM_WHALE_FPS);
