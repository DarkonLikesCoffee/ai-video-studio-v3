import type {CameraPathDefinition} from "../../shared/three/core/camera-path";
import {forestValleyRecipe} from "../../shared/scene-recipe/examples.ts";
import {validateSceneRecipe} from "../../shared/scene-recipe/validate.ts";
import type {SceneRecipeIssue} from "../../shared/scene-recipe/types";
import type {CharacterSystemSelection} from "../../shared/characters/recipe";

export type ForestValleyConfig = {
  cameraPath: CameraPathDefinition;
  characters: CharacterSystemSelection[];
};

export type ForestValleyAdapterResult =
  | {success: true; value: ForestValleyConfig}
  | {success: false; issues: SceneRecipeIssue[]};

/**
 * Adapts the version-1 recipe contract to the fixed Forest Valley composition.
 * The current composition supports camera-path overrides only. Its timeline,
 * output dimensions and procedural seeds remain fixed by the benchmark.
 */
export const adaptForestValleyRecipe = (input: unknown): ForestValleyAdapterResult => {
  const validated = validateSceneRecipe(input);
  if (!validated.success) {
    return validated;
  }

  const recipe = validated.value;
  const issues: SceneRecipeIssue[] = [];

  if (recipe.environment.domain !== "natural" || recipe.environment.profile !== "forest-valley") {
    issues.push({
      path: "environment.profile",
      message: 'Forest Valley only accepts the "natural/forest-valley" profile.',
    });
  }

  if (recipe.timeline.fps !== 30 || recipe.timeline.durationInFrames !== 450) {
    issues.push({
      path: "timeline",
      message: "Forest Valley is currently fixed at 30 FPS and 450 frames (15 seconds).",
    });
  }

  if (recipe.output.width !== 1920 || recipe.output.height !== 1080) {
    issues.push({
      path: "output",
      message: "Forest Valley is currently fixed at 1920×1080.",
    });
  }

  if (recipe.seed !== undefined) {
    issues.push({
      path: "seed",
      message: "Forest Valley does not yet support recipe seed overrides; its procedural seeds remain fixed.",
    });
  }

  if (issues.length > 0) {
    return {success: false, issues};
  }

  return {
    success: true,
    value: {
      cameraPath: recipe.cameraPath ?? forestValleyRecipe.cameraPath,
      characters: recipe.characters ?? [],
    },
  };
};
