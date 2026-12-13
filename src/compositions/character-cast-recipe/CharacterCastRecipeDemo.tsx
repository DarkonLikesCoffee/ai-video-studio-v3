import React from "react";
import {SceneRecipeComposition} from "../scene-recipe/SceneRecipe";
import {orbitalHangarCrewRecipe} from "../../shared/scene-recipe/character-examples";

/**
 * Render target for the prompt-planned character cast integration.
 * SceneRecipeComposition routes into an environment that mounts RecipeCharacterCast.
 */
export const CharacterCastRecipeDemo: React.FC = () => (
  <SceneRecipeComposition recipe={orbitalHangarCrewRecipe}/>
);
