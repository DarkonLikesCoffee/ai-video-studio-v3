import React from "react";
import {AbsoluteFill, staticFile} from "remotion";
import {TransitionSeries, linearTiming} from "@remotion/transitions";
import {fade} from "@remotion/transitions/fade";
import {AudioSystem} from "../../shared/audio/AudioSystem";
import {WordCaptions} from "../../shared/captions/WordCaptions";
import {narrationWords, speechIntervals} from "../../generated/narration-alignment";
import {ValleyLiftOff, SideDrift, CloudRise} from "./Scenes";

export const DAWN_BALLOON_FPS = 30;

export const DawnBalloon:React.FC=()=>{
  const hasNarration = narrationWords.length > 0;
  return <AbsoluteFill style={{background:"#8296ac"}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={210}>
        <ValleyLiftOff/>
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({durationInFrames:18})}
      />
      <TransitionSeries.Sequence durationInFrames={210}>
        <SideDrift/>
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({durationInFrames:18})}
      />
      <TransitionSeries.Sequence durationInFrames={216}>
        <CloudRise/>
      </TransitionSeries.Sequence>
    </TransitionSeries>
    {hasNarration ? (
      <WordCaptions
        words={narrationWords}
        fps={DAWN_BALLOON_FPS}
        presetId="minimal-white"
      />
    ) : null}
    <AudioSystem
      {...(hasNarration ? {narration: {
        src: staticFile("audio/narration.wav"),
        volume: 1,
        fadeInFrames: 6,
        fadeOutFrames: 15,
      }} : {})}
      music={{
        src: staticFile("audio/ambient.wav"),
        volume: 1,
        fadeInFrames: 30,
        fadeOutFrames: 60,
      }}
      speechIntervals={speechIntervals}
      musicDucking={{enabled: hasNarration, targetVolume: 0.25, fadeFrames: 9}}
    />
  </AbsoluteFill>;
};
