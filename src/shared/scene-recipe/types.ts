import type {CameraPathDefinition} from "../three/core/camera-path";
import type {CharacterSystemSelection} from "../characters/recipe.ts";

export type EnvironmentSelection =
  | {domain: "natural"; profile: "forest-valley"}
  | {domain: "architectural"; profile: "medieval-city"}
  | {domain: "industrial"; profile: "orbital-hangar"};

export type SceneRecipe = {
  schemaVersion: 1;
  id: string;
  title: string;
  prompt?: string;
  environment: EnvironmentSelection;
  timeline: {
    fps: number;
    durationInFrames: number;
  };
  output: {
    width: number;
    height: number;
  };
  /** Optional future procedural variation seed; consumers must not silently ignore unsupported seed controls. */
  seed?: number;
  /** Optional character cast. Each entry selects its own character system/provider. */
  characters?: CharacterSystemSelection[];
  /** Declarative camera override; the selected environment adapter decides whether it supports overrides. */
  cameraPath?: CameraPathDefinition;
};

export type SceneRecipeIssue = {
  path: string;
  message: string;
};

export type SceneRecipeValidationResult =
  | {success: true; value: SceneRecipe}
  | {success: false; issues: SceneRecipeIssue[]};
