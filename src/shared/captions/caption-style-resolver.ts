import type {WordCaptionStyleOverrides, WordCaptionStyles} from "./caption-preset-schema";

export type WordCaptionStyleConfigInput = {
  presetId?: string;
  groupSize?: number;
  styleOverrides?: WordCaptionStyleOverrides;
  customStyles?: WordCaptionStyles;
  /** @deprecated Complete-style compatibility for older compositions. */
  styles?: WordCaptionStyles;
};

export type WordCaptionStyleResolverDependencies = {
  defaultPresetId: string;
  getCaptionPreset: (presetId: string) => {groupSize: number};
  getWordCaptionStyles: (presetId: string) => WordCaptionStyles;
  mergeWordCaptionStyles: (
    base: WordCaptionStyles,
    overrides?: WordCaptionStyleOverrides,
  ) => WordCaptionStyles;
};

export type ResolvedWordCaptionStyleConfig = {
  styles: WordCaptionStyles;
  groupSize: number;
};

const normalizeGroupSize = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value) || value < 1) {
    throw new Error("Caption groupSize must be a finite number greater than or equal to 1.");
  }
  return Math.max(1, Math.floor(value));
};

/**
 * Resolve the visual styles and grouping independently from word timing.
 * customStyles is a fully independent mode: it never looks up a default or named preset.
 */
export const resolveWordCaptionStyleConfig = (
  input: WordCaptionStyleConfigInput,
  dependencies: WordCaptionStyleResolverDependencies,
): ResolvedWordCaptionStyleConfig => {
  const {presetId, groupSize, styleOverrides, customStyles, styles: legacyStyles} = input;

  if (customStyles !== undefined) {
    if (presetId !== undefined || styleOverrides !== undefined || legacyStyles !== undefined) {
      throw new Error(
        "customStyles cannot be combined with presetId, styleOverrides, or the deprecated styles prop.",
      );
    }
    return {
      styles: customStyles,
      groupSize: normalizeGroupSize(groupSize),
    };
  }

  if (styleOverrides !== undefined && legacyStyles !== undefined) {
    throw new Error("Use styleOverrides or the deprecated styles prop, not both.");
  }

  const resolvedPresetId = presetId ?? dependencies.defaultPresetId;
  const preset = dependencies.getCaptionPreset(resolvedPresetId);
  return {
    styles:
      legacyStyles ??
      dependencies.mergeWordCaptionStyles(
        dependencies.getWordCaptionStyles(resolvedPresetId),
        styleOverrides,
      ),
    groupSize: normalizeGroupSize(groupSize ?? preset.groupSize),
  };
};
