import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";

export const spermWhalePath = "M 34 3 C 31 5 29 10 29 17 L 29 29 C 30 43 36 60 43 76 L 22 95 L 42 94 L 50 87 L 58 94 L 78 95 L 57 76 C 64 60 70 43 71 29 L 71 17 C 71 10 69 5 66 3 C 59 -1 41 -1 34 3 Z";
export const orcaPath = "M 50 0 C 64 9 68 26 65 43 C 63 57 59 68 54 80 L 77 99 L 60 98 L 50 90 L 40 98 L 23 99 L 46 80 C 41 68 37 57 35 43 C 32 26 36 9 50 0 Z";

type AnimalProps = {x:number;y:number;scale:number;rotation?:number;opacity?:number};
export const WhaleTopDown: React.FC<AnimalProps> = ({x,y,scale,rotation=0,opacity=1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`} opacity={opacity}>
    <path d={spermWhalePath} fill="#657f91" stroke="#9bb3bf" strokeWidth="1.5"/>
    <path d="M37 18 Q50 8 63 18 L61 42 Q50 51 39 42 Z" fill="#829aa7" opacity=".58"/>
    <path d="M41 56 Q50 61 59 56 L56 76 Q50 82 44 76 Z" fill="#334d60" opacity=".58"/>
    <path d="M44 16 Q50 13 56 16" stroke="#c3d3d9" strokeWidth="2" fill="none" opacity=".6"/>
    <path d="M50 4 C55 9 56 13 53 18" stroke="#d4e0e2" strokeWidth="1.2" fill="none" opacity=".5"/>
    <circle cx="50" cy="24" r="2" fill="#102b3c"/>
    <path d="M42 67 Q50 72 58 67" stroke="#a8bac2" strokeWidth="1.2" fill="none" opacity=".5"/>
  </g>
);
export const OrcaIllustration: React.FC<AnimalProps> = ({x,y,scale,rotation=0,opacity=1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`} opacity={opacity}>
    <path d={orcaPath} fill="#111e2c" stroke="#668294" strokeWidth="1.8"/>
    <path d="M50 12 C57 25 58 46 53 65 L50 84 L47 65 C42 46 43 25 50 12Z" fill="#e1e9e9"/>
    <path d="M35 41 Q22 48 30 58 Q38 58 43 51Z" fill="#e5eeee"/>
    <path d="M65 41 Q78 48 70 58 Q62 58 57 51Z" fill="#e5eeee"/>
    <path d="M44 14 Q50 8 56 14 L54 25 Q50 29 46 25Z" fill="#182b38"/>
    <path d="M50 3 L56 14 L50 12 L44 14Z" fill="#080f18"/>
  </g>
);
export const LightField: React.FC<{frame:number}> = ({frame}) => (
  <>
    <defs>
      <linearGradient id="ocean" x1="0" x2="0.85" y1="0" y2="1">
        <stop offset="0" stopColor="#0d3d69"/><stop offset=".48" stopColor="#082b53"/><stop offset="1" stopColor="#03152f"/>
      </linearGradient>
      <radialGradient id="glow"><stop stopColor="#70c8d1" stopOpacity=".23"/><stop offset="1" stopColor="#70c8d1" stopOpacity="0"/></radialGradient>
      <linearGradient id="whaleShade" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#b5c8cf"/><stop offset=".45" stopColor="#708999"/><stop offset="1" stopColor="#304e64"/></linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#ocean)"/>
    <ellipse cx="550" cy="310" rx="760" ry="540" fill="url(#glow)"/>
    {Array.from({length:9},(_,i)=><path key={i} d={`M ${i*170-80} -100 L ${i*170+100} 2020`} stroke="#8bd0d9" strokeWidth={65+(i%3)*22} opacity={.035+.012*Math.sin(frame/42+i)} />)}
    {Array.from({length:28},(_,i)=>{
      const x=(i*173+frame*(i%2?0.12:-0.07))%1080;
      const y=(i*257-frame*(0.2+i%4*.04))%1920;
      return <circle key={i} cx={x} cy={y<0?y+1920:y} r={i%3===0?3:1.6} fill="#c6eff0" opacity=".28"/>;
    })}
    {Array.from({length:5},(_,i)=><path key={i} d={`M ${80+i*230} ${420+i%2*200} q 90 -45 180 0 t 180 0`} fill="none" stroke="#9cdae0" strokeWidth="3" opacity=".09"/>)}
  </>
);
const Chip:React.FC<{x:number;y:number;label:string}> = ({x,y,label}) => (
 <g transform={`translate(${x} ${y})`}><rect x="0" y="0" width="230" height="82" rx="22" fill="#061a34" stroke="#65c7d4" strokeOpacity=".7" strokeWidth="2"/><text x="115" y="53" fontSize="39" textAnchor="middle" fill="#d9f9f8" fontWeight="800">{label}</text></g>
);

export const SpermWhaleStylePanel:React.FC<{mode:"whale"|"orca"|"marguerite"}> = ({mode}) => {
 const frame=useCurrentFrame();
 const breathe=Math.sin(frame/16)*2;
 return (
  <AbsoluteFill style={{background:"#061a35"}}>
   <svg viewBox="0 0 1080 1920" width="100%" height="100%">
    <LightField frame={frame}/>
    {mode==="whale" ? <>
      <g transform={`translate(330 ${290+breathe}) rotate(-8 210 590)`}>
       <path d={spermWhalePath} transform="translate(0 0) scale(4.2 9.5)" fill="url(#whaleShade)" stroke="#b3c8d0" strokeWidth="2"/>
       <path d="M130 200 Q210 140 290 200 L276 440 Q210 510 144 440Z" fill="#9eb3bd" opacity=".25"/>
       <path d="M177 610 Q210 650 243 610" stroke="#c6d9dc" strokeWidth="4" fill="none" opacity=".45"/>
       <circle cx="193" cy="246" r="8" fill="#10283c"/>
       <g fill="#cde3e5" opacity=".35">{Array.from({length:14},(_,i)=><circle key={i} cx={155+(i*37)%120} cy={310+(i*71)%340} r={2+(i%3)}/>)}</g>
      </g>
      <Chip x={70} y={1350} label="18 m"/>
      <Chip x={780} y={1450} label="~50 tons"/>
      <text x="540" y="1660" fill="#d7eff2" fontSize="28" fontWeight="700" textAnchor="middle" letterSpacing="4">SPERM WHALE · TOP-DOWN</text>
    </>:null}
    {mode==="orca" ? <>
      <g transform="translate(310 300) scale(4.5 9.5)"><OrcaIllustration x={0} y={0} scale={1}/></g>
      <g transform="translate(450 940) rotate(24 225 450) scale(4.2 9)"><OrcaIllustration x={0} y={0} scale={1}/></g>
      <text x="540" y="1650" fill="#d7eff2" fontSize="30" textAnchor="middle" letterSpacing="4" fontWeight="700">ORCA · TOP-DOWN</text>
    </>:null}
    {mode==="marguerite" ? <>
      <g transform="translate(540 920)">
       {Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4+frame*.001;
        const x=Math.cos(a)*210,y=Math.sin(a)*210;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${i*45-90})`}><g transform="translate(-60 -120) scale(1.2 1.65)"><path d={spermWhalePath} fill="url(#whaleShade)" stroke="#c0d0d6" strokeWidth="2"/><path d="M36 22 Q50 10 64 22 L60 42 Q50 53 40 42Z" fill="#a9bdc4" opacity=".3"/></g></g>;
       })}
       <circle r="78" fill="#a2d9dc" opacity=".05"/><circle r="260" fill="none" stroke="#7ed6dc" strokeOpacity=".32" strokeWidth="3" strokeDasharray="9 16"/>
      </g>
      <g opacity=".9"><OrcaIllustration x={70} y={620} scale={1.7} rotation={72}/><OrcaIllustration x={840} y={1130} scale={1.55} rotation={-112}/><OrcaIllustration x={780} y={370} scale={1.3} rotation={146}/></g>
      <text x="540" y="1480" fill="#d7eff2" fontSize="34" textAnchor="middle" letterSpacing="3" fontWeight="700">THE MARGUERITE</text>
      <text x="540" y="1540" fill="#8bbecb" fontSize="23" textAnchor="middle">HEADS IN · TAILS OUT</text>
    </>:null}
   </svg>
  </AbsoluteFill>
 );
};

/** One Remotion composition: three stills at frames 0, 30 and 60. */
export const SpermWhaleStyleTest:React.FC = () => {
 const frame=useCurrentFrame();
 const mode=frame < 30 ? "whale" : frame < 60 ? "orca" : "marguerite";
 return <SpermWhaleStylePanel mode={mode}/>;
};
