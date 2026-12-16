#!/usr/bin/env node
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import {
  compositionIdForDirectory,
  compositionRegistrationIssues,
  extractRemotionCompositionIds,
  identifyEnvironmentValidator,
  validateAssetManifest,
} from "./environment-validation-helpers.mjs";

const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
let root = scriptRoot;
let targetArg;
let skipTypes = false;
let includeAll = false;
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--root") { root = path.resolve(args[index + 1]); index += 1; }
  else if (arg.startsWith("--root=")) root = path.resolve(arg.slice("--root=".length));
  else if (arg === "--skip-types") skipTypes = true;
  else if (arg === "--all") includeAll = true;
  else if (!arg.startsWith("--") && targetArg === undefined) targetArg = arg;
}
includeAll ||= targetArg === undefined;

const report = [];
const fail = (file, message) => report.push({ file, message });
const read = async (file) => readFile(path.join(root, file), "utf8");
const exists = async (file) => {
  try { await readFile(path.join(root, file)); return true; }
  catch { return false; }
};
const fileExists = async (file) => {
  try { await readFile(file); return true; }
  catch { return false; }
};
const parseJson = async (file) => {
  try { return JSON.parse(await read(file)); }
  catch (error) {
    fail(file, `invalid JSON: ${error.message}`);
    return null;
  }
};

const rootSource = await read("src/Root.tsx");
const registeredIds = extractRemotionCompositionIds(rootSource);
const catalogue = await parseJson("src/shared/assets/catalogue.json") ?? {};
const catalogueIds = new Set(Object.keys(catalogue));
const compositionsRoot = path.join(root, "src/compositions");
const directories = (await readdir(compositionsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const discovered = [];
for (const directory of directories) {
  const relative = `src/compositions/${directory}`;
  const files = await readdir(path.join(root, relative), { withFileTypes: true });
  const configFiles = files.filter((entry) => entry.isFile() && entry.name.endsWith("-config.ts"));
  for (const entry of configFiles) {
    const configPath = `${relative}/${entry.name}`;
    const configSource = await read(configPath);
    const validator = identifyEnvironmentValidator(configSource);
    if (!validator) {
      fail(configPath, "cannot identify an existing environment config contract; import ForestConfig, DesertConfig, or VillageConfig");
      continue;
    }
    const manifestPath = `${relative}/assets.json`;
    const validatorPath = validator.path;
    if (!(await exists(manifestPath))) {
      fail(manifestPath, "environment composition is missing its assets.json manifest");
      continue;
    }
    if (!(await fileExists(path.join(scriptRoot, validatorPath)))) {
      fail(validatorPath, `required ${validator.kind} config validator does not exist`);
      continue;
    }
    discovered.push({ directory, relative, configPath, configSource, manifestPath, validatorPath, ...validator });
  }
}

const slugTarget = targetArg?.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const selected = includeAll
  ? discovered
  : discovered.filter((item) =>
      item.directory === targetArg ||
      item.directory === slugTarget ||
      item.directory.replace(/-environment-v1$/, "") === targetArg.toLowerCase()
    );

if (!includeAll && selected.length === 0) {
  fail(targetArg, "no environment config found; expected a *-config.ts file importing ForestConfig, DesertConfig, or VillageConfig");
}

for (const item of selected) {
  const { directory, relative, configPath, manifestPath, validatorPath, exportName } = item;
  const manifest = await parseJson(manifestPath);
  const { assetIds: manifestIds, issues: manifestIssues } =
    validateAssetManifest(manifest, catalogueIds, manifestPath);
  for (const issue of manifestIssues) fail(issue.file, issue.message);

  // The composition config and shared validator are imported without evaluating scene code or assets.
  try {
    const configModule = await import(pathToFileURL(path.join(root, configPath)).href);
    const validatorModule = await import(pathToFileURL(path.join(scriptRoot, validatorPath)).href);
    const configExport = Object.keys(configModule).find((key) => key.endsWith("_CONFIG"));
    if (!configExport) {
      fail(configPath, "could not find an exported *_CONFIG value to validate");
    } else if (typeof validatorModule[exportName] !== "function") {
      fail(validatorPath, `expected exported function ${exportName}`);
    } else {
      const errors = validatorModule[exportName](configModule[configExport], {
        catalogueIds,
        compositionAssetIds: manifestIds,
      });
      for (const message of errors) fail(configPath, message);
    }
  } catch (error) {
    fail(configPath, `could not load configuration/validator: ${error.message}`);
  }

  const sourceFiles = await filesForComposition(await readdir(path.join(root, relative), { withFileTypes: true }), relative, read);
  const compositionId = compositionIdForDirectory(directory);
  const registrationIssues = compositionRegistrationIssues({
    directory,
    compositionId,
    sourceFiles,
    registeredIds,
  });
  for (const issue of registrationIssues) fail(issue.file, issue.message);
}

function filesForComposition(entries, relative, readFileText) {
  return Promise.all(entries
    .filter((entry) => entry.isFile() && /\.(tsx?|jsx?)$/.test(entry.name))
    .map((entry) => readFileText(`${relative}/${entry.name}`)));
}

if (!skipTypes) {
  const result = spawnSync("npx", ["tsc", "--noEmit", "--pretty", "false"], {
    cwd: root, encoding: "utf8", shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    for (const line of `${result.stdout ?? ""}${result.stderr ?? ""}`.split(/\r?\n/).filter(Boolean)) {
      const match = line.match(/^(.+?)\((\d+),(\d+)\): error TS\d+: (.*)$/);
      if (match) fail(match[1], `line ${match[2]}, column ${match[3]}: ${match[4]}`);
      else fail("TypeScript", line);
    }
  }
}

console.log(`Environment pre-render validation: ${selected.length} environment config(s)`);
for (const item of selected) console.log(`  - ${item.directory}/${path.basename(item.configPath)} (${item.kind})`);
if (report.length) {
  console.error(`\nFound ${report.length} issue(s):`);
  for (const issue of report) console.error(`- ${issue.file}: ${issue.message}`);
  process.exitCode = 1;
} else {
  console.log("All detected environment registrations, configurations, assets and TypeScript checks passed.");
}
