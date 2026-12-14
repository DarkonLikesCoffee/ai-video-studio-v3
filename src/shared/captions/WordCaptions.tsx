import React from "react";
import {useCurrentFrame} from "remotion";
import {
  DEFAULT_CAPTION_PRESET_ID,
  getCaptionPreset,
  getWordCaptionStyles,
  type CaptionPresetId,
} from "./caption-presets";
import type {TimedWord} from "./caption-timing";
import type {WordCaptionStyles} from "./caption-preset-schema";
import {getActiveWordIndex} from "./caption-timing";

export type {TimedWord} from "./caption-timing";
export type {WordCaptionStyles} from "./caption-preset-schema";
export type {CaptionPresetId} from "./caption-presets";

export type WordCaptionsProps = {
  words: readonly TimedWord[];
  fps: number;
  presetId?: CaptionPresetId;
  groupSize?: number;
  /**
   * @deprecated Use presetId and the shared caption preset library instead.
   * Kept temporarily so older review branches remain source-compatible.
   */
  styles?: WordCaptionStyles;
};

export const WordCaptions: React.FC<WordCaptionsProps> = ({
  words,
  fps,
  presetId = DEFAULT_CAPTION_PRESET_ID,
  groupSize,
  styles,
}) => {
  const frame = useCurrentFrame();
  const preset = getCaptionPreset(presetId);
  const activeIndex = getActiveWordIndex(words, frame / fps);
  if (activeIndex < 0) return null;

  const visibleGroupSize = Math.max(1, Math.floor(groupSize ?? preset.groupSize));
  const first = Math.floor(activeIndex / visibleGroupSize) * visibleGroupSize;
  const visible = words.slice(first, first + visibleGroupSize);
  const resolvedStyles = styles ?? getWordCaptionStyles(presetId);

  return (
    <div style={resolvedStyles.container}>
      {visible.map((word, index) => {
        const wordIndex = first + index;
        return (
          <span
            key={wordIndex}
            style={wordIndex === activeIndex ? resolvedStyles.activeWord : resolvedStyles.inactiveWord}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
