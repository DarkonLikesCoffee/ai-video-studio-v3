import assert from "node:assert/strict";
import test from "node:test";
import {spawnSync} from "node:child_process";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {forestValleyRecipe, medievalCityRecipe, orbitalHangarRecipe, sceneRecipeExamples} from "../src/shared/scene-recipe/examples.ts";
import {adaptForestValleyRecipe} from "../src/compositions/procedural-forest-valley/recipe-adapter.ts";
import {adaptMedievalCityRecipe} from "../src/compositions/medieval-city/recipe-adapter.ts";
import {adaptOrbitalHangarRecipe} from "../src/compositions/orbital-hangar/recipe-adapter.ts";
import {validateSceneRecipe} from "../src/shared/scene-recipe/validate.ts";
import {routeSceneRecipe} from "../src/shared/scene-recipe/route.ts";
import {createSceneRecipeFromPlan} from "../src/shared/scene-recipe/plan.ts";
import {createSceneRecipePlanner, SCENE_RECIPE_PLAN_JSON_SCHEMA} from "../src/shared/scene-recipe/planner.ts";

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

test("Orbital Hangar adapter consumes its supported recipe and camera path", () => {
  const result = adaptOrbitalHangarRecipe(orbitalHangarRecipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath, orbitalHangarRecipe.cameraPath);
  }
});

test("Orbital Hangar adapter rejects other environment profiles", () => {
  const result = adaptOrbitalHangarRecipe(sceneRecipeExamples[1]);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "environment.profile"));
  }
});

test("Orbital Hangar adapter rejects unsupported timeline, output and seed controls", () => {
  const recipe = structuredClone(orbitalHangarRecipe);
  recipe.timeline.durationInFrames = 600;
  recipe.output.width = 1280;
  recipe.seed = 123;
  const result = adaptOrbitalHangarRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "timeline"));
    assert.ok(result.issues.some(issue => issue.path === "output"));
    assert.ok(result.issues.some(issue => issue.path === "seed"));
  }
});

test("Orbital Hangar adapter passes through a supported camera-path override", () => {
  const recipe = structuredClone(orbitalHangarRecipe);
  recipe.cameraPath.positionPoints[0] = [9, 8, 20];
  const result = adaptOrbitalHangarRecipe(recipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath.positionPoints[0], [9, 8, 20]);
  }
});


test("Medieval City adapter consumes its supported recipe and camera path", () => {
  const result = adaptMedievalCityRecipe(medievalCityRecipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath, medievalCityRecipe.cameraPath);
  }
});

test("Medieval City adapter rejects other environment profiles", () => {
  const result = adaptMedievalCityRecipe(sceneRecipeExamples[2]);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "environment.profile"));
  }
});

test("Medieval City adapter rejects unsupported timeline, output and seed controls", () => {
  const recipe = structuredClone(medievalCityRecipe);
  recipe.timeline.durationInFrames = 600;
  recipe.output.width = 1280;
  recipe.seed = 123;
  const result = adaptMedievalCityRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "timeline"));
    assert.ok(result.issues.some(issue => issue.path === "output"));
    assert.ok(result.issues.some(issue => issue.path === "seed"));
  }
});

test("Medieval City adapter passes through a supported camera-path override", () => {
  const recipe = structuredClone(medievalCityRecipe);
  recipe.cameraPath.positionPoints[0] = [3, 5, 29];
  const result = adaptMedievalCityRecipe(recipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath.positionPoints[0], [3, 5, 29]);
  }
});


test("Forest Valley adapter consumes its supported recipe and camera path", () => {
  const result = adaptForestValleyRecipe(forestValleyRecipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath, forestValleyRecipe.cameraPath);
  }
});

test("Forest Valley adapter rejects other environment profiles", () => {
  const result = adaptForestValleyRecipe(sceneRecipeExamples[1]);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "environment.profile"));
  }
});

test("Forest Valley adapter rejects unsupported timeline, output and seed controls", () => {
  const recipe = structuredClone(forestValleyRecipe);
  recipe.timeline.durationInFrames = 600;
  recipe.output.width = 1280;
  recipe.seed = 123;
  const result = adaptForestValleyRecipe(recipe);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "timeline"));
    assert.ok(result.issues.some(issue => issue.path === "output"));
    assert.ok(result.issues.some(issue => issue.path === "seed"));
  }
});

test("Forest Valley adapter passes through a supported camera-path override", () => {
  const recipe = structuredClone(forestValleyRecipe);
  recipe.cameraPath.positionPoints[0] = [21, 15, 30];
  const result = adaptForestValleyRecipe(recipe);
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.value.cameraPath.positionPoints[0], [21, 15, 30]);
  }
});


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


test("scene recipe plan assembly builds a complete recipe for every supported profile", () => {
  const expected = ["forest-valley", "medieval-city", "orbital-hangar"];
  sceneRecipeExamples.forEach((example, index) => {
    const result = createSceneRecipeFromPlan(
      "A quiet cinematic establishing shot.",
      {
        schemaVersion: 1,
        title: example.title,
        environment: example.environment,
      },
    );
    assert.equal(result.success, true);
    if (result.success) {
      const routed = routeSceneRecipe(result.recipe);
      assert.equal(routed.success, true);
      if (routed.success) {
        assert.equal(routed.profile, expected[index]);
      }
      assert.equal(result.recipe.prompt, "A quiet cinematic establishing shot.");
      assert.equal(result.recipe.timeline.fps, 30);
      assert.equal(result.recipe.timeline.durationInFrames, 450);
      assert.deepEqual(result.recipe.output, {width: 1920, height: 1080});
      assert.ok(result.recipe.id.length > 0);
    }
  });
});

test("scene recipe plan assembly preserves a valid camera-path override", () => {
  const cameraPath = {
    positionPoints: [[8, 9, 20], [5, 6, 10]],
    lookAtPoints: [[0, 3, -8], [0, 4, -18]],
    easing: "smoothstep",
  };
  const result = createSceneRecipeFromPlan("A slow camera move.", {
    schemaVersion: 1,
    title: "City approach",
    environment: {domain: "architectural", profile: "medieval-city"},
    cameraPath,
  });
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.recipe.cameraPath, cameraPath);
  }
});

test("scene recipe plan assembly rejects blank prompts and incomplete plans", () => {
  const result = createSceneRecipeFromPlan("   ", {
    schemaVersion: 1,
    title: "",
    environment: {domain: "natural", profile: "forest-valley"},
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "prompt"));
    assert.ok(result.issues.some(issue => issue.path === "plan.title"));
  }
});

test("scene recipe plan assembly rejects unsupported fields and executable content", () => {
  const result = createSceneRecipeFromPlan("A cinematic scene.", {
    schemaVersion: 1,
    title: "Unsafe plan",
    environment: {domain: "natural", profile: "forest-valley"},
    seed: 42,
    executable: "return import('node:child_process')",
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "plan.seed"));
    assert.ok(result.issues.some(issue => issue.path === "plan.executable"));
  }
});

test("scene recipe plan assembly rejects malformed camera paths", () => {
  const result = createSceneRecipeFromPlan("A shot.", {
    schemaVersion: 1,
    title: "Broken path",
    environment: {domain: "natural", profile: "forest-valley"},
    cameraPath: {
      positionPoints: [[0, 1]],
      lookAtPoints: [[0, 0, 0], [1, 1, 1]],
      easing: "elastic",
    },
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "cameraPath.positionPoints"));
    assert.ok(result.issues.some(issue => issue.path === "cameraPath.easing"));
  }
});


test("recipe assembly CLI writes validated Remotion props", async () => {
  const directory = await mkdtemp(join(tmpdir(), "scene-recipe-plan-"));
  const inputPath = join(directory, "plan.json");
  const outputPath = join(directory, "props.json");

  try {
    await writeFile(inputPath, JSON.stringify({
      prompt: "A slow approach toward a medieval cathedral.",
      plan: {
        schemaVersion: 1,
        title: "Cathedral Approach",
        environment: {domain: "architectural", profile: "medieval-city"},
      },
    }), "utf8");

    const result = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "scripts/assemble-scene-recipe.mjs", inputPath, outputPath],
      {encoding: "utf8"},
    );

    assert.equal(result.status, 0, result.stderr);
    const props = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(props.recipe.environment.profile, "medieval-city");
    assert.equal(props.recipe.prompt, "A slow approach toward a medieval cathedral.");
    assert.equal(props.recipe.timeline.durationInFrames, 450);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});


test("provider-neutral scene planner sends a constrained schema and assembles the provider plan", async () => {
  let received;
  const planner = createSceneRecipePlanner(async request => {
    received = request;
    return {
      schemaVersion: 1,
      title: "Orbital maintenance bay",
      environment: {domain: "industrial", profile: "orbital-hangar"},
    };
  });

  const prompt = "Create an orbital hangar inspection shot.";
  const result = await planner(prompt);

  assert.equal(result.success, true);
  assert.equal(received.userPrompt, prompt);
  assert.equal(received.systemPrompt.includes("Never generate executable JavaScript or TypeScript."), true);
  assert.deepEqual(received.responseSchema, SCENE_RECIPE_PLAN_JSON_SCHEMA);
  assert.equal(received.responseSchema.additionalProperties, false);
  if (result.success) {
    assert.equal(result.recipe.environment.profile, "orbital-hangar");
    assert.equal(result.recipe.prompt, prompt);
  }
});

test("provider-neutral scene planner rejects unsupported provider fields", async () => {
  const planner = createSceneRecipePlanner(async () => ({
    schemaVersion: 1,
    title: "Unsafe plan",
    environment: {domain: "natural", profile: "forest-valley"},
    seed: 123,
    sourceCode: "process.exit(1)",
  }));

  const result = await planner("A forest valley flight.");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "plan.seed"));
    assert.ok(result.issues.some(issue => issue.path === "plan.sourceCode"));
  }
});

test("provider-neutral scene planner does not call the provider for invalid prompts", async () => {
  let called = false;
  const planner = createSceneRecipePlanner(async () => {
    called = true;
    return {};
  });

  const result = await planner("   ");
  assert.equal(result.success, false);
  assert.equal(called, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "prompt"));
  }
});

test("provider-neutral scene planner converts provider failures into validation issues", async () => {
  const planner = createSceneRecipePlanner(async () => {
    throw new Error("provider internal detail");
  });

  const result = await planner("A medieval cathedral approach.");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.issues.some(issue => issue.path === "planner.provider"));
    assert.equal(
      result.issues.some(issue => issue.message.includes("provider internal detail")),
      false,
    );
  }
});
