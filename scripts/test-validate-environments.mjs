import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DEFAULT_FOREST_CONFIG } from "../src/compositions/forest-environment-v1/forest-config.ts";
import { validateForestConfig } from "../src/compositions/forest-environment-v1/forest-config-validation.ts";
import {
  compositionIdForDirectory,
  compositionRegistrationIssues,
  extractRemotionCompositionIds,
  identifyEnvironmentValidator,
  validateAssetManifest,
} from "./environment-validation-helpers.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const validatorScript = path.join(root, "scripts/validate-environments.mjs");
const readJson = async (relative) => JSON.parse(await readFile(path.join(root, relative), "utf8"));
const catalogue = await readJson("src/shared/assets/catalogue.json");
const manifest = await readJson("src/compositions/forest-environment-v1/assets.json");
const options = {
  catalogueIds: new Set(Object.keys(catalogue)),
  compositionAssetIds: new Set(manifest.assets),
};
const copy = () => structuredClone(DEFAULT_FOREST_CONFIG);

test("valid default forest config passes shared, forest and asset validation", () => {
  assert.deepEqual(validateForestConfig(DEFAULT_FOREST_CONFIG, options), []);
});

test("environment contract discovery supports custom forest config filenames such as Snowy Pine", () => {
  const snowyConfigSource = 'import { DEFAULT_FOREST_CONFIG, type ForestConfig } from "../forest-environment-v1/forest-config"; export const SNOWY_PINE_CONFIG: ForestConfig = DEFAULT_FOREST_CONFIG;';
  assert.equal(identifyEnvironmentValidator(snowyConfigSource).exportName, "validateForestConfig");
  assert.equal(compositionIdForDirectory("snowy-pine-forest"), "SnowyPineForest");
  assert.equal(compositionIdForDirectory("forest-environment-v1"), "ForestEnvironmentV1");
});

test("unregistered composition is detected even when its component export exists", () => {
  const source = "export const SnowyPineForest = () => null;";
  const errors = compositionRegistrationIssues({
    directory: "snowy-pine-forest",
    compositionId: "SnowyPineForest",
    sourceFiles: [source],
    registeredIds: extractRemotionCompositionIds('<Composition id="ForestEnvironmentV1" component={ForestEnvironmentV1} />'),
  });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].file, "src/Root.tsx");
  assert.match(errors[0].message, /SnowyPineForest/);
});

test("manifest validator catches missing catalogue IDs, malformed IDs and duplicates", () => {
  const result = validateAssetManifest(
    { assets: ["valid/tree", "missing/tree", "", "valid/tree"] },
    new Set(["valid/tree"]),
    "src/compositions/example/assets.json",
  );
  assert.ok(result.issues.some((issue) => issue.message.includes("missing/tree")));
  assert.ok(result.issues.some((issue) => issue.message.includes("non-empty string")));
  assert.ok(result.issues.some((issue) => issue.message.includes("duplicate ID")));
});

test("invalid density acceptance, count, attempts and spacing are all reported", () => {
  const config = copy();
  config.scatterLayers.canopy.densityAcceptance.multiplier = 1.25;
  config.scatterLayers.canopy.count = 50000;
  config.scatterLayers.canopy.attempts = 10;
  config.scatterLayers.canopy.neighbourCells = 0;
  const errors = validateForestConfig(config, options);
  assert.ok(errors.some((error) => error.includes("densityAcceptance.multiplier") && error.includes("1")));
  assert.ok(errors.some((error) => error.includes("attempts must be at least")));
  assert.ok(errors.some((error) => error.includes("neighbourCells is too small")));
  assert.ok(errors.some((error) => error.includes("count exceeds the approximate spacing capacity")));
});

test("missing catalogue and manifest asset IDs are reported together", () => {
  const config = copy();
  config.assets.coniferModels[0] = "missing-pack/missing-pine";
  const errors = validateForestConfig(config, options);
  assert.ok(errors.some((error) => error.includes("missing from the shared catalogue: missing-pack/missing-pine")));
  assert.ok(errors.some((error) => error.includes("missing from this composition's assets.json manifest: missing-pack/missing-pine")));
});

test("multiple independent asset and scatter errors are aggregated in one validation call", () => {
  const config = copy();
  config.assets.coniferModels[0] = "missing-pack/pine";
  config.scatterLayers.canopy.densityAcceptance.multiplier = 1.5;
  config.scatterLayers.canopy.attempts = 1;
  const errors = validateForestConfig(config, options);
  assert.ok(errors.length >= 4, errors.join("\n"));
  assert.ok(errors.some((error) => error.includes("densityAcceptance.multiplier")));
  assert.ok(errors.some((error) => error.includes("attempts must be at least")));
  assert.ok(errors.some((error) => error.includes("missing from the shared catalogue")));
  assert.ok(errors.some((error) => error.includes("assets.json manifest")));
});

test("forest, desert and village environments have config, validator and manifest sources", async () => {
  for (const [directory, configFile, validatorFile] of [
    ["forest-environment-v1", "forest-config.ts", "forest-config-validation.ts"],
    ["desert-environment-v1", "desert-config.ts", "desert-config-validation.ts"],
    ["village-environment-v1", "village-config.ts", "village-config-validation.ts"],
  ]) {
    await readFile(path.join(root, "src/compositions", directory, configFile), "utf8");
    await readFile(path.join(root, "src/compositions", directory, validatorFile), "utf8");
    const assets = await readJson(`src/compositions/${directory}/assets.json`);
    assert.ok(Array.isArray(assets.assets) && assets.assets.length > 0, directory);
  }
});

test("the TypeScript check detects missing module imports", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "environment-tscheck-"));
  const probe = path.join(tempDir, "missing-import.ts");
  try {
    await writeFile(probe, 'import missing from "./definitely-not-present";\nexport default missing;\n');
    const result = spawnSync("npx", [
      "tsc", "--noEmit", "--pretty", "false", "--module", "esnext",
      "--moduleResolution", "bundler", "--target", "es2022", "--skipLibCheck", probe,
    ], { cwd: root, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, /TS2307/);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("SnowyPineForest command validates the actual config and manifest snapshot from its source branch", async () => {
  const configSource = await readFile(path.join(root, "scripts/fixtures/snowy-pine-config.ts"), "utf8");
  const assetManifest = await readJson("scripts/fixtures/snowy-pine-assets.json");
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "snowy-pine-validation-"));
  const fixtureDir = path.join(tempRoot, "src/compositions/snowy-pine-forest");
  const forestDir = path.join(tempRoot, "src/compositions/forest-environment-v1");
  const sharedAssetsDir = path.join(tempRoot, "src/shared/assets");
  try {
    await mkdir(fixtureDir, { recursive: true });
    await mkdir(forestDir, { recursive: true });
    await mkdir(sharedAssetsDir, { recursive: true });
    await writeFile(path.join(tempRoot, "src/Root.tsx"), '<Composition id="SnowyPineForest" component={SnowyPineForest} />\n');
    await writeFile(path.join(sharedAssetsDir, "catalogue.json"), JSON.stringify(catalogue));
    await writeFile(path.join(fixtureDir, "assets.json"), JSON.stringify(assetManifest));
    await writeFile(path.join(fixtureDir, "SnowyPineForest.tsx"), "export const SnowyPineForest = () => null;\n");
    const forestConfigUrl = pathToFileURL(path.join(root, "src/compositions/forest-environment-v1/forest-config.ts")).href;
    const adjustedConfig = configSource.replace(
      '"../forest-environment-v1/forest-config"',
      JSON.stringify(forestConfigUrl),
    );
    await writeFile(path.join(fixtureDir, "snowy-pine-config.ts"), adjustedConfig);
    const result = spawnSync(process.execPath, [
      "--experimental-strip-types", validatorScript, "--root", tempRoot, "SnowyPineForest", "--skip-types",
    ], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /snowy-pine-forest\/snowy-pine-config\.ts \(forest\)/);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
