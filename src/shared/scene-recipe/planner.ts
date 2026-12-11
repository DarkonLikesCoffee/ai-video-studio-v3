import {createSceneRecipeFromPlan} from "./plan.ts";
import type {SceneRecipePlanResult} from "./plan.ts";

export const SCENE_RECIPE_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    schemaVersion: {type: "integer", const: 1},
    title: {type: "string", minLength: 1, maxLength: 100},
    environment: {
      oneOf: [
        {
          type: "object",
          additionalProperties: false,
          properties: {
            domain: {type: "string", const: "natural"},
            profile: {type: "string", const: "forest-valley"},
          },
          required: ["domain", "profile"],
        },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            domain: {type: "string", const: "architectural"},
            profile: {type: "string", const: "medieval-city"},
          },
          required: ["domain", "profile"],
        },
        {
          type: "object",
          additionalProperties: false,
          properties: {
            domain: {type: "string", const: "industrial"},
            profile: {type: "string", const: "orbital-hangar"},
          },
          required: ["domain", "profile"],
        },
      ],
    },
    cameraPath: {
      type: "object",
      additionalProperties: false,
      properties: {
        positionPoints: {
          type: "array",
          minItems: 2,
          items: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: {type: "number"},
          },
        },
        lookAtPoints: {
          type: "array",
          minItems: 2,
          items: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: {type: "number"},
          },
        },
        easing: {type: "string", enum: ["linear", "smoothstep"]},
      },
      required: ["positionPoints", "lookAtPoints", "easing"],
    },
  },
  required: ["schemaVersion", "title", "environment"],
} as const;

export const SCENE_RECIPE_PLANNER_SYSTEM_PROMPT = [
  "You create a structured scene plan for a cinematic 3D video.",
  "Return only an object matching the supplied strict JSON schema.",
  "Choose exactly one supported environment profile:",
  "- natural / forest-valley: mountains, green valley, river, forest and natural landscapes.",
  "- architectural / medieval-city: medieval streets, timber-and-stone buildings, markets and cathedral architecture.",
  "- industrial / orbital-hangar: enclosed science-fiction hangar, spacecraft, machinery and industrial structures.",
  "Choose the closest supported profile. Do not invent other profiles.",
  "Use a concise descriptive title between 1 and 100 characters.",
  "Only include cameraPath when the user explicitly requests a camera movement or framing override; otherwise omit it to use the environment's canonical camera.",
  "Do not return prompts, explanations, code, scripts, assets, seeds, timeline settings, output settings or any properties outside the schema.",
  "Never generate executable JavaScript or TypeScript.",
].join("\n");

export type SceneRecipePlannerRequest = {
  systemPrompt: string;
  userPrompt: string;
  responseSchema: typeof SCENE_RECIPE_PLAN_JSON_SCHEMA;
};

export type SceneRecipePlannerProvider = (
  request: SceneRecipePlannerRequest,
) => Promise<unknown>;

export type SceneRecipePlanner = (
  prompt: unknown,
) => Promise<SceneRecipePlanResult>;

/**
 * Creates a provider-neutral prompt planner.
 *
 * The provider returns only an untrusted structured plan. The original user
 * prompt is retained separately and the plan is validated before it can become
 * a renderable SceneRecipe.
 */
export const createSceneRecipePlanner = (
  provider: SceneRecipePlannerProvider,
): SceneRecipePlanner => async (promptInput: unknown) => {
  if (
    typeof promptInput !== "string" ||
    promptInput.trim().length < 1 ||
    promptInput.trim().length > 2000
  ) {
    return {
      success: false,
      issues: [{
        path: "prompt",
        message: "Prompt must contain 1 to 2,000 characters.",
      }],
    };
  }

  let untrustedPlan: unknown;
  try {
    untrustedPlan = await provider({
      systemPrompt: SCENE_RECIPE_PLANNER_SYSTEM_PROMPT,
      userPrompt: promptInput.trim(),
      responseSchema: SCENE_RECIPE_PLAN_JSON_SCHEMA,
    });
  } catch {
    return {
      success: false,
      issues: [{
        path: "planner.provider",
        message: "The planner provider failed to return a structured scene plan.",
      }],
    };
  }

  return createSceneRecipeFromPlan(promptInput, untrustedPlan);
};
