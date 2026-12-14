import type {CSSProperties} from "react";

export type CaptionPosition = "top" | "center" | "bottom";

export type CaptionPreset = {
  id: string;
  name: string;
  description: string;
  tags: string[];
  groupSize: number;
  layout: {
    position: CaptionPosition;
    horizontalInset: number;
    verticalOffset: number;
    minHeight: number;
    paddingX: number;
    paddingY: number;
    wordGap: number;
    background: string;
    borderColor: string;
    borderWidth: number;
    borderRadius: number;
  };
  typography: {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    lineHeight: number;
    letterSpacing: number;
    textAlign: "left" | "center" | "right";
    textShadow: string;
  };
  words: {
    activeColor: string;
    inactiveColor: string;
    activeFontWeight: number;
    inactiveFontWeight: number;
    activeBackground: string;
    activeBorderRadius: number;
    activePaddingX: number;
    activePaddingY: number;
  };
};

export type CaptionPresetLibrary = {
  schemaVersion: 1;
  defaultPresetId: string;
  presets: CaptionPreset[];
};

export type WordCaptionStyles = {
  container: CSSProperties;
  activeWord: CSSProperties;
  inactiveWord: CSSProperties;
};

/** Partial CSS overrides applied to a preset for one composition. */
export type WordCaptionStyleOverrides = {
  container?: CSSProperties;
  activeWord?: CSSProperties;
  inactiveWord?: CSSProperties;
};

/** Merge per-composition CSS overrides without mutating the shared preset styles. */
export const mergeWordCaptionStyles = (
  base: WordCaptionStyles,
  overrides: WordCaptionStyleOverrides = {},
): WordCaptionStyles => ({
  container: {...base.container, ...overrides.container},
  activeWord: {...base.activeWord, ...overrides.activeWord},
  inactiveWord: {...base.inactiveWord, ...overrides.inactiveWord},
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const numberFields = [
  "horizontalInset",
  "verticalOffset",
  "minHeight",
  "paddingX",
  "paddingY",
  "wordGap",
  "borderWidth",
  "borderRadius",
] as const;

export const validateCaptionPresetLibrary = (value: unknown): string[] => {
  const errors: string[] = [];
  if (!isRecord(value)) return ["Library must be an object."];
  if (value.schemaVersion !== 1) errors.push("schemaVersion must be 1.");
  if (!isString(value.defaultPresetId)) errors.push("defaultPresetId is required.");
  if (!Array.isArray(value.presets) || value.presets.length === 0) {
    errors.push("presets must be a non-empty array.");
    return errors;
  }

  const ids = new Set<string>();
  for (const [index, rawPreset] of value.presets.entries()) {
    const prefix = `presets[${index}]`;
    if (!isRecord(rawPreset)) {
      errors.push(`${prefix} must be an object.`);
      continue;
    }

    if (!isString(rawPreset.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawPreset.id)) {
      errors.push(`${prefix}.id must be a lowercase kebab-case identifier.`);
    } else if (ids.has(rawPreset.id)) {
      errors.push(`${prefix}.id "${rawPreset.id}" is duplicated.`);
    } else {
      ids.add(rawPreset.id);
    }

    if (!isString(rawPreset.name)) errors.push(`${prefix}.name is required.`);
    if (!isString(rawPreset.description)) errors.push(`${prefix}.description is required.`);
    if (!Array.isArray(rawPreset.tags) || !rawPreset.tags.every(isString)) {
      errors.push(`${prefix}.tags must be an array of non-empty strings.`);
    }
    if (!isFiniteNumber(rawPreset.groupSize) || rawPreset.groupSize < 1 || rawPreset.groupSize > 12) {
      errors.push(`${prefix}.groupSize must be between 1 and 12.`);
    }

    const layout = rawPreset.layout;
    if (!isRecord(layout)) {
      errors.push(`${prefix}.layout must be an object.`);
    } else {
      if (!["top", "center", "bottom"].includes(String(layout.position))) {
        errors.push(`${prefix}.layout.position must be top, center, or bottom.`);
      }
      for (const key of numberFields) {
        if (!isFiniteNumber(layout[key]) || (layout[key] as number) < 0) {
          errors.push(`${prefix}.layout.${key} must be a non-negative number.`);
        }
      }
      for (const key of ["background", "borderColor"] as const) {
        if (typeof layout[key] !== "string") errors.push(`${prefix}.layout.${key} must be a string.`);
      }
    }

    const typography = rawPreset.typography;
    if (!isRecord(typography)) {
      errors.push(`${prefix}.typography must be an object.`);
    } else {
      for (const key of ["fontFamily", "textShadow"] as const) {
        if (!isString(typography[key])) errors.push(`${prefix}.typography.${key} is required.`);
      }
      for (const key of ["fontSize", "fontWeight", "lineHeight", "letterSpacing"] as const) {
        if (!isFiniteNumber(typography[key])) errors.push(`${prefix}.typography.${key} must be a number.`);
      }
      if (!["left", "center", "right"].includes(String(typography.textAlign))) {
        errors.push(`${prefix}.typography.textAlign must be left, center, or right.`);
      }
    }

    const words = rawPreset.words;
    if (!isRecord(words)) {
      errors.push(`${prefix}.words must be an object.`);
    } else {
      for (const key of ["activeColor", "inactiveColor", "activeBackground"] as const) {
        if (typeof words[key] !== "string") errors.push(`${prefix}.words.${key} must be a string.`);
      }
      for (const key of ["activeFontWeight", "inactiveFontWeight", "activeBorderRadius", "activePaddingX", "activePaddingY"] as const) {
        if (!isFiniteNumber(words[key]) || (words[key] as number) < 0) {
          errors.push(`${prefix}.words.${key} must be a non-negative number.`);
        }
      }
    }
  }

  if (isString(value.defaultPresetId) && !ids.has(value.defaultPresetId)) {
    errors.push("defaultPresetId must refer to an existing preset.");
  }

  return errors;
};

export const createWordCaptionStyles = (preset: CaptionPreset): WordCaptionStyles => {
  const {layout, typography, words} = preset;
  const verticalPlacement: CSSProperties =
    layout.position === "top"
      ? {top: layout.verticalOffset}
      : layout.position === "center"
        ? {top: "50%", transform: "translateY(-50%)"}
        : {bottom: layout.verticalOffset};

  return {
    container: {
      position: "absolute",
      ...verticalPlacement,
      left: layout.horizontalInset,
      right: layout.horizontalInset,
      minHeight: layout.minHeight,
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: `${layout.wordGap}em`,
      padding: `${layout.paddingY}px ${layout.paddingX}px`,
      borderRadius: layout.borderRadius,
      background: layout.background,
      border: `${layout.borderWidth}px solid ${layout.borderColor}`,
      color: words.inactiveColor,
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      fontWeight: typography.fontWeight,
      lineHeight: typography.lineHeight,
      letterSpacing: typography.letterSpacing,
      textAlign: typography.textAlign,
      textShadow: typography.textShadow,
    },
    activeWord: {
      color: words.activeColor,
      fontWeight: words.activeFontWeight,
      background: words.activeBackground,
      borderRadius: words.activeBorderRadius,
      padding: `${words.activePaddingY}px ${words.activePaddingX}px`,
    },
    inactiveWord: {
      color: words.inactiveColor,
      fontWeight: words.inactiveFontWeight,
    },
  };
};
