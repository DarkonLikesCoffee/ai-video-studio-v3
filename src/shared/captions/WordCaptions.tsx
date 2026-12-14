import React from "react";
import {useCurrentFrame} from "remotion";
import {
  DEFAULT_CAPTION_PRESET_ID,
  getCaptionPreset,
  getWordCaptionStyles,
  type CaptionPresetId,
} from "./caption-presets";
import type {TimedWord} from "./caption-timing";
import {
  mergeWordCaptionStyles,
  type WordCaptionStyleOverrides,
  type WordCaptionStyles,
} from "./caption-preset-schema";
import {getActiveWordIndex} from "./caption-timing";
import {resolveWordCaptionStyleConfig} from "./caption-style-resolver";

export type {TimedWord} from "./caption-timing";
export type {WordCaptionStyles, WordCaptionStyleOverrides} from "./caption-preset-schema";
export type {CaptionPresetId} from "./caption-presets";

type WordCaptionsBaseProps = {
  words: readonly TimedWord[];
  fps: number;
};

/** Use a shared preset, optionally with composition-local CSS overrides. */
export type PresetWordCaptionsProps = WordCaptionsBaseProps & {
  presetId?: CaptionPresetId;
  groupSize?: number;
  styleOverrides?: WordCaptionStyleOverrides;
  customStyles?: never;
  /**
   * @deprecated Use presetId and styleOverrides instead.
   * Kept temporarily for source compatibility with older review branches.
   */
  styles?: WordCaptionStyles;
};

/** Supply every visual style directly, without resolving a caption preset. */
export type CustomWordCaptionsProps = WordCaptionsBaseProps & {
  customStyles: WordCaptionStyles;
  groupSize: number;
  presetId?: never;
  styleOverrides?: never;
  styles?: never;
};

export type WordCaptionsProps = PresetWordCaptionsProps | CustomWordCaptionsProps;

export const WordCaptions: React.FC<WordCaptionsProps> = (props) => {
  const frame = useCurrentFrame();
  const {styles, groupSize} = resolveWordCaptionStyleConfig(props, {
    defaultPresetId: DEFAULT_CAPTION_PRESET_ID,
    getCaptionPreset,
    getWordCaptionStyles,
    mergeWordCaptionStyles,
  });
  const activeIndex = getActiveWordIndex(props.words, frame / props.fps);
  if (activeIndex < 0) return null;

  const first = Math.floor(activeIndex / groupSize) * groupSize;
  const visible = props.words.slice(first, first + groupSize);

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
