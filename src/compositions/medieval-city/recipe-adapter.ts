import type {CameraPathDefinition} from "../../shared/three/core/camera-path";
import {medievalCityRecipe} from "../../shared/scene-recipe/examples.ts";
import {validateSceneRecipe} from "../../shared/scene-recipe/validate.ts";
import type {SceneRecipeIssue} from "../../shared/scene-recipe/types";
import type {CharacterSystemSelection} from "../../shared/characters/recipe";

export type MedievalCityConfig = {
  cameraPath: CameraPathDefinition;
  characters: CharacterSystemSelection[];
};

export type MedievalCityAdapterResult =
  | {success: true; value: MedievalCityConfig}
  | {success: false; issues: SceneRecipeIssue[]};

/**
 * Adapts the version-1 recipe contract to the fixed Medieval City composition.
 * The current composition supports camera-path overrides only. Its timeline,
 * output dimensions and procedural seeds remain fixed by the benchmark.
 */
export const adaptMedievalCityRecipe = (input: unknown): MedievalCityAdapterResult => {
  const validated = validateSceneRecipe(input);
  if (!validated.success) {
    return validated;
  }

  const recipe = validated.value;
  const issues: SceneRecipeIssue[] = [];

  if (recipe.environment.domain !== "architectural" || recipe.environment.profile !== "medieval-city") {
    issues.push({
      path: "environment.profile",
      message: 'Medieval City only accepts the "architectural/medieval-city" profile.',
    });
  }

  if (recipe.timeline.fps !== 30 || recipe.timeline.durationInFrames !== 450) {
    issues.push({
      path: "timeline",
      message: "Medieval City is currently fixed at 30 FPS and 450 frames (15 seconds).",
    });
  }

  if (recipe.output.width !== 1920 || recipe.output.height !== 1080) {
    issues.push({
      path: "output",
      message: "Medieval City is currently fixed at 1920×1080.",
    });
  }

  if (recipe.seed !== undefined) {
    issues.push({
      path: "seed",
      message: "Medieval City does not yet support recipe seed overrides; its procedural seeds remain fixed.",
    });
  }

  if (issues.length > 0) {
    return {success: false, issues};
  }

  return {
    success: true,
    value: {
      cameraPath: recipe.cameraPath ?? medievalCityRecipe.cameraPath,
      characters: recipe.characters ?? [],
    },
  };
};
