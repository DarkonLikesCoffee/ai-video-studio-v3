import rawLibrary from "./caption-presets.json";
import {
  createWordCaptionStyles,
  validateCaptionPresetLibrary,
  type CaptionPreset,
  type CaptionPresetLibrary,
} from "./caption-preset-schema";

const validationErrors = validateCaptionPresetLibrary(rawLibrary);
if (validationErrors.length > 0) {
  throw new Error(`Invalid caption preset library:\n${validationErrors.join("\n")}`);
}

export const captionPresetLibrary = rawLibrary as CaptionPresetLibrary;
export const DEFAULT_CAPTION_PRESET_ID = captionPresetLibrary.defaultPresetId;
export type CaptionPresetId = (typeof captionPresetLibrary.presets)[number]["id"];
export type {CaptionPreset} from "./caption-preset-schema";

const presetMap = new Map(
  captionPresetLibrary.presets.map((preset) => [preset.id, preset]),
);

export const getCaptionPreset = (presetId: string = DEFAULT_CAPTION_PRESET_ID): CaptionPreset => {
  const preset = presetMap.get(presetId);
  if (!preset) {
    throw new Error(`Unknown caption preset "${presetId}". Add it to caption-presets.json or choose an existing preset.`);
  }
  return preset;
};

export const getWordCaptionStyles = (presetId: string = DEFAULT_CAPTION_PRESET_ID) =>
  createWordCaptionStyles(getCaptionPreset(presetId));
