import React from "react";
import {AbsoluteFill, staticFile} from "remotion";
import {TransitionSeries, linearTiming} from "@remotion/transitions";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {WordCaptions} from "../../shared/captions/WordCaptions";
import {fade} from "@remotion/transitions/fade";
import {BicepsRoutineScene} from "./scenes/BicepsRoutineScene";
import {narrationWords, speechIntervals} from "../../generated/biceps-routine-narration";

export const BICEPS_ROUTINE_FPS = 30;
export const BICEPS_ROUTINE_DURATION = 960;

const transition = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({durationInFrames: 18})}
  />
);

export const BicepsRoutine: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: "#070e12"}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={105}>
        <BicepsRoutineScene mode="intro" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={360}>
        <BicepsRoutineScene mode="curl" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={360}>
        <BicepsRoutineScene mode="hammer" />
      </TransitionSeries.Sequence>
      {transition()}
      <TransitionSeries.Sequence durationInFrames={189}>
        <BicepsRoutineScene mode="outro" />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <WordCaptions
      words={narrationWords}
      fps={BICEPS_ROUTINE_FPS}
      presetId="fitness-lime"
    />
    <AudioSystem
      narration={{
        src: staticFile("audio/biceps-routine-narration.wav"),
        volume: 0.96,
        fadeInFrames: 10,
        fadeOutFrames: 28,
      }}
      music={{
        src: staticFile("audio/biceps-routine-bed.wav"),
        volume: 0.28,
        fadeInFrames: 24,
        fadeOutFrames: 48,
      }}
      speechIntervals={speechIntervals}
      musicDucking={{enabled: true, targetVolume: 0.16, fadeFrames: 12}}
    />
  </AbsoluteFill>
);
