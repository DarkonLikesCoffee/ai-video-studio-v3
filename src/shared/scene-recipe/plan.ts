import {sceneRecipeExamples} from "./examples.ts";
import {routeSceneRecipe} from "./route.ts";
import type {EnvironmentSelection, SceneRecipe, SceneRecipeIssue} from "./types";
import type {CameraPathDefinition} from "../three/core/camera-path";

type UnknownRecord = Record<string, unknown>;
export type SceneRecipePlan = {schemaVersion: 1; title: string; environment: EnvironmentSelection; characters?: SceneRecipe["characters"]; cameraPath?: CameraPathDefinition};
export type SceneRecipePlanResult = {success: true; recipe: SceneRecipe} | {success: false; issues: SceneRecipeIssue[]};

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null && !Array.isArray(value);
const addUnknownKeyIssues = (value: UnknownRecord, allowedKeys: readonly string[], path: string, issues: SceneRecipeIssue[]) => {
  for (const key of Object.keys(value)) if (!allowedKeys.includes(key)) issues.push({path: path ? `${path}.${key}` : key, message: "Unknown property."});
};
const slugify = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/g, "") || "scene";

/** Convert a constrained untrusted plan into a complete, validated SceneRecipe. */
export const createSceneRecipeFromPlan = (promptInput: unknown, planInput: unknown): SceneRecipePlanResult => {
  const issues: SceneRecipeIssue[] = [];
  if (typeof promptInput !== "string" || promptInput.trim().length < 1 || promptInput.trim().length > 2000) {
    issues.push({path: "prompt", message: "Prompt must contain 1 to 2,000 characters."});
  }
  if (!isRecord(planInput)) return {success: false, issues: [...issues, {path: "plan", message: "Expected a scene recipe plan object."}]};
  addUnknownKeyIssues(planInput, ["schemaVersion", "title", "environment", "characters", "cameraPath"], "plan", issues);
  if (planInput.schemaVersion !== 1) issues.push({path: "plan.schemaVersion", message: "Only plan schema version 1 is supported."});
  if (typeof planInput.title !== "string" || planInput.title.trim().length < 1 || planInput.title.length > 100) {
    issues.push({path: "plan.title", message: "Title must contain 1 to 100 characters."});
  }
  let canonical: typeof sceneRecipeExamples[number] | undefined;
  const environmentInput = planInput.environment;
  if (!isRecord(environmentInput)) issues.push({path: "plan.environment", message: "Expected an environment object."});
  else {
    addUnknownKeyIssues(environmentInput, ["domain", "profile"], "plan.environment", issues);
    canonical = sceneRecipeExamples.find(example => example.environment.domain === environmentInput.domain && example.environment.profile === environmentInput.profile);
    if (!canonical) issues.push({path: "plan.environment", message: "Choose natural/forest-valley, architectural/medieval-city or industrial/orbital-hangar."});
  }
  if (issues.length || !canonical || typeof planInput.title !== "string" || typeof promptInput !== "string") return {success: false, issues};
  const candidate = {
    ...canonical,
    id: slugify(planInput.title.trim()),
    title: planInput.title.trim(),
    prompt: promptInput.trim(),
    ...(planInput.characters === undefined ? {} : {characters: planInput.characters}),
    ...(planInput.cameraPath === undefined ? {} : {cameraPath: planInput.cameraPath}),
  };
  const routed = routeSceneRecipe(candidate);
  return routed.success ? {success: true, recipe: routed.recipe} : {success: false, issues: routed.issues};
};
