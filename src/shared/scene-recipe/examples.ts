import type {SceneRecipe} from "./types";

/**
 * Small, known-good recipes for the three benchmark profiles.
 * These are configuration examples, not renderer adapters: the current
 * compositions still own their environment-specific defaults.
 */
export const sceneRecipeExamples = [
  {
    schemaVersion: 1,
    id: "forest-valley-establishing-flight",
    title: "Forest Valley",
    prompt: "A cinematic flight through a green mountain valley with a winding river.",
    environment: {domain: "natural", profile: "forest-valley"},
    timeline: {fps: 30, durationInFrames: 450},
    output: {width: 1920, height: 1080},
    cameraPath: {
      positionPoints: [
        [18, 14, 28],
        [12, 9, 13],
        [5, 6.8, -4],
        [-5, 6.2, -23],
      ],
      lookAtPoints: [
        [0, 2.5, -8],
        [0, 2.2, -13],
        [0, 2.8, -24],
        [0, 4.5, -39],
      ],
      easing: "linear",
    },
  },
  {
    schemaVersion: 1,
    id: "medieval-city-cathedral-approach",
    title: "Medieval City",
    prompt: "A slow cinematic approach through a medieval market street toward a cathedral square.",
    environment: {domain: "architectural", profile: "medieval-city"},
    timeline: {fps: 30, durationInFrames: 450},
    output: {width: 1920, height: 1080},
    cameraPath: {
      positionPoints: [
        [0, 4.2, 27],
        [-0.9, 4.5, 14],
        [0.9, 4.65, 1],
        [0.2, 5.1, -15],
        [7.2, 6.4, -19],
      ],
      lookAtPoints: [
        [0, 4.5, -5],
        [0, 5.6, -19],
        [0, 9.0, -37],
        [0, 10.2, -55],
      ],
      easing: "smoothstep",
    },
  },
  {
    schemaVersion: 1,
    id: "orbital-hangar-inspection",
    title: "Orbital Hangar",
    prompt: "An inspection dolly enters an orbital maintenance bay and reveals a suspended cargo shuttle.",
    environment: {domain: "industrial", profile: "orbital-hangar"},
    timeline: {fps: 30, durationInFrames: 450},
    output: {width: 1920, height: 1080},
    cameraPath: {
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
] as const satisfies readonly SceneRecipe[];

export const medievalCityRecipe = sceneRecipeExamples[1];
export const forestValleyRecipe = sceneRecipeExamples[0];
export const medievalCityRecipe = sceneRecipeExamples[1];
export const orbitalHangarRecipe = sceneRecipeExamples[2];
