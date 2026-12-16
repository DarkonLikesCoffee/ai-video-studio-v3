import {readdir, readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const compositionId = process.argv[2];
if (!compositionId || !/^[A-Za-z0-9_-]+$/.test(compositionId)) {
  throw new Error("Usage: node scripts/ensure-character-assets-for-composition.mjs <CompositionId>");
}
const slug = compositionId
  .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
  .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
  .toLowerCase();
const aliases = {
  CharacterCastRecipeDemo: "character-cast-recipe",
  ForestConfigurationShowcase: "forest-environment-v1",
};
const compositionDirectory = path.join(ROOT, "src", "compositions", aliases[compositionId] ?? slug);
const assetManifest = path.join(compositionDirectory, "assets.json");

try {
  await readFile(assetManifest, "utf8");
  // ensure-assets resolves manifests from the composition folder, not the Remotion ID.
  const assetManifestId = path.basename(compositionDirectory);
  const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", "ensure-assets.mjs"), assetManifestId], {stdio:"inherit"});
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

const sourceFiles = async (directory) => {
  let files = [];
  let entries;
  try {
    entries = await readdir(directory, {withFileTypes:true});
  } catch {
    return files;
  }
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files = files.concat(await sourceFiles(fullPath));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(fullPath);
  }
  return files;
};

const files = await sourceFiles(compositionDirectory);
let usesQuaternius = false;
for (const file of files) {
  const source = await readFile(file, "utf8");
  if (source.includes("shared/characters/quaternius") || source.includes("QuaterniusCharacter") || source.includes("RecipeCharacterCast")) {
    usesQuaternius = true;
    break;
  }
}

if (!usesQuaternius) {
  console.log("No external model assets required by " + compositionId + "; skipping asset setup.");
  process.exit(0);
}

const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", "ensure-quaternius-assets.mjs")], {stdio:"inherit"});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
