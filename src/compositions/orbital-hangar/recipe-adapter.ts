import type {CameraPathDefinition} from "../../shared/three/core/camera-path";
import {validateSceneRecipe} from "../../shared/scene-recipe/validate";
import type {SceneRecipeIssue} from "../../shared/scene-recipe/types";

export type OrbitalHangarConfig = {
  cameraPath: CameraPathDefinition;
};

export type OrbitalHangarAdapterResult =
  | {success: true; value: OrbitalHangarConfig}
  | {success: false; issues: SceneRecipeIssue[]};

/**
 * Adapts the versioned recipe contract to the fixed OrbitalHangar composition.
 * The current composition supports camera-path overrides only; output and timeline
 * are fixed by its Remotion registration, and procedural seed overrides are not used.
 */
export const adaptOrbitalHangarRecipe = (input: unknown): OrbitalHangarAdapterResult => {
  const validated = validateSceneRecipe(input);
  if (!validated.success) {
    return validated;
  }

  const recipe = validated.value;
  const issues: SceneRecipeIssue[] = [];

  if (recipe.environment.domain !== "industrial" || recipe.environment.profile !== "orbital-hangar") {
    issues.push({
      path: "environment.profile",
      message: 'OrbitalHangar only accepts the "industrial/orbital-hangar" profile.',
    });
  }

  if (recipe.timeline.fps !== 30 || recipe.timeline.durationInFrames !== 450) {
    issues.push({
      path: "timeline",
      message: "OrbitalHangar is currently fixed at 30 FPS and 450 frames (15 seconds).",
    });
  }

  if (recipe.output.width !== 1920 || recipe.output.height !== 1080) {
    issues.push({
      path: "output",
      message: "OrbitalHangar is currently fixed at 1920×1080.",
    });
  }

  if (recipe.seed !== undefined) {
    issues.push({
      path: "seed",
      message: "OrbitalHangar does not currently support procedural seed overrides.",
    });
  }

  if (issues.length > 0) {
    return {success: false, issues};
  }

  return {
    success: true,
    value: {
      cameraPath: recipe.cameraPath ?? {
        positionPoints: [
          [6.5, 8.0, 20],
          [7.4, 7.6, 11],
          [7.2, 7.2, 2],
          [6.5, 6.8, -5],
          [5.6, 6.2, -8],
          [5.0, 6.0, -9],
        ],
        lookAtPoints: [
          [0, 6.4, -21],
          [0, 6.3, -21.5],
          [0, 6.3, -22],
          [0, 6.4, -22],
        ],
        easing: "linear",
      },
    },
  };
};
