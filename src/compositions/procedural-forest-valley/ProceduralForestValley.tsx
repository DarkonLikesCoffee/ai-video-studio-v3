import React, {useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {forestValleyRecipe} from "../../shared/scene-recipe/examples";
import type {SceneRecipe} from "../../shared/scene-recipe/types";
import {adaptForestValleyRecipe} from "./recipe-adapter";
import {ForestValleyWorld} from "./scenes/ForestValleyWorld";
import {Vignette} from "../../shared/overlays";

export type ProceduralForestValleyProps = {recipe?: SceneRecipe};

export const ProceduralForestValley: React.FC<ProceduralForestValleyProps> = ({recipe = forestValleyRecipe}) => {
  const adapted = useMemo(() => adaptForestValleyRecipe(recipe), [recipe]);
  if (!adapted.success) {
    const details = adapted.issues.map(issue => `${issue.path}: ${issue.message}`).join("\\n");
    throw new Error(`Invalid Forest Valley recipe:\\n${details}`);
  }
  return <AbsoluteFill style={{background:"#a9d5ee"}}>
  <ForestValleyWorld cameraPath={adapted.value.cameraPath} characters={adapted.value.characters}/>
  <Vignette strength={0.12} />
</AbsoluteFill>;
};
