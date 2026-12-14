import React from "react";
import {AbsoluteFill} from "remotion";
import {WordCaptions, type TimedWord} from "../../shared/captions/WordCaptions";

export const CAPTION_TEST_FPS = 30;
export const CAPTION_TEST_DURATION = 360;

// Deliberate timing gaps make it easy to verify that captions clear during silence.
const captionLines = [
  {start: 0.5, text: "This is a caption test"},
  {start: 2.7, text: "The active word turns yellow while the other words stay white"},
  {start: 6.2, text: "Captions disappear during silence and return with speech"},
  {start: 9.5, text: "That is the end"},
];

const narrationWords: TimedWord[] = captionLines.flatMap(({start, text}) =>
  text.split(" ").map((word, index) => ({
    text: word,
    startSeconds: start + index * 0.36,
    endSeconds: start + index * 0.36 + 0.31,
  })),
);

export const CaptionTest: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: "#000000"}}>
    <WordCaptions
      words={narrationWords}
      fps={CAPTION_TEST_FPS}
      presetId="tiktok-karaoke"
    />
  </AbsoluteFill>
);
