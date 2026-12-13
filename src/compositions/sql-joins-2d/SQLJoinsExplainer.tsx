import React from "react";
import {AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {narrationWords, speechIntervals} from "../../generated/sql-joins-explainer-narration";

export const SQL_JOINS_FPS = 30;
export const SQL_JOINS_DURATION = 960;

const C = {
  bg: "#091522",
  panel: "#14283B",
  paper: "#F3F7F9",
  cyan: "#56DED1",
  amber: "#FFCC75",
  coral: "#FF8277",
} as const;

const SCENES = [
  {id: "hook", from: 0, duration: 120, tag: "01 / THE IDEA", title: "Connect two tables", subtitle: "A JOIN matches rows through a shared key."},
  {id: "key", from: 120, duration: 150, tag: "02 / THE SHARED KEY", title: "Follow the student ID", subtitle: "students.id links to grades.student_id."},
  {id: "inner", from: 270, duration: 210, tag: "03 / INNER JOIN", title: "Keep matches only", subtitle: "Rows without a match disappear from the result."},
  {id: "left", from: 480, duration: 210, tag: "04 / LEFT JOIN", title: "Keep every left row", subtitle: "Unmatched rows stay — their missing values become NULL."},
  {id: "recap", from: 690, duration: 270, tag: "05 / THE RECAP", title: "Choose the join by your question", subtitle: "Matches only, or every row from the left table?"},
] as const;

type SceneId = typeof SCENES[number]["id"];
type Scene = typeof SCENES[number];
type TimedWord = {text: string; startSeconds: number; endSeconds: number};

const clamp = {extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const};
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
const smooth = (t: number) => t * t * (3 - 2 * t);
const activeScene = (f: number): Scene => [...SCENES].reverse().find(s => f >= s.from) ?? SCENES[0]!;
const txt = (x: number, y: number, value: string, size: number, color: string = C.paper, weight: number = 650, anchor: "start" | "middle" | "end" = "start") =>
  <text x={x} y={y} fill={color} fontSize={size} fontWeight={weight} textAnchor={anchor} fontFamily="Inter, Arial, sans-serif" style={{fontVariantNumeric: "tabular-nums"}}>{value}</text>;

const Backdrop: React.FC<{frame: number}> = ({frame}) => (
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: "absolute", inset: 0}}>
    <defs>
      <linearGradient id="sql-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#10283B"/>
        <stop offset="48%" stopColor={C.bg}/>
        <stop offset="100%" stopColor="#07111C"/>
      </linearGradient>
      <radialGradient id="sql-glow">
        <stop offset="0%" stopColor={C.cyan} stopOpacity=".17"/>
        <stop offset="100%" stopColor={C.cyan} stopOpacity="0"/>
      </radialGradient>
      <pattern id="sql-grid" width="72" height="72" patternUnits="userSpaceOnUse">
        <path d="M72 0H0V72" fill="none" stroke={C.paper} strokeOpacity=".045" strokeWidth="1"/>
      </pattern>
      <filter id="sql-blur"><feGaussianBlur stdDeviation="30"/></filter>
    </defs>
    <rect width="1080" height="1920" fill="url(#sql-bg)"/>
    <rect width="1080" height="1920" fill="url(#sql-grid)"/>
    <circle cx={220 + Math.sin(frame * .009) * 55} cy={530 + Math.cos(frame * .012) * 32} r="410" fill="url(#sql-glow)" filter="url(#sql-blur)"/>
    <circle cx={870 - frame * .045} cy={1370 + Math.sin(frame * .007) * 52} r="460" fill="url(#sql-glow)" opacity=".7" filter="url(#sql-blur)"/>
    <path d={"M-80 " + (300 + frame * .12) + " C260 " + (230 + frame * .12) + " 700 " + (460 + frame * .12) + " 1160 " + (340 + frame * .12)} fill="none" stroke={C.cyan} strokeOpacity=".08" strokeWidth="3"/>
    <path d={"M-80 " + (1490 - frame * .07) + " C270 " + (1360 - frame * .07) + " 720 " + (1600 - frame * .07) + " 1160 " + (1450 - frame * .07)} fill="none" stroke={C.coral} strokeOpacity=".07" strokeWidth="3"/>
    {Array.from({length: 34}, (_, i) => {
      const x = (i * 197 + frame * (.12 + (i % 4) * .035)) % 1080;
      const y = (i * 113 + Math.sin(frame * .014 + i) * 24 + 1920) % 1920;
      return <circle key={i} cx={x} cy={y} r={i % 6 === 0 ? 3 : 1.5} fill={i % 2 ? C.cyan : C.paper} opacity=".2"/>;
    })}
    <rect x="0" y="0" width="1080" height="10" fill={C.cyan} opacity=".55"/>
  </svg>
);

type TableKind = "students" | "grades";
const TableCard: React.FC<{kind: TableKind; x: number; frame: number; scene: SceneId}> = ({kind, x, frame, scene}) => {
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - (kind === "students" ? 6 : 16), fps, config: {damping: 20, stiffness: 90, mass: .9}});
  const opacity = (1 - ease(frame, 724, 770)) * ease(frame, 0, 22);
  const offset = interpolate(enter, [0, 1], [kind === "students" ? -58 : 58, 0]);
  const students = [
    {id: "01", value: "Nora", match: true},
    {id: "02", value: "Omar", match: false},
    {id: "03", value: "Lina", match: true},
  ];
  const grades = [
    {id: "01", value: "7.5", match: true},
    {id: "03", value: "8.0", match: true},
    {id: "04", value: "6.5", match: false},
  ];
  const rows = kind === "students" ? students : grades;
  const title = kind === "students" ? "students" : "grades";
  const subtitle = kind === "students" ? "3 STUDENTS" : "3 GRADE RECORDS";
  const colA = kind === "students" ? "id" : "student_id";
  const colB = kind === "students" ? "name" : "grade";
  const xA = x + 34;
  const xB = x + 158;
  return (
    <g opacity={opacity} transform={"translate(" + offset + " 0)"}>
      <rect x={x} y="436" width="460" height="405" rx="26" fill="#0C1C2B" stroke="#426177" strokeWidth="2"/>
      <rect x={x} y="436" width="460" height="76" rx="26" fill="#1B3549"/>
      <path d={"M" + x + " 485 H" + (x + 460)} stroke="#426177" strokeWidth="2"/>
      <circle cx={x + 36} cy="474" r="9" fill={kind === "students" ? C.cyan : C.amber}/>
      {txt(x + 62, 483, title, 28, C.paper, 800)}
      {txt(x + 425, 480, subtitle, 12, "#9CB1C0", 750, "end")}
      {txt(xA, 553, colA, 17, "#9CB1C0", 750)}
      {txt(xB, 553, colB, 17, "#9CB1C0", 750)}
      {rows.map((row, i) => {
        const y = 572 + i * 86;
        const matching = row.match;
        const dim = (scene === "inner" && !matching) || (scene === "left" && kind === "grades" && !matching);
        const active = scene === "key" || scene === "inner" || scene === "left";
        const rowOpacity = dim ? .3 : 1;
        const stroke = active && matching ? (kind === "students" ? C.cyan : C.amber) : "#31495B";
        return (
          <g key={row.id} opacity={rowOpacity}>
            <rect x={x + 20} y={y} width="420" height="72" rx="13" fill={active && matching ? (kind === "students" ? "#153D43" : "#453923") : "#14293A"} stroke={stroke} strokeOpacity={active && matching ? ".9" : ".5"} strokeWidth={active && matching ? 2 : 1}/>
            {txt(xA, y + 46, row.id, 23, active && matching ? C.cyan : C.paper, 750)}
            {txt(xB, y + 46, row.value, 23, active && matching ? (kind === "students" ? C.cyan : C.amber) : C.paper, 700)}
            {active && matching ? <circle cx={x + 414} cy={y + 36} r="5" fill={kind === "students" ? C.cyan : C.amber}/> : null}
          </g>
        );
      })}
      <rect x={x + 20} y="821" width="420" height="4" rx="2" fill={kind === "students" ? C.cyan : C.amber} opacity=".65"/>
    </g>
  );
};

const JoinLinks: React.FC<{frame: number}> = ({frame}) => {
  const p = smooth(ease(frame, 150, 238));
  const opacity = ease(frame, 150, 175) * (1 - ease(frame, 325, 360));
  const links = [
    {d: "M510 608 C536 608 547 608 570 608", x: 510 + 60 * p, y: 608},
    {d: "M510 780 C535 780 546 694 570 694", x: 510 + 60 * p, y: 780 - 86 * p},
  ];
  return (
    <g opacity={opacity}>
      {links.map((link, i) => <g key={i}>
        <path d={link.d} fill="none" stroke={i === 0 ? C.cyan : C.amber} strokeWidth="5" strokeLinecap="round" strokeDasharray="8 8" opacity=".8"/>
        <circle cx={link.x} cy={link.y} r="9" fill={i === 0 ? C.cyan : C.amber} stroke={C.paper} strokeWidth="3"/>
      </g>)}
      <rect x="238" y="865" width="604" height="92" rx="22" fill="#102638" stroke="#4F7186" strokeWidth="2"/>
      {txt(540, 901, "MATCH ON THE SHARED KEY", 14, "#A9BDCA", 800, "middle")}
      {txt(540, 937, "students.id  =  grades.student_id", 24, C.cyan, 800, "middle")}
    </g>
  );
};

type ResultMode = "inner" | "left";
const ResultTable: React.FC<{mode: ResultMode; frame: number}> = ({mode, frame}) => {
  const {fps} = useVideoConfig();
  const start = mode === "inner" ? 292 : 502;
  const end = mode === "inner" ? 510 : 730;
  const enter = spring({frame: frame - start, fps, config: {damping: 18, stiffness: 95, mass: .85}});
  const opacity = ease(frame, start, start + 24) * (1 - ease(frame, end - 18, end + 16));
  const rows = mode === "inner"
    ? [{id: "01", name: "Nora", grade: "7.5", note: "MATCH"}, {id: "03", name: "Lina", grade: "8.0", note: "MATCH"}]
    : [{id: "01", name: "Nora", grade: "7.5", note: "MATCH"}, {id: "02", name: "Omar", grade: "NULL", note: "NO MATCH"}, {id: "03", name: "Lina", grade: "8.0", note: "MATCH"}];
  const yShift = interpolate(enter, [0, 1], [34, 0]);
  const title = mode === "inner" ? "INNER JOIN RESULT" : "LEFT JOIN RESULT";
  const badge = mode === "inner" ? "2 MATCHED ROWS" : "3 LEFT ROWS KEPT";
  const badgeColor = mode === "inner" ? C.cyan : C.amber;
  return (
    <g opacity={opacity} transform={"translate(0 " + yShift + ")"}>
      <rect x="70" y="1030" width="940" height="485" rx="30" fill="#0C1D2D" stroke={badgeColor} strokeOpacity=".7" strokeWidth="2"/>
      <rect x="70" y="1030" width="940" height="84" rx="30" fill="#1B3549"/>
      {txt(112, 1083, title, 25, C.paper, 850)}
      <rect x="730" y="1052" width="236" height="43" rx="18" fill={badgeColor} fillOpacity=".15" stroke={badgeColor} strokeWidth="1.5"/>
      {txt(848, 1080, badge, 14, badgeColor, 850, "middle")}
      {txt(130, 1167, "student_id", 16, "#9CB1C0", 800)}
      {txt(390, 1167, "student", 16, "#9CB1C0", 800)}
      {txt(710, 1167, "grade", 16, "#9CB1C0", 800)}
      {rows.map((row, i) => {
        const y = 1190 + i * 90;
        const missing = row.grade === "NULL";
        const rowEnter = spring({frame: frame - (start + 18 + i * 14), fps, config: {damping: 18, stiffness: 120, mass: .65}});
        const rowY = interpolate(rowEnter, [0, 1], [24, 0]);
        const rowOpacity = interpolate(rowEnter, [0, 1], [0, 1]);
        return (
          <g key={row.id} opacity={rowOpacity * (missing ? .95 : 1)} transform={"translate(0 " + rowY + ")"}>
            <rect x="102" y={y} width="876" height="72" rx="14" fill={missing ? "#302A25" : "#142D3B"} stroke={missing ? C.amber : badgeColor} strokeOpacity=".65" strokeWidth="1.5"/>
            {txt(132, y + 46, row.id, 24, C.paper, 750)}
            {txt(390, y + 46, row.name, 24, C.paper, 750)}
            {txt(710, y + 46, row.grade, 24, missing ? C.amber : badgeColor, 850)}
            {txt(940, y + 44, row.note, 12, missing ? C.amber : "#9CB1C0", 800, "end")}
          </g>
        );
      })}
    </g>
  );
};

const Recap: React.FC<{frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - 710, fps, config: {damping: 20, stiffness: 82, mass: .9}});
  const opacity = ease(frame, 710, 752);
  const y = interpolate(enter, [0, 1], [54, 0]);
  return (
    <g opacity={opacity} transform={"translate(0 " + y + ")"}>
      <rect x="62" y="438" width="956" height="660" rx="30" fill="#0D2030" stroke="#5B788C" strokeWidth="2"/>
      <rect x="62" y="438" width="956" height="78" rx="30" fill="#1B3549"/>
      {txt(104, 489, "THE SQL PATTERN", 20, C.cyan, 850)}
      <rect x="100" y="558" width="880" height="430" rx="22" fill="#07131F" stroke="#314C60" strokeWidth="2"/>
      {txt(150, 650, "SELECT s.name, g.grade", 30, C.paper, 700)}
      {txt(150, 724, "FROM students s", 30, C.paper, 700)}
      {txt(150, 798, "INNER JOIN grades g", 30, C.cyan, 850)}
      {txt(150, 872, "ON g.student_id = s.id;", 30, C.amber, 850)}
      {txt(150, 946, "-- use LEFT JOIN to keep every student", 20, "#A8BCCB", 600)}
      <rect x="68" y="1150" width="458" height="318" rx="28" fill="#10323A" stroke={C.cyan} strokeWidth="2"/>
      {txt(108, 1222, "INNER JOIN", 28, C.cyan, 850)}
      {txt(108, 1300, "Matches only", 32, C.paper, 750)}
      {txt(108, 1370, "Rows with no partner are dropped.", 20, "#B4C4CF", 600)}
      <rect x="554" y="1150" width="458" height="318" rx="28" fill="#382F22" stroke={C.amber} strokeWidth="2"/>
      {txt(594, 1222, "LEFT JOIN", 28, C.amber, 850)}
      {txt(594, 1300, "Keep all left rows", 32, C.paper, 750)}
      {txt(594, 1370, "Missing matches become NULL.", 20, "#D0C2A8", 600)}
      <circle cx={920 - (frame * .85) % 880} cy="1560" r="4" fill={C.cyan} opacity=".45"/>
    </g>
  );
};

const SceneArtwork: React.FC<{frame: number; scene: Scene}> = ({frame, scene}) => {
  const {fps} = useVideoConfig();
  const head = spring({frame: frame - scene.from, fps, config: {damping: 19, stiffness: 105, mass: .8}});
  const titleY = interpolate(head, [0, 1], [26, 0]);
  const tilt = interpolate(frame, [0, SQL_JOINS_DURATION], [-.3, .3], clamp);
  const tableFade = 1 - ease(frame, 718, 758);
  const keyMode = scene.id === "key";
  const dataMode = scene.id === "inner" || scene.id === "left";
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: "absolute", inset: 0}}>
      <defs>
        <linearGradient id="sql-card-head" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1B3549"/>
          <stop offset="100%" stopColor="#203F50"/>
        </linearGradient>
        <filter id="sql-shadow"><feDropShadow dx="0" dy="15" stdDeviation="18" floodColor="#000000" floodOpacity=".28"/></filter>
      </defs>
      <g transform={"translate(" + (Math.sin(frame * .013) * 3) + " 0) rotate(" + tilt + " 540 960)"}>
        {txt(64, 82, "DATABASE BASICS  /  01", 16, C.cyan, 850)}
        <g transform={"translate(0 " + titleY + ")"}>
          {txt(64, 176, scene.tag, 16, C.amber, 850)}
          {txt(64, 245, scene.title, 48, C.paper, 850)}
          {txt(64, 294, scene.subtitle, 22, "#AEC0CC", 550)}
        </g>
        <g filter="url(#sql-shadow)" opacity={tableFade}>
          <TableCard kind="students" x={50} frame={frame} scene={scene.id}/>
          <TableCard kind="grades" x={570} frame={frame} scene={scene.id}/>
        </g>
        {keyMode || dataMode ? <JoinLinks frame={frame}/> : null}
        {dataMode ? <ResultTable mode="inner" frame={frame}/> : null}
        {scene.id === "left" ? <ResultTable mode="left" frame={frame}/> : null}
        {scene.id === "recap" ? <Recap frame={frame}/> : null}
        <g opacity={.35 + .12 * Math.sin(frame * .08)}>
          <rect x="64" y="350" width="952" height="4" rx="2" fill="#39556A"/>
          <rect x="64" y="350" width={952 * (frame / SQL_JOINS_DURATION)} height="4" rx="2" fill={C.cyan}/>
        </g>
      </g>
      <g>
        <rect x="64" y="1815" width="952" height="3" rx="2" fill="#3B5265"/>
        <rect x="64" y="1815" width={952 * (frame / SQL_JOINS_DURATION)} height="3" rx="2" fill={C.cyan}/>
        {txt(64, 1856, "SQL JOINS  /  INNER vs LEFT", 14, "#9CB1C0", 800)}
        {txt(1016, 1856, String(Math.ceil(frame / SQL_JOINS_FPS)) + "s  /  32s", 14, C.paper, 700, "end")}
      </g>
    </svg>
  );
};

const WordCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const words = narrationWords as readonly TimedWord[];
  if (words.length === 0) return null;
  const seconds = frame / SQL_JOINS_FPS;
  const activeIndex = words.findIndex(word => seconds >= word.startSeconds && seconds <= word.endSeconds);
  if (activeIndex < 0) return null;
  const first = Math.floor(activeIndex / 5) * 5;
  const visible = words.slice(first, first + 5);
  return (
    <div style={{
      position: "absolute", left: 50, right: 50, bottom: 104, minHeight: 100,
      display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap",
      gap: "0.28em", padding: "18px 22px", borderRadius: 22,
      background: "rgba(4, 12, 19, .9)", border: "1px solid rgba(86, 222, 209, .38)",
      color: C.paper, fontFamily: "Inter, Arial, sans-serif", fontSize: 31,
      fontWeight: 850, lineHeight: 1.15, letterSpacing: -.5, textAlign: "center",
      textShadow: "0 2px 12px rgba(0,0,0,.7)",
    }}>
      {visible.map((word, index) => {
        const wordIndex = first + index;
        return <span key={wordIndex} style={{color: wordIndex === activeIndex ? C.cyan : C.paper}}>{word.text}</span>;
      })}
    </div>
  );
};

export const SQLJoinsExplainer: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = activeScene(frame);
  const camera = spring({frame, fps: SQL_JOINS_FPS, config: {damping: 24, stiffness: 42, mass: 1.1}});
  const scale = interpolate(camera, [0, 1], [1.015, 1]);
  return (
    <AbsoluteFill style={{background: C.bg, overflow: "hidden", fontFamily: "Inter, Arial, sans-serif"}}>
      <Backdrop frame={frame}/>
      <div style={{position: "absolute", inset: 0, transform: "scale(" + scale + ")", transformOrigin: "50% 50%"}}>
        <SceneArtwork frame={frame} scene={scene}/>
      </div>
      <WordCaptions/>
      <AudioSystem
        narration={{src: staticFile("audio/sql-joins-explainer-narration.wav"), volume: .98, fadeInFrames: 10, fadeOutFrames: 30}}
        speechIntervals={speechIntervals}
      />
    </AbsoluteFill>
  );
};
