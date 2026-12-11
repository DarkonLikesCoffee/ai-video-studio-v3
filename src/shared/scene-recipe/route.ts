import {validateSceneRecipe} from "./validate.ts";
import type {SceneRecipe, SceneRecipeIssue} from "./types";

export type SceneRecipeRouteResult =
  | {success: true; profile: SceneRecipe["environment"]["profile"]; recipe: SceneRecipe}
  | {success: false; issues: SceneRecipeIssue[]};

/** Validate untrusted recipe data and resolve its supported environment profile. */
export const routeSceneRecipe = (input: unknown): SceneRecipeRouteResult => {
  const validated = validateSceneRecipe(input);
  if (!validated.success) return validated;
  return {success: true, profile: validated.value.environment.profile, recipe: validated.value};
};
