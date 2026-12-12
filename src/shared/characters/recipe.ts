import {
  QUATERNIUS_ANIMATIONS,
  QUATERNIUS_OUTFITS,
  type QuaterniusAnimation,
  type QuaterniusOutfitId,
  type QuaterniusCharacterConfig,
} from "./quaternius/catalog.ts";

export const CHARACTER_PLACEMENTS = [
  "foreground-left",
  "foreground-center",
  "foreground-right",
  "midground-left",
  "midground-center",
  "midground-right",
] as const;

export type CharacterPlacement = (typeof CHARACTER_PLACEMENTS)[number];
export type CharacterSceneProfile = "forest-valley" | "medieval-city" | "orbital-hangar";

/**
 * Provider-specific character selection carried by a provider-neutral scene recipe.
 * Extend this discriminated union when additional character systems are integrated.
 */
export type QuaterniusCharacterSelection = {
  system: "quaternius";
  id: string;
  name: string;
  description: string;
  outfit: QuaterniusOutfitId;
  animation: QuaterniusAnimation;
  placement: CharacterPlacement;
  skinTone?: string;
  hairColor?: string;
};

export type CharacterSystemSelection = QuaterniusCharacterSelection;

export const isCharacterPlacement = (value: unknown): value is CharacterPlacement =>
  typeof value === "string" && (CHARACTER_PLACEMENTS as readonly string[]).includes(value);

export const isQuaterniusOutfit = (value: unknown): value is QuaterniusOutfitId =>
  typeof value === "string" && (QUATERNIUS_OUTFITS as readonly string[]).includes(value);

export const isQuaterniusAnimation = (value: unknown): value is QuaterniusAnimation =>
  typeof value === "string" && (QUATERNIUS_ANIMATIONS as readonly string[]).includes(value);

export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

export const quaterniusSelectionToConfig = (selection: QuaterniusCharacterSelection): QuaterniusCharacterConfig => {
  const colors: Record<string, string> = {};
  if (selection.skinTone) colors.Skin = selection.skinTone;
  if (selection.hairColor) {
    colors.Hair = selection.hairColor;
    colors.Hair_Brown = selection.hairColor;
    colors.Hair_Blond = selection.hairColor;
    colors.Hair_Black = selection.hairColor;
    colors.Hair_White = selection.hairColor;
  }
  return {
    name: selection.name,
    parts: {
      head: selection.outfit,
      body: selection.outfit,
      legs: selection.outfit,
      feet: selection.outfit,
    },
    accessories: [],
    colors,
    animation: selection.animation,
  };
};
