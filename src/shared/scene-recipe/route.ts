import {validateSceneRecipe} from "./validate.ts";
import type {SceneRecipe, SceneRecipeIssue} from "./types";

export type SceneRecipeRouteResult =
  | {
      success: true;
      profile: SceneRecipe["environment"]["profile"];
      recipe: SceneRecipe;
    }
  | {
      success: false;
      issues: SceneRecipeIssue[];
    };

/**
 * Validates untrusted recipe data and resolves its target environment profile.
 * Rendering adapters remain responsible for profile-specific capability checks.
 */
export const routeSceneRecipe = (input: unknown): SceneRecipeRouteResult => {
  const validated = validateSceneRecipe(input);
  if (!validated.success) {
    return validated;
  }

  return {
    success: true,
    profile: validated.value.environment.profile,
    recipe: validated.value,
  };
};
