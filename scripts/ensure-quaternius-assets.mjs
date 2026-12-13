import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TARGET = path.join(ROOT, "public", "characters", "quaternius");
const SOURCE_REVISION = "fcd215b58eec5c9ed97d0ba5f696d0e7dc085e08";
const SOURCE_BASE = "https://raw.githubusercontent.com/LuanDucate/Ducz.CharacterCreator/" + SOURCE_REVISION + "/public/models";
const PACKS = {
  Male: ["Adventurer","Beach","Casual_2","Casual_Hoodie","Farmer","King","Punk","Spacesuit","Suit","Swat","Worker"],
  Female: ["Adventurer","Casual","Formal","Medieval","Punk","SciFi","Soldier","Suit","Witch","Worker"],
};
const LICENSE = [
  "Quaternius Ultimate Modular Characters / Ultimate Modular Women",
  "Character models and animation data are from Quaternius and are released under CC0 1.0 Universal.",
  "https://creativecommons.org/publicdomain/zero/1.0/",
  "Source mirror: LuanDucate/Ducz.CharacterCreator, pinned commit " + SOURCE_REVISION + ".",
  "Only the Quaternius GLB assets are fetched; no Ducz Character Creator source code is included.",
  "",
].join("\n");

await mkdir(TARGET, {recursive:true});

const models = Object.entries(PACKS).flatMap(([pack, outfits]) =>
  outfits.map((outfit) => pack + "/" + outfit),
);

const isValidGlb = async (file) => {
  try {
    const data = await readFile(file);
    return data.length > 100_000 && data.subarray(0, 4).toString("ascii") === "glTF";
  } catch {
    return false;
  }
};

const ensureModel = async (id) => {
  const relative = id + ".glb";
  const destination = path.join(TARGET, relative);
  if (await isValidGlb(destination)) return false;

  await mkdir(path.dirname(destination), {recursive:true});
  const url = SOURCE_BASE + "/" + relative;
  const response = await fetch(url, {headers: {"User-Agent":"ai-video-studio-v3"}});
  if (!response.ok) throw new Error("Failed to download " + id + ": HTTP " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length <= 100_000 || bytes.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new Error("Downloaded file is not a valid GLB: " + id);
  }

  const temporary = destination + ".download";
  await writeFile(temporary, bytes);
  await rename(temporary, destination);
  return true;
};

let cursor = 0;
let downloaded = 0;
const workers = Array.from({length:4}, async () => {
  while (cursor < models.length) {
    const id = models[cursor++];
    if (await ensureModel(id)) downloaded++;
  }
});
await Promise.all(workers);
await writeFile(path.join(TARGET, "ASSET-LICENSE.txt"), LICENSE, "utf8");

const totalBytes = await Promise.all(models.map(async (id) =>
  (await readFile(path.join(TARGET, id + ".glb"))).length,
));
console.log(
  "Quaternius assets ready: " + models.length + " GLB models, " +
  (totalBytes.reduce((sum, size) => sum + size, 0) / 1024 / 1024).toFixed(1) +
  " MiB (" + downloaded + " downloaded).",
);
