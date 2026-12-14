import {mkdir, readFile, writeFile, rm} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, ".cache", "asset-import");
const INDEX = JSON.parse(await readFile(path.join(ROOT, "src/shared/assets/catalogue/index.json"), "utf8"));
const SELECTION = JSON.parse(await readFile(path.join(ROOT, "src/shared/assets/catalogue/import-selection.json"), "utf8"));

const encodePath = (value) => value.split("/").map((part) => encodeURIComponent(part)).join("/");
const safeRelative = (value) => {
  const decoded = decodeURIComponent(value);
  const normalized = path.posix.normalize(decoded.replace(/\\/g, "/"));
  if (!decoded || normalized === "." || normalized.startsWith("../") || normalized.startsWith("/") || normalized.includes("://")) {
    throw new Error("Unsafe or unsupported glTF dependency URI: " + value);
  }
  return normalized;
};
const sourceUrl = (pack, relative) =>
  "https://raw.githubusercontent.com/" + INDEX.sourceRepository + "/" +
  INDEX.sourceRevision + "/" + encodePath(pack.sourceDirectory + "/" + relative);

const packsById = new Map(INDEX.packs.map((pack) => [pack.id, pack]));
const grouped = new Map();
for (const item of SELECTION.assets) {
  if (!grouped.has(item.pack)) grouped.set(item.pack, []);
  grouped.get(item.pack).push(item);
}
for (const packId of grouped.keys()) {
  if (!packsById.has(packId)) throw new Error("Import selection references unknown pack: " + packId);
}

async function fetchFile(url) {
  const response = await fetch(url, {headers: {"User-Agent": "ai-video-studio-v3-asset-import"}});
  if (!response.ok) throw new Error("Asset source download failed (" + response.status + "): " + url);
  return Buffer.from(await response.arrayBuffer());
}

let fileCount = 0;
let byteCount = 0;
for (const [packId, assets] of grouped) {
  const pack = packsById.get(packId);
  if (!pack.license || !pack.license.name || !pack.license.url || !pack.license.verifiedAt) {
    throw new Error("Pack has missing or unverified license metadata: " + packId);
  }
  if (pack.license.name !== "CC0 1.0 Universal" || pack.license.url !== "https://creativecommons.org/publicdomain/zero/1.0/") {
    throw new Error("Pack license is not approved for v1: " + packId + " (" + pack.license.name + ")");
  }
  for (const item of assets) {
    const slug = item.id.slice(item.id.indexOf("/") + 1);
    const destination = path.join(CACHE, packId, slug);
    await rm(destination, {recursive: true, force: true});
    await mkdir(destination, {recursive: true});

    const bytes = await fetchFile(sourceUrl(pack, item.file));
    const parsed = item.file.toLowerCase().endsWith(".glb")
      ? parseGlbJson(bytes)
      : JSON.parse(bytes.toString("utf8"));
    const modelFile = item.file.toLowerCase().endsWith(".glb") ? "model.glb" : "model.gltf";
    await writeFile(path.join(destination, modelFile), bytes);
    const files = {[modelFile]: sourceUrl(pack, item.file)};

    const uris = new Set();
    for (const record of [...(parsed.buffers ?? []), ...(parsed.images ?? [])]) {
      if (!record.uri || record.uri.startsWith("data:")) continue;
      const relative = safeRelative(record.uri);
      uris.add(relative);
    }
    for (const relative of uris) {
      const dependency = await fetchFile(sourceUrl(pack, relative));
      const target = path.join(destination, relative);
      await mkdir(path.dirname(target), {recursive: true});
      await writeFile(target, dependency);
      files[relative] = sourceUrl(pack, relative);
    }

    await writeFile(path.join(destination, ".source-manifest.json"), JSON.stringify({
      pack: packId,
      assetId: item.id,
      sourceRevision: INDEX.sourceRevision,
      modelFile,
      files
    }, null, 2) + "\n");
    fileCount += Object.keys(files).length;
    byteCount += Object.values(files).reduce((sum, url) => sum, 0) ? (await Promise.all(Object.keys(files).map(async (relative) => (await readFile(path.join(destination, relative))).length))).reduce((a,b)=>a+b,0) : 0;
    console.log("Prepared " + item.id + " (" + Object.keys(files).length + " files).");
  }
}
console.log("Prepared " + SELECTION.assets.length + " assets, " + fileCount + " source files, " + (byteCount / 1024 / 1024).toFixed(2) + " MiB.");

function parseGlbJson(bytes) {
  if (bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("Invalid GLB magic.");
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = bytes.subarray(offset, offset + length);
    if (type === 0x4e4f534a) return JSON.parse(chunk.toString("utf8").replace(/\0+$/g, "").trim());
    offset += length;
  }
  throw new Error("GLB has no JSON chunk.");
}
