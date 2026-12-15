import { Composition } from "remotion";
import { MadridTrip, MADRID_TRIP_DURATION, FPS, WIDTH, HEIGHT } from "./compositions/madrid-trip";
import { TinyAstronautCrystalCave } from "./compositions/tiny-astronaut-crystal-cave/TinyAstronautCrystalCave";
import { ThreeSmoke } from "./compositions/render-technique-smoke/ThreeSmoke";
import { ImageSmoke } from "./compositions/render-technique-smoke/ImageSmoke";
import { NightTrainThree } from "./compositions/night-train-three";
import { DawnBalloon } from "./compositions/dawn-balloon";
import { ProceduralForestValley } from "./compositions/procedural-forest-valley";
import { MedievalCity } from "./compositions/medieval-city/MedievalCity";
import { OrbitalHangar } from "./compositions/orbital-hangar/OrbitalHangar";
import {SceneRecipeComposition} from "./compositions/scene-recipe/SceneRecipe";
import {CharacterCastRecipeDemo} from "./compositions/character-cast-recipe/CharacterCastRecipeDemo";
import {TrigonometryCircle, TRIGONOMETRY_DURATION, FPS as TRIGONOMETRY_FPS} from "./compositions/trigonometry-circle";
import {BlackHole, BLACK_HOLE_DURATION, BLACK_HOLE_FPS} from "./compositions/black-hole";
import {QuaterniusCharacterShowcase, QUATERNIUS_SHOWCASE_DURATION} from "./compositions/quaternius-character-showcase/QuaterniusCharacterShowcase";
import {BicepsRoutine, BICEPS_ROUTINE_DURATION, BICEPS_ROUTINE_FPS} from "./compositions/biceps-routine";
import {CaptionTest, CAPTION_TEST_DURATION, CAPTION_TEST_FPS} from "./compositions/caption-test";
import {TinyTown, TINY_TOWN_DURATION} from "./compositions/tiny-town/TinyTown";
import {HorseForestAssetTest, HORSE_FOREST_DURATION} from "./compositions/horse-forest-asset-test/HorseForestAssetTest";
import {AssetOrientationTest, ASSET_ORIENTATION_TEST_DURATION} from "./compositions/asset-orientation-test/AssetOrientationTest";

export const RemotionRoot = () => (
 <>
  <Composition id="MadridTrip" component={MadridTrip} durationInFrames={MADRID_TRIP_DURATION} fps={FPS} width={WIDTH} height={HEIGHT}/>
  <Composition id="TinyAstronautCrystalCave" component={TinyAstronautCrystalCave} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="ThreeSmoke" component={ThreeSmoke} durationInFrames={150} fps={30} width={1920} height={1080}/>
  <Composition id="ImageSmoke" component={ImageSmoke} durationInFrames={150} fps={30} width={1920} height={1080}/>
  <Composition id="NightTrainThree" component={NightTrainThree} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="DawnBalloon" component={DawnBalloon} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="ProceduralForestValley" component={ProceduralForestValley} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="MedievalCity" component={MedievalCity} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="OrbitalHangar" component={OrbitalHangar} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="SceneRecipe" component={SceneRecipeComposition} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="CharacterCastRecipeDemo" component={CharacterCastRecipeDemo} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="TrigonometryCircle" component={TrigonometryCircle} durationInFrames={TRIGONOMETRY_DURATION} fps={TRIGONOMETRY_FPS} width={1920} height={1080}/>
  <Composition id="BlackHole" component={BlackHole} durationInFrames={BLACK_HOLE_DURATION} fps={BLACK_HOLE_FPS} width={1920} height={1080}/>
  <Composition id="BicepsRoutine" component={BicepsRoutine} durationInFrames={BICEPS_ROUTINE_DURATION} fps={BICEPS_ROUTINE_FPS} width={1080} height={1920}/>
  <Composition id="QuaterniusCharacterShowcase" component={QuaterniusCharacterShowcase} durationInFrames={QUATERNIUS_SHOWCASE_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="CaptionTest" component={CaptionTest} durationInFrames={CAPTION_TEST_DURATION} fps={CAPTION_TEST_FPS} width={1080} height={1920}/>
  <Composition id="TinyTown" component={TinyTown} durationInFrames={TINY_TOWN_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="TinyTownFrontView" component={TinyTown} defaultProps={{cameraAngle:"front"}} durationInFrames={TINY_TOWN_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="TinyTownSideView" component={TinyTown} defaultProps={{cameraAngle:"side"}} durationInFrames={TINY_TOWN_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="TinyTownElevatedView" component={TinyTown} defaultProps={{cameraAngle:"elevated"}} durationInFrames={TINY_TOWN_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="HorseForestAssetTest" component={HorseForestAssetTest} durationInFrames={HORSE_FOREST_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="HorseNegativeZ" component={AssetOrientationTest} defaultProps={{animal:"horse",direction:"negative-z"}} durationInFrames={ASSET_ORIENTATION_TEST_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="HorsePositiveX" component={AssetOrientationTest} defaultProps={{animal:"horse",direction:"positive-x"}} durationInFrames={ASSET_ORIENTATION_TEST_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="FoxNegativeZ" component={AssetOrientationTest} defaultProps={{animal:"fox",direction:"negative-z"}} durationInFrames={ASSET_ORIENTATION_TEST_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="FoxPositiveX" component={AssetOrientationTest} defaultProps={{animal:"fox",direction:"positive-x"}} durationInFrames={ASSET_ORIENTATION_TEST_DURATION} fps={30} width={1920} height={1080}/>
 </>
);
