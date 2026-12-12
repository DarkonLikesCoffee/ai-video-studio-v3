import React from "react";
import {QuaterniusCharacter} from "./quaternius/QuaterniusCharacter";
import {
  quaterniusSelectionToConfig,
  type CharacterSceneProfile,
  type CharacterSystemSelection,
  type CharacterPlacement,
} from "./recipe";

type Transform = {
  position: [number, number, number];
  rotationY: number;
  scale: number;
};

const placements: Record<CharacterSceneProfile, Record<CharacterPlacement, Transform>> = {
  "forest-valley": {
    "foreground-left": {position: [-4.7, 0.32, 13], rotationY: 0.25, scale: 1.22},
    "foreground-center": {position: [0.1, 0.25, 16], rotationY: 0, scale: 1.28},
    "foreground-right": {position: [4.7, 0.32, 13], rotationY: -0.25, scale: 1.22},
    "midground-left": {position: [-4.5, 0.3, -7], rotationY: 0.25, scale: 1.02},
    "midground-center": {position: [0, 0.23, -11], rotationY: 0, scale: 1.04},
    "midground-right": {position: [4.5, 0.3, -7], rotationY: -0.25, scale: 1.02},
  },
  "medieval-city": {
    "foreground-left": {position: [-2.3, 0.06, 16], rotationY: 0.1, scale: 1.18},
    "foreground-center": {position: [0, 0.06, 19], rotationY: 0, scale: 1.22},
    "foreground-right": {position: [2.3, 0.06, 16], rotationY: -0.1, scale: 1.18},
    "midground-left": {position: [-2.1, 0.06, -2], rotationY: 0.1, scale: 1.0},
    "midground-center": {position: [0, 0.06, -7], rotationY: 0, scale: 1.02},
    "midground-right": {position: [2.1, 0.06, -2], rotationY: -0.1, scale: 1.0},
  },
  "orbital-hangar": {
    "foreground-left": {position: [-5.6, 0.08, -8], rotationY: 0.2, scale: 1.36},
    "foreground-center": {position: [0, 0.08, -7], rotationY: 0, scale: 1.4},
    "foreground-right": {position: [5.6, 0.08, -8], rotationY: -0.2, scale: 1.36},
    "midground-left": {position: [-5.2, 0.08, -17], rotationY: 0.2, scale: 1.12},
    "midground-center": {position: [0, 0.08, -19], rotationY: 0, scale: 1.14},
    "midground-right": {position: [5.2, 0.08, -17], rotationY: -0.2, scale: 1.12},
  },
};

/** Renders declarative cast entries inside the active environment's Three.js scene. */
export const RecipeCharacterCast: React.FC<{
  characters?: readonly CharacterSystemSelection[] | undefined;
  profile: CharacterSceneProfile;
}> = ({characters = [], profile}) => (
  <>
    {characters.map((character) => {
      if (character.system !== "quaternius") return null;
      const transform = placements[profile][character.placement];
      return (
        <QuaterniusCharacter
          key={character.id}
          config={quaterniusSelectionToConfig(character)}
          position={transform.position}
          rotation={[0, transform.rotationY, 0]}
          scale={transform.scale}
        />
      );
    })}
  </>
);
