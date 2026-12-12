import React from "react";
import {AbsoluteFill, staticFile, useCurrentFrame} from "remotion";
import {TransitionSeries, linearTiming} from "@remotion/transitions";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {fade} from "@remotion/transitions/fade";
import {BicepsRoutineScene} from "./scenes/BicepsRoutineScene";
import {narrationWords, speechIntervals} from "../../generated/biceps-routine-narration";

export const BICEPS_ROUTINE_FPS = 30;
export const BICEPS_ROUTINE_DURATION = 1170;

const transition = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({durationInFrames: 18})}
  />
);

type TimedWord = {text: string; startSeconds: number; endSeconds: number};

const WordCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const words = narrationWords as readonly TimedWord[];
  if (words.length === 0) return null;

  const seconds = frame / BICEPS_ROUTINE_FPS;
  const activeIndex = words.findIndex(word => seconds >= word.startSeconds && seconds <= word.endSeconds);
  if (activeIndex < 0) return null;
  const first = Math.floor(activeIndex / 5) * 5;
  const visible = words.slice(first, first + 5);

  return (
    <div style={{
      position: "absolute",
      left: 64,
      right: 150,
      bottom: 230,
      minHeight: 104,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: "0.28em",
      padding: "18px 22px",
      borderRadius: 22,
      background: "rgba(4, 12, 16, 0.82)",
      border: "1px solid rgba(201, 255, 95, 0.28)",
      color: "#f6f7f3",
      fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: 37,
      fontWeight: 800,
      lineHeight: 1.18,
      letterSpacing: -0.8,
      textAlign: "center",
      textShadow: "0 2px 12px rgba(0,0,0,.7)",
    }}>
      {visible.map((word, index) => {
        const wordIndex = first + index;
        const active = wordIndex === activeIndex;
        return (
          <span key={wordIndex} style={{color: active ? "#c9ff5f" : "#f6f7f3"}}>
            {word.text}
          </span>
        );
      })}
    </div>
  );
};

export const BicepsRoutine: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: "#081116"}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={138}>
        <BicepsRoutineScene mode="intro" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={420}>
        <BicepsRoutineScene mode="curl" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={420}>
        <BicepsRoutineScene mode="hammer" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={246}>
        <BicepsRoutineScene mode="outro" />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <WordCaptions />
    <AudioSystem
      narration={{
        src: staticFile("audio/biceps-routine-narration.wav"),
        volume: 0.96,
        fadeInFrames: 10,
        fadeOutFrames: 24,
      }}
      speechIntervals={speechIntervals}
    />
  </AbsoluteFill>
);
