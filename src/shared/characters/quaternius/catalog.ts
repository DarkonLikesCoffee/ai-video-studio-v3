export const QUATERNIUS_PACKS = {
  Male: ["Adventurer", "Beach", "Casual_2", "Casual_Hoodie", "Farmer", "King", "Punk", "Spacesuit", "Suit", "Swat", "Worker"],
  Female: ["Adventurer", "Casual", "Formal", "Medieval", "Punk", "SciFi", "Soldier", "Suit", "Witch", "Worker"],
} as const;

export const QUATERNIUS_OUTFITS = [
  "Male/Adventurer", "Male/Beach", "Male/Casual_2", "Male/Casual_Hoodie", "Male/Farmer", "Male/King",
  "Male/Punk", "Male/Spacesuit", "Male/Suit", "Male/Swat", "Male/Worker",
  "Female/Adventurer", "Female/Casual", "Female/Formal", "Female/Medieval", "Female/Punk",
  "Female/SciFi", "Female/Soldier", "Female/Suit", "Female/Witch", "Female/Worker",
] as const;

export type QuaterniusPack = keyof typeof QUATERNIUS_PACKS;
export type QuaterniusOutfitId = (typeof QUATERNIUS_OUTFITS)[number];
export const QUATERNIUS_SLOTS = ["head", "body", "legs", "feet"] as const;
export type QuaterniusSlot = (typeof QUATERNIUS_SLOTS)[number];

export const QUATERNIUS_ACCESSORIES = [
  "Male/Adventurer/Backpack", "Male/Suit/Pistol", "Female/Medieval/Sword", "Female/SciFi/Pistol",
] as const;
export type QuaterniusAccessoryId = (typeof QUATERNIUS_ACCESSORIES)[number];

export const QUATERNIUS_ANIMATIONS = [
  "Idle", "Idle_Neutral", "Walk", "Run", "Run_Back", "Run_Left", "Run_Right", "Wave", "Interact",
  "Roll", "Punch_Left", "Punch_Right", "Kick_Left", "Kick_Right", "Sword_Slash", "Idle_Sword",
  "Gun_Shoot", "Run_Shoot", "Idle_Gun", "Idle_Gun_Pointing", "Idle_Gun_Shoot",
  "HitRecieve", "HitRecieve_2", "Death",
] as const;
export type QuaterniusAnimation = (typeof QUATERNIUS_ANIMATIONS)[number];

export type QuaterniusCharacterConfig = {
  name: string;
  parts: Record<QuaterniusSlot, QuaterniusOutfitId>;
  accessories: QuaterniusAccessoryId[];
  colors: Record<string, string>;
  animation: QuaterniusAnimation;
};

export const DEFAULT_QUATERNIUS_CHARACTER: QuaterniusCharacterConfig = {
  name: "Quaternius Character",
  parts: {head: "Male/Adventurer", body: "Male/Adventurer", legs: "Male/Adventurer", feet: "Male/Adventurer"},
  accessories: [],
  colors: {},
  animation: "Idle",
};

export const getAccessoryOutfit = (accessory: QuaterniusAccessoryId): QuaterniusOutfitId =>
  accessory.slice(0, accessory.lastIndexOf("/")) as QuaterniusOutfitId;

export const isQuaterniusOutfit = (value: string): value is QuaterniusOutfitId =>
  (QUATERNIUS_OUTFITS as readonly string[]).includes(value);
