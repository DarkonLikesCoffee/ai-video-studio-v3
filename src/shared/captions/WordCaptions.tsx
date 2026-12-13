import React from "react";
import {useCurrentFrame} from "remotion";

export type TimedWord = {
  text: string;
  startSeconds: number;
  endSeconds: number;
};

export type WordCaptionStyles = {
  container: React.CSSProperties;
  activeWord: React.CSSProperties;
  inactiveWord: React.CSSProperties;
};

export type WordCaptionsProps = {
  words: readonly TimedWord[];
  fps: number;
  styles: WordCaptionStyles;
  groupSize?: number;
};

export const WordCaptions: React.FC<WordCaptionsProps> = ({
  words,
  fps,
  styles,
  groupSize = 5,
}) => {
  const frame = useCurrentFrame();
  if (words.length === 0) return null;

  const seconds = frame / fps;
  const activeIndex = words.findIndex(
    word => seconds >= word.startSeconds && seconds <= word.endSeconds,
  );
  if (activeIndex < 0) return null;

  const visibleGroupSize = Math.max(1, Math.floor(groupSize));
  const first = Math.floor(activeIndex / visibleGroupSize) * visibleGroupSize;
  const visible = words.slice(first, first + visibleGroupSize);

  return (
    <div style={styles.container}>
      {visible.map((word, index) => {
        const wordIndex = first + index;
        return (
          <span
            key={wordIndex}
            style={wordIndex === activeIndex ? styles.activeWord : styles.inactiveWord}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
