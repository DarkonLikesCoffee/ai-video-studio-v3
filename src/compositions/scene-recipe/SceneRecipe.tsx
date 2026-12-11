import React, {useMemo} from "react";
import {forestValleyRecipe} from "../../shared/scene-recipe/examples";
import type {SceneRecipe} from "../../shared/scene-recipe/types";
import {routeSceneRecipe} from "../../shared/scene-recipe/route";
import {ProceduralForestValley} from "../procedural-forest-valley";
import {MedievalCity} from "../medieval-city/MedievalCity";
import {OrbitalHangar} from "../orbital-hangar/OrbitalHangar";

export type SceneRecipeCompositionProps = {
  recipe?: unknown;
};

/**
 * Single Remotion entry point for validated scene recipes.
 * The route selects an approved environment adapter; it never loads or executes
 * source code from the recipe.
 */
export const SceneRecipeComposition: React.FC<SceneRecipeCompositionProps> = ({
  recipe = forestValleyRecipe,
}) => {
  const routed = useMemo(() => routeSceneRecipe(recipe), [recipe]);

  if (!routed.success) {
    const details = routed.issues
      .map(issue => `${issue.path || "<root>"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid scene recipe:\n${details}`);
  }

  const validatedRecipe: SceneRecipe = routed.recipe;

  switch (routed.profile) {
    case "forest-valley":
      return <ProceduralForestValley recipe={validatedRecipe}/>;
    case "medieval-city":
      return <MedievalCity recipe={validatedRecipe}/>;
    case "orbital-hangar":
      return <OrbitalHangar recipe={validatedRecipe}/>;
    default: {
      const exhaustive: never = routed.profile;
      throw new Error(`Unsupported scene recipe profile: ${exhaustive}`);
    }
  }
};
