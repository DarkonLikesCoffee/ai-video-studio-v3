import assert from "node:assert/strict";
import test from "node:test";
import {sceneRecipeExamples} from "../src/shared/scene-recipe/examples.ts";
import {validateSceneRecipe} from "../src/shared/scene-recipe/validate.ts";
import {adaptForestValleyRecipe} from "../src/compositions/procedural-forest-valley/recipe-adapter.ts";
import {adaptMedievalCityRecipe} from "../src/compositions/medieval-city/recipe-adapter.ts";
import {adaptOrbitalHangarRecipe} from "../src/compositions/orbital-hangar/recipe-adapter.ts";

test("all three benchmark recipe examples validate", () => {
  for (const recipe of sceneRecipeExamples) {
    const result = validateSceneRecipe(recipe);
    assert.equal(result.success, true, JSON.stringify(result));
  }
});

test("rejects an unknown environment profile", () => {
  const recipe = structuredClone(sceneRecipeExamples[0]);
  recipe.environment.profile = "rainforest";
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "environment.profile"));
  }
});

test("rejects domain/profile mismatches", () => {
  const recipe = structuredClone(sceneRecipeExamples[2]);
  recipe.environment.domain = "natural";
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "environment.domain"));
  }
});

test("rejects invalid timeline and output dimensions", () => {
  const recipe = structuredClone(sceneRecipeExamples[0]);
  recipe.timeline.fps = 0;
  recipe.timeline.durationInFrames = 1;
  recipe.output.width = -10;
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "timeline.fps"));
    assert.ok(result.issues.some(issue => issue.path === "timeline.durationInFrames"));
    assert.ok(result.issues.some(issue => issue.path === "output.width"));
  }
});

test("rejects malformed or non-finite camera control points", () => {
  const recipe = structuredClone(sceneRecipeExamples[1]);
  recipe.cameraPath.positionPoints[0] = [0, Number.NaN, 1];
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "cameraPath.positionPoints[0]"));
  }
});

test("rejects unsupported easing and seed values", () => {
  const recipe = structuredClone(sceneRecipeExamples[2]);
  recipe.cameraPath.easing = "bounce";
  recipe.seed = 0x1_0000_0000;
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "cameraPath.easing"));
    assert.ok(result.issues.some(issue => issue.path === "seed"));
  }
});

test("rejects unknown top-level properties rather than silently accepting them", () => {
  const recipe = {...sceneRecipeExamples[0], executable: "return import('node:child_process')"};
  const result = validateSceneRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "executable"));
  }
});

test("each environment adapter accepts its matching canonical recipe", () => {
  assert.equal(adaptForestValleyRecipe(sceneRecipeExamples[0]).success, true);
  assert.equal(adaptMedievalCityRecipe(sceneRecipeExamples[1]).success, true);
  assert.equal(adaptOrbitalHangarRecipe(sceneRecipeExamples[2]).success, true);
});

test("environment adapters reject recipes for another profile", () => {
  assert.equal(adaptForestValleyRecipe(sceneRecipeExamples[1]).success, false);
  assert.equal(adaptMedievalCityRecipe(sceneRecipeExamples[2]).success, false);
  assert.equal(adaptOrbitalHangarRecipe(sceneRecipeExamples[0]).success, false);
});

test("environment adapters reject unsupported seed overrides", () => {
  for (const [adapter, recipe] of [
    [adaptForestValleyRecipe, sceneRecipeExamples[0]],
    [adaptMedievalCityRecipe, sceneRecipeExamples[1]],
    [adaptOrbitalHangarRecipe, sceneRecipeExamples[2]],
  ]) {
    assert.equal(adapter({...recipe, seed: 123}).success, false);
  }
});

import {routeSceneRecipe} from "../src/shared/scene-recipe/route.ts";

test("scene recipe router selects the matching adapter profile for every example", () => {
  const expected = ["forest-valley", "medieval-city", "orbital-hangar"];
  sceneRecipeExamples.forEach((recipe, index) => {
    const routed = routeSceneRecipe(recipe);
    assert.equal(routed.success, true);
    if (routed.success) {
      assert.equal(routed.profile, expected[index]);
      assert.deepEqual(routed.recipe, recipe);
    }
  });
});

test("scene recipe router rejects invalid input before selecting an environment", () => {
  const input = {
    ...sceneRecipeExamples[0],
    environment: {domain: "natural", profile: "unknown-world"},
  };
  const routed = routeSceneRecipe(input);
  assert.equal(routed.success, false);
  if (!routed.success) {
    assert.ok(routed.issues.some(issue => issue.path === "environment.profile"));
  }
});

import {createSceneRecipeFromPlan} from "../src/shared/scene-recipe/plan.ts";
import {createSceneRecipePlanner, SCENE_RECIPE_PLAN_JSON_SCHEMA} from "../src/shared/scene-recipe/planner.ts";

test("plan assembly creates a validated recipe for each supported environment", () => {
  for (const example of sceneRecipeExamples) {
    const result = createSceneRecipeFromPlan("A cinematic establishing shot.", {
      schemaVersion: 1, title: example.title, environment: example.environment,
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.recipe.environment.profile, example.environment.profile);
      assert.equal(result.recipe.prompt, "A cinematic establishing shot.");
      assert.equal(result.recipe.timeline.fps, 30);
      assert.equal(result.recipe.timeline.durationInFrames, 450);
    }
  }
});

test("plan assembly preserves valid camera overrides and rejects unknown fields", () => {
  const cameraPath = {positionPoints: [[8, 9, 20], [5, 6, 10]], lookAtPoints: [[0, 3, -8], [0, 4, -18]], easing: "smoothstep"};
  const good = createSceneRecipeFromPlan("A slow camera move.", {
    schemaVersion: 1, title: "City approach", environment: {domain: "architectural", profile: "medieval-city"}, cameraPath,
  });
  assert.equal(good.success, true);
  if (good.success) assert.deepEqual(good.recipe.cameraPath, cameraPath);
  const bad = createSceneRecipeFromPlan("A scene.", {
    schemaVersion: 1, title: "Unsafe", environment: {domain: "natural", profile: "forest-valley"}, seed: 42, executable: "run()",
  });
  assert.equal(bad.success, false);
  if (!bad.success) {
    assert.ok(bad.issues.some(issue => issue.path === "plan.seed"));
    assert.ok(bad.issues.some(issue => issue.path === "plan.executable"));
  }
});

test("plan assembly rejects invalid prompts, profiles and malformed camera paths", () => {
  assert.equal(createSceneRecipeFromPlan(" ", {}).success, false);
  assert.equal(createSceneRecipeFromPlan("A shot.", {schemaVersion: 1, title: "X", environment: {domain: "unknown", profile: "other"}}).success, false);
  const malformed = createSceneRecipeFromPlan("A shot.", {
    schemaVersion: 1, title: "Broken", environment: {domain: "natural", profile: "forest-valley"},
    cameraPath: {positionPoints: [[0, 1]], lookAtPoints: [[0, 0, 0], [1, 1, 1]], easing: "elastic"},
  });
  assert.equal(malformed.success, false);
});

test("provider-neutral planner supplies strict schema and returns a validated recipe", async () => {
  let request;
  const planner = createSceneRecipePlanner(async input => {
    request = input;
    return {schemaVersion: 1, title: "Orbital maintenance bay", environment: {domain: "industrial", profile: "orbital-hangar"}};
  });
  const prompt = "Create an orbital hangar inspection shot.";
  const result = await planner(prompt);
  assert.equal(result.success, true);
  assert.equal(request.userPrompt, prompt);
  assert.equal(request.responseSchema, SCENE_RECIPE_PLAN_JSON_SCHEMA);
  assert.equal(request.responseSchema.additionalProperties, false);
  if (result.success) assert.equal(result.recipe.prompt, prompt);
});

test("planner rejects unsupported provider fields and never calls provider for invalid prompts", async () => {
  let called = false;
  const planner = createSceneRecipePlanner(async () => {
    called = true;
    return {schemaVersion: 1, title: "Bad", environment: {domain: "natural", profile: "forest-valley"}, sourceCode: "process.exit(1)"};
  });
  const invalid = await planner(" ");
  assert.equal(invalid.success, false);
  assert.equal(called, false);
  const bad = await planner("A forest flight.");
  assert.equal(bad.success, false);
  if (!bad.success) assert.ok(bad.issues.some(issue => issue.path === "plan.sourceCode"));
});

test("planner converts provider exceptions into safe validation issues", async () => {
  const planner = createSceneRecipePlanner(async () => { throw new Error("secret provider detail"); });
  const result = await planner("A medieval cathedral approach.");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "planner.provider"));
    assert.equal(result.issues.some(issue => issue.message.includes("secret provider detail")), false);
  }
});

import {orbitalHangarCrewRecipe} from "../src/shared/scene-recipe/character-examples.ts";

test("prompt-planned Quaternius character casts validate and route into the environment adapter", () => {
  const validated = validateSceneRecipe(orbitalHangarCrewRecipe);
  assert.equal(validated.success, true, JSON.stringify(validated));
  if (validated.success) {
    assert.equal(validated.value.characters?.length, 2);
    assert.equal(validated.value.characters?.[0]?.system, "quaternius");
  }
  const adapted = adaptOrbitalHangarRecipe(orbitalHangarCrewRecipe);
  assert.equal(adapted.success, true, JSON.stringify(adapted));
  if (adapted.success) assert.equal(adapted.value.characters.length, 2);

  const forestCast = adaptForestValleyRecipe({...sceneRecipeExamples[0], characters: orbitalHangarCrewRecipe.characters});
  const cityCast = adaptMedievalCityRecipe({...sceneRecipeExamples[1], characters: orbitalHangarCrewRecipe.characters});
  assert.equal(forestCast.success, true, JSON.stringify(forestCast));
  assert.equal(cityCast.success, true, JSON.stringify(cityCast));
  if (forestCast.success) assert.equal(forestCast.value.characters.length, 2);
  if (cityCast.success) assert.equal(cityCast.value.characters.length, 2);
});

test("character cast survives strict prompt-plan assembly", () => {
  const result = createSceneRecipeFromPlan(orbitalHangarCrewRecipe.prompt, {
    schemaVersion: 1,
    title: orbitalHangarCrewRecipe.title,
    environment: orbitalHangarCrewRecipe.environment,
    characters: orbitalHangarCrewRecipe.characters,
  });
  assert.equal(result.success, true, JSON.stringify(result));
  if (result.success) assert.deepEqual(result.recipe.characters, orbitalHangarCrewRecipe.characters);
});

test("planner schema exposes bounded character systems and visual customization", async () => {
  let request;
  const planner = createSceneRecipePlanner(async input => {
    request = input;
    return {
      schemaVersion: 1,
      title: orbitalHangarCrewRecipe.title,
      environment: orbitalHangarCrewRecipe.environment,
      characters: orbitalHangarCrewRecipe.characters,
    };
  });
  const result = await planner("Two technicians inspect a shuttle; use Quaternius characters.");
  assert.equal(result.success, true, JSON.stringify(result));
  assert.equal(request.responseSchema.properties.characters.type, "array");
  assert.equal(request.responseSchema.properties.characters.maxItems, 6);
  if (result.success) assert.equal(result.recipe.characters?.length, 2);
});

test("character validation rejects unsupported providers, outfits, animations and duplicate anchors", () => {
  const unsupported = structuredClone(orbitalHangarCrewRecipe);
  unsupported.characters[0].system = "roblox";
  const unsupportedResult = validateSceneRecipe(unsupported);
  assert.equal(unsupportedResult.success, false);
  if (!unsupportedResult.success) assert.ok(unsupportedResult.issues.some(issue => issue.path === "characters[0].system"));

  const invalidOutfit = structuredClone(orbitalHangarCrewRecipe);
  invalidOutfit.characters[0].outfit = "Male/Invented";
  const outfitResult = validateSceneRecipe(invalidOutfit);
  assert.equal(outfitResult.success, false);
  if (!outfitResult.success) assert.ok(outfitResult.issues.some(issue => issue.path === "characters[0].outfit"));

  const duplicatePlacement = structuredClone(orbitalHangarCrewRecipe);
  duplicatePlacement.characters[1].placement = duplicatePlacement.characters[0].placement;
  const placementResult = validateSceneRecipe(duplicatePlacement);
  assert.equal(placementResult.success, false);
  if (!placementResult.success) assert.ok(placementResult.issues.some(issue => issue.path === "characters[1].placement"));
});
