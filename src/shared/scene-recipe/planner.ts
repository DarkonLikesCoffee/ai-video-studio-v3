import {createSceneRecipeFromPlan} from "./plan.ts";
import type {SceneRecipePlanResult} from "./plan.ts";
import {QUATERNIUS_ANIMATIONS, QUATERNIUS_OUTFITS} from "../characters/quaternius/catalog.ts";
import {CHARACTER_PLACEMENTS} from "../characters/recipe.ts";

export const SCENE_RECIPE_PLAN_JSON_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    schemaVersion: {type: "integer", const: 1},
    title: {type: "string", minLength: 1, maxLength: 100},
    environment: {oneOf: [
      {type: "object", additionalProperties: false, properties: {domain: {type: "string", const: "natural"}, profile: {type: "string", const: "forest-valley"}}, required: ["domain", "profile"]},
      {type: "object", additionalProperties: false, properties: {domain: {type: "string", const: "architectural"}, profile: {type: "string", const: "medieval-city"}}, required: ["domain", "profile"]},
      {type: "object", additionalProperties: false, properties: {domain: {type: "string", const: "industrial"}, profile: {type: "string", const: "orbital-hangar"}}, required: ["domain", "profile"]},
    ]},
    characters: {type: "array", minItems: 1, maxItems: 6, items: {
      type: "object", additionalProperties: false,
      properties: {
        system: {type: "string", const: "quaternius"},
        id: {type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 32},
        name: {type: "string", minLength: 1, maxLength: 40},
        description: {type: "string", minLength: 1, maxLength: 220},
        outfit: {type: "string", enum: [...QUATERNIUS_OUTFITS]},
        animation: {type: "string", enum: [...QUATERNIUS_ANIMATIONS]},
        placement: {type: "string", enum: [...CHARACTER_PLACEMENTS]},
        skinTone: {type: "string", pattern: "^#[0-9a-fA-F]{6}$"},
        hairColor: {type: "string", pattern: "^#[0-9a-fA-F]{6}$"},
      },
      required: ["system", "id", "name", "description", "outfit", "animation", "placement"],
    }},
    cameraPath: {type: "object", additionalProperties: false, properties: {
      positionPoints: {type: "array", minItems: 2, items: {type: "array", minItems: 3, maxItems: 3, items: {type: "number"}}},
      lookAtPoints: {type: "array", minItems: 2, items: {type: "array", minItems: 3, maxItems: 3, items: {type: "number"}}},
      easing: {type: "string", enum: ["linear", "smoothstep"]},
    }, required: ["positionPoints", "lookAtPoints", "easing"]},
  },
  required: ["schemaVersion", "title", "environment"],
} as const;

export const SCENE_RECIPE_PLANNER_SYSTEM_PROMPT = [
  "You create a structured scene plan for a cinematic 3D video.",
  "Return only an object matching the supplied strict JSON schema.",
  "Choose exactly one supported profile: natural/forest-valley for mountains, valleys, rivers and forests; architectural/medieval-city for medieval streets, markets and cathedrals; industrial/orbital-hangar for science-fiction hangars, spacecraft and machinery.",
  "Choose the closest supported profile; do not invent others. Use a concise title between 1 and 100 characters.",
  "When the user asks for people or characters, include a characters array with at most six entries. Do not invent characters when none are requested.",
  "The only implemented character system currently available is quaternius. Select it only when the user asks for a compatible stylized game character or does not specify another provider. Never silently substitute Quaternius for an explicitly requested unsupported system.",
  "For each character, choose one outfit from the supplied outfit enum, one animation from the supplied animation enum, and a distinct placement anchor. Use skinTone and hairColor only when requested or clearly implied. The description should preserve the user's requested role and appearance.",
  "Available outfit IDs: " + QUATERNIUS_OUTFITS.join(", ") + ".",
  "Available animations: " + QUATERNIUS_ANIMATIONS.join(", ") + ".",
  "Available placements: " + CHARACTER_PLACEMENTS.join(", ") + ".",
  "Only include cameraPath when the user explicitly requests a camera movement or framing override; otherwise omit it.",
  "Do not return code, scripts, assets, seeds, timeline/output settings or properties outside the schema. Never generate executable JavaScript or TypeScript.",
].join("\n");

export type SceneRecipePlannerRequest = {systemPrompt: string; userPrompt: string; responseSchema: typeof SCENE_RECIPE_PLAN_JSON_SCHEMA};
export type SceneRecipePlannerProvider = (request: SceneRecipePlannerRequest) => Promise<unknown>;
export type SceneRecipePlanner = (prompt: unknown) => Promise<SceneRecipePlanResult>;

/** Inject a provider; all provider output remains untrusted and is validated locally. */
export const createSceneRecipePlanner = (provider: SceneRecipePlannerProvider): SceneRecipePlanner => async promptInput => {
  if (typeof promptInput !== "string" || promptInput.trim().length < 1 || promptInput.trim().length > 2000) {
    return {success: false, issues: [{path: "prompt", message: "Prompt must contain 1 to 2,000 characters."}]};
  }
  let untrustedPlan: unknown;
  try {
    untrustedPlan = await provider({systemPrompt: SCENE_RECIPE_PLANNER_SYSTEM_PROMPT, userPrompt: promptInput.trim(), responseSchema: SCENE_RECIPE_PLAN_JSON_SCHEMA});
  } catch {
    return {success: false, issues: [{path: "planner.provider", message: "The planner provider failed to return a structured scene plan."}]};
  }
  return createSceneRecipeFromPlan(promptInput, untrustedPlan);
};
