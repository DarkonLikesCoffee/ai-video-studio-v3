import { Composition } from "remotion";
import { MadridTrip, MADRID_TRIP_DURATION, FPS, WIDTH, HEIGHT } from "./compositions/madrid-trip";
import { TinyAstronautCrystalCave } from "./compositions/tiny-astronaut-crystal-cave/TinyAstronautCrystalCave";
import { ThreeSmoke } from "./compositions/render-technique-smoke/ThreeSmoke";
import { ImageSmoke } from "./compositions/render-technique-smoke/ImageSmoke";
import { NightTrainThree } from "./compositions/night-train-three";
import { DawnBalloon } from "./compositions/dawn-balloon";
import { ProceduralForestValley } from "./compositions/procedural-forest-valley";
import { ForestEnvironmentV1, ForestConfigurationShowcase } from "./compositions/forest-environment-v1/ForestEnvironmentV1";
import { ForestEnvironmentModelFree } from "./compositions/forest-environment-v1/ForestEnvironmentModelFree";
import { DesertEnvironmentV1 } from "./compositions/desert-environment-v1/DesertEnvironmentV1";
import { VillageEnvironmentV1 } from "./compositions/village-environment-v1/VillageEnvironmentV1";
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
import {AssetOrientationTest, ASSET_ORIENTATION_TEST_DURATION} from "./compositions/asset-orientation-test/AssetOrientationTest";
import {LakesideWaterV1} from "./compositions/lakeside-water-v1/LakesideWaterV1";
import {RiverTerrainReview} from "./compositions/river-terrain-review/RiverTerrainReview";
import {RiverPhase3Review} from "./compositions/river-terrain-review/RiverPhase3Review";
import {RiverLakeJunctionReview} from "./compositions/river-lake-junction-review/RiverLakeJunctionReview";
import {ForestLakeV1} from "./compositions/forest-lake-v1/ForestLakeV1";

export const RemotionRoot = () => (
 <>
  <Composition id="MadridTrip" component={MadridTrip} durationInFrames={MADRID_TRIP_DURATION} fps={FPS} width={WIDTH} height={HEIGHT}/>
  <Composition id="TinyAstronautCrystalCave" component={TinyAstronautCrystalCave} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="ThreeSmoke" component={ThreeSmoke} durationInFrames={150} fps={30} width={1920} height={1080}/>
  <Composition id="ImageSmoke" component={ImageSmoke} durationInFrames={150} fps={30} width={1920} height={1080}/>
  <Composition id="NightTrainThree" component={NightTrainThree} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="DawnBalloon" component={DawnBalloon} durationInFrames={600} fps={30} width={1920} height={1080}/>
  <Composition id="ProceduralForestValley" component={ProceduralForestValley} durationInFrames={450} fps={30} width={1920} height={1080}/>
  <Composition id="ForestEnvironmentV1" component={ForestEnvironmentV1} durationInFrames={5} fps={30} width={1920} height={1080}/>
  <Composition id="ForestConfigurationShowcase" component={ForestConfigurationShowcase} durationInFrames={3} fps={30} width={1920} height={1080}/>
  <Composition id="ForestEnvironmentModelFree" component={ForestEnvironmentModelFree} durationInFrames={4} fps={30} width={1920} height={1080}/>
  <Composition id="DesertEnvironmentV1" component={DesertEnvironmentV1} durationInFrames={1} fps={30} width={1920} height={1080}/>
  <Composition id="VillageEnvironmentV1" component={VillageEnvironmentV1} durationInFrames={1} fps={30} width={1920} height={1080}/>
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
  <Composition id="AssetOrientationTest" component={AssetOrientationTest} durationInFrames={ASSET_ORIENTATION_TEST_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="LakesideWaterV1" component={LakesideWaterV1} durationInFrames={4} fps={30} width={1920} height={1080}/>
  <Composition id="RiverTerrainReview" component={RiverTerrainReview} durationInFrames={5} fps={30} width={1920} height={1080}/>
  <Composition id="RiverPhase3Review" component={RiverPhase3Review} durationInFrames={4} fps={30} width={1920} height={1080}/>
  <Composition id="RiverLakeJunctionReview" component={RiverLakeJunctionReview} durationInFrames={4} fps={30} width={1920} height={1080}/>
  <Composition id="ForestLakeV1" component={ForestLakeV1} durationInFrames={4} fps={30} width={1920} height={1080}/>
 </>
);
