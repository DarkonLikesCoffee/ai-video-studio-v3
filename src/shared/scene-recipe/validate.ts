import type {
  EnvironmentSelection,
  SceneRecipe,
  SceneRecipeIssue,
  SceneRecipeValidationResult,
} from "./types";
import {
  isCharacterPlacement,
  isHexColor,
  isQuaterniusAnimation,
  isQuaterniusOutfit,
  type CharacterSystemSelection,
} from "../characters/recipe.ts";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const addUnknownKeyIssues = (
  value: UnknownRecord,
  allowedKeys: readonly string[],
  path: string,
  issues: SceneRecipeIssue[],
) => {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      issues.push({path: path ? `${path}.${key}` : key, message: "Unknown property."});
    }
  }
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isIntegerInRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

const validateCharacters = (value: unknown, issues: SceneRecipeIssue[]): value is CharacterSystemSelection[] => {
  if (!Array.isArray(value)) {
    issues.push({path: "characters", message: "Expected an array of character selections."});
    return false;
  }
  if (value.length < 1 || value.length > 6) {
    issues.push({path: "characters", message: "Character cast must contain between 1 and 6 entries."});
  }

  const ids = new Set<string>();
  const placements = new Set<string>();
  value.forEach((entry, index) => {
    const path = `characters[${index}]`;
    if (!isRecord(entry)) {
      issues.push({path, message: "Expected a character selection object."});
      return;
    }
    addUnknownKeyIssues(entry, ["system", "id", "name", "description", "outfit", "animation", "placement", "skinTone", "hairColor"], path, issues);

    if (entry.system !== "quaternius") {
      issues.push({path: `${path}.system`, message: 'Only the "quaternius" character system is currently implemented.'});
    }
    if (typeof entry.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id) || entry.id.length > 32) {
      issues.push({path: `${path}.id`, message: "ID must be a lowercase slug with a maximum of 32 characters."});
    } else if (ids.has(entry.id)) {
      issues.push({path: `${path}.id`, message: "Character IDs must be unique within the cast."});
    } else {
      ids.add(entry.id);
    }
    if (typeof entry.name !== "string" || entry.name.trim().length < 1 || entry.name.length > 40) {
      issues.push({path: `${path}.name`, message: "Name must contain 1 to 40 characters."});
    }
    if (typeof entry.description !== "string" || entry.description.trim().length < 1 || entry.description.length > 220) {
      issues.push({path: `${path}.description`, message: "Description must contain 1 to 220 characters."});
    }
    if (!isQuaterniusOutfit(entry.outfit)) {
      issues.push({path: `${path}.outfit`, message: "Choose a supported Quaternius outfit."});
    }
    if (!isQuaterniusAnimation(entry.animation)) {
      issues.push({path: `${path}.animation`, message: "Choose a supported Quaternius animation."});
    }
    if (!isCharacterPlacement(entry.placement)) {
      issues.push({path: `${path}.placement`, message: "Choose a supported character placement anchor."});
    } else if (placements.has(entry.placement)) {
      issues.push({path: `${path}.placement`, message: "Each character must use a distinct placement anchor."});
    } else {
      placements.add(entry.placement);
    }
    if (entry.skinTone !== undefined && !isHexColor(entry.skinTone)) {
      issues.push({path: `${path}.skinTone`, message: "Skin tone must be a six-digit hex color."});
    }
    if (entry.hairColor !== undefined && !isHexColor(entry.hairColor)) {
      issues.push({path: `${path}.hairColor`, message: "Hair color must be a six-digit hex color."});
    }
  });
  return issues.every(issue => !issue.path.startsWith("characters"));
};

const validateEnvironment = (
  value: unknown,
  issues: SceneRecipeIssue[],
): value is EnvironmentSelection => {
  const path = "environment";
  if (!isRecord(value)) {
    issues.push({path, message: "Expected an environment object."});
    return false;
  }

  addUnknownKeyIssues(value, ["domain", "profile"], path, issues);
  const supported: Readonly<Record<string, string>> = {
    "forest-valley": "natural",
    "medieval-city": "architectural",
    "orbital-hangar": "industrial",
  };
  if (typeof value.profile !== "string" || !(value.profile in supported)) {
    issues.push({
      path: `${path}.profile`,
      message: "Unsupported environment profile. Supported profiles: forest-valley, medieval-city, orbital-hangar.",
    });
    return false;
  }

  if (value.domain !== supported[value.profile]) {
    issues.push({
      path: `${path}.domain`,
      message: `Profile "${value.profile}" requires domain "${supported[value.profile]}".`,
    });
    return false;
  }

  return true;
};

const validateTimeline = (value: unknown, issues: SceneRecipeIssue[]) => {
  const path = "timeline";
  if (!isRecord(value)) {
    issues.push({path, message: "Expected a timeline object."});
    return;
  }
  addUnknownKeyIssues(value, ["fps", "durationInFrames"], path, issues);

  if (!isIntegerInRange(value.fps, 1, 60)) {
    issues.push({path: `${path}.fps`, message: "FPS must be an integer from 1 to 60."});
  }
  if (!isIntegerInRange(value.durationInFrames, 2, 36000)) {
    issues.push({
      path: `${path}.durationInFrames`,
      message: "Duration must be an integer from 2 to 36,000 frames.",
    });
  }
};

const validateOutput = (value: unknown, issues: SceneRecipeIssue[]) => {
  const path = "output";
  if (!isRecord(value)) {
    issues.push({path, message: "Expected an output object."});
    return;
  }
  addUnknownKeyIssues(value, ["width", "height"], path, issues);

  if (!isIntegerInRange(value.width, 2, 3840)) {
    issues.push({path: `${path}.width`, message: "Width must be an integer from 2 to 3,840 pixels."});
  }
  if (!isIntegerInRange(value.height, 2, 2160)) {
    issues.push({path: `${path}.height`, message: "Height must be an integer from 2 to 2,160 pixels."});
  }
};

const validatePointList = (
  value: unknown,
  path: string,
  issues: SceneRecipeIssue[],
) => {
  if (!Array.isArray(value) || value.length < 2) {
    issues.push({path, message: "Expected at least two 3D control points."});
    return;
  }

  value.forEach((point, index) => {
    const pointPath = `${path}[${index}]`;
    if (!Array.isArray(point) || point.length !== 3 || !point.every(isFiniteNumber)) {
      issues.push({
        path: pointPath,
        message: "Each control point must contain exactly three finite numbers.",
      });
    }
  });
};

const validateCameraPath = (value: unknown, issues: SceneRecipeIssue[]) => {
  const path = "cameraPath";
  if (!isRecord(value)) {
    issues.push({path, message: "Expected a camera path object."});
    return;
  }
  addUnknownKeyIssues(value, ["positionPoints", "lookAtPoints", "easing"], path, issues);
  validatePointList(value.positionPoints, `${path}.positionPoints`, issues);
  validatePointList(value.lookAtPoints, `${path}.lookAtPoints`, issues);

  if (value.easing !== "linear" && value.easing !== "smoothstep") {
    issues.push({
      path: `${path}.easing`,
      message: 'Easing must be "linear" or "smoothstep".',
    });
  }
};

/**
 * Validates untrusted, declarative scene data before an environment adapter consumes it.
 * This function validates the recipe shape only; it does not claim that every profile
 * currently supports every optional control (such as seed or cameraPath overrides).
 */
export const validateSceneRecipe = (input: unknown): SceneRecipeValidationResult => {
  const issues: SceneRecipeIssue[] = [];

  if (!isRecord(input)) {
    return {
      success: false,
      issues: [{path: "", message: "Expected a scene recipe object."}],
    };
  }

  addUnknownKeyIssues(
    input,
    ["schemaVersion", "id", "title", "prompt", "environment", "timeline", "output", "seed", "cameraPath", "characters"],
    "",
    issues,
  );

  if (input.schemaVersion !== 1) {
    issues.push({path: "schemaVersion", message: "Only schema version 1 is supported."});
  }

  if (typeof input.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.id) || input.id.length > 64) {
    issues.push({
      path: "id",
      message: "ID must be a lowercase slug with hyphen-separated segments (maximum 64 characters).",
    });
  }

  if (typeof input.title !== "string" || input.title.trim().length < 1 || input.title.length > 100) {
    issues.push({path: "title", message: "Title must contain 1 to 100 characters."});
  }

  if (input.prompt !== undefined &&
      (typeof input.prompt !== "string" || input.prompt.trim().length < 1 || input.prompt.length > 2000)) {
    issues.push({path: "prompt", message: "Prompt, when supplied, must contain 1 to 2,000 characters."});
  }

  validateEnvironment(input.environment, issues);
  if (input.characters !== undefined) validateCharacters(input.characters, issues);
  validateTimeline(input.timeline, issues);
  validateOutput(input.output, issues);

  if (input.seed !== undefined && !isIntegerInRange(input.seed, 0, 0xffffffff)) {
    issues.push({path: "seed", message: "Seed must be an unsigned 32-bit integer."});
  }

  if (input.cameraPath !== undefined) {
    validateCameraPath(input.cameraPath, issues);
  }

  if (issues.length > 0) {
    return {success: false, issues};
  }

  return {success: true, value: input as unknown as SceneRecipe};
};
