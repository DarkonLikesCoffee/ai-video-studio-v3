import type {SceneRecipe} from "./types";
import {orbitalHangarRecipe} from "./examples";

/** Benchmark recipe proving that a natural-language plan can carry a rendered character cast. */
export const orbitalHangarCrewRecipe = {
  ...orbitalHangarRecipe,
  id: "orbital-hangar-with-crew",
  title: "Orbital Hangar Crew",
  prompt: "Two technicians inspect a cargo shuttle inside a futuristic orbital hangar.",
  characters: [
    {
      system: "quaternius",
      id: "chief-engineer",
      name: "Chief Engineer",
      description: "An experienced male spacecraft engineer wearing a practical yellow maintenance uniform.",
      outfit: "Male/Worker",
      animation: "Interact",
      placement: "foreground-left",
      skinTone: "#b97856",
      hairColor: "#28201a",
    },
    {
      system: "quaternius",
      id: "shuttle-pilot",
      name: "Shuttle Pilot",
      description: "A female shuttle pilot in a modern dark flight suit with a confident, approachable presence.",
      outfit: "Female/SciFi",
      animation: "Wave",
      placement: "foreground-right",
      skinTone: "#8c5a3b",
      hairColor: "#181317",
    },
  ],
} as const satisfies SceneRecipe;
