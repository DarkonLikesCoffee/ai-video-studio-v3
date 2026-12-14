import {createHash} from "node:crypto";
import {mkdir, readFile, readdir, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, ".cache", "asset-import");
const CATALOGUE_DIR = path.join(ROOT, "src/shared/assets/catalogue");
const INDEX_PATH = path.join(CATALOGUE_DIR, "index.json");
const SELECTION_PATH = path.join(CATALOGUE_DIR, "import-selection.json");
const index = JSON.parse(await readFile(INDEX_PATH, "utf8"));
const selection = JSON.parse(await readFile(SELECTION_PATH, "utf8"));

const byPack = new Map();
for (const item of selection.assets) {
  if (!byPack.has(item.pack)) byPack.set(item.pack, []);
  byPack.get(item.pack).push(item);
}
const catalogue = {};
const generatedIndex = {...index, packs: []};

function parseGlbJson(bytes) {
  if (bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("Invalid GLB header.");
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error("GLB declared length does not match file size.");
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = bytes.subarray(offset, offset + length);
    if (type === 0x4e4f534a) return JSON.parse(chunk.toString("utf8").replace(/\0+$/g, "").trim());
    offset += length;
  }
  throw new Error("GLB JSON chunk is missing.");
}
function readModel(bytes, modelFile) {
  return modelFile.toLowerCase().endsWith(".glb") ? parseGlbJson(bytes) : JSON.parse(bytes.toString("utf8"));
}
function geometryStats(gltf) {
  const accessors = gltf.accessors ?? [];
  let triangles = 0;
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of gltf.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      const positionIndex = primitive.attributes?.POSITION;
      const position = accessors[positionIndex];
      if (!position || position.type !== "VEC3" || !Array.isArray(position.min) || !Array.isArray(position.max)) {
        throw new Error("A POSITION accessor is missing bounds.");
      }
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], position.min[axis]);
        max[axis] = Math.max(max[axis], position.max[axis]);
      }
      const indexAccessor = primitive.indices === undefined ? null : accessors[primitive.indices];
      const count = indexAccessor?.count ?? position.count;
      const mode = primitive.mode ?? 4;
      triangles += mode === 4 ? Math.floor(count / 3) : (mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0);
    }
  }
  if (!Number.isFinite(min[0]) || !Number.isFinite(max[0])) throw new Error("No bounded triangle geometry found.");
  const size = min.map((value, i) => round(max[i] - value));
  return {triangleCount: triangles, boundsMeters: {min: min.map(round), max: max.map(round)}, sizeMeters: size};
}
function round(value) {
  return Math.round(value * 10000) / 10000;
}
function titleFromFile(file) {
  return file.replace(/\.(gltf|glb)$/i, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
async function walk(directory, relative = "") {
  const entries = await readdir(directory, {withFileTypes: true});
  const result = [];
  for (const entry of entries) {
    const rel = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) result.push(...await walk(directory, rel));
    else if (entry.name !== ".source-manifest.json") result.push(rel);
  }
  return result;
}

for (const pack of index.packs) {
  const items = byPack.get(pack.id) ?? [];
  const assets = [];
  if (!pack.license?.name || !pack.license?.url || !pack.license?.verifiedAt || pack.license.name === "Unknown") {
    throw new Error("Missing or unknown license for pack " + pack.id);
  }
  if (pack.license.name !== "CC0 1.0 Universal" || pack.license.url !== "https://creativecommons.org/publicdomain/zero/1.0/") {
    throw new Error("License is not approved for v1: " + pack.id + " (" + pack.license.name + ")");
  }

  for (const item of items) {
    const slug = item.id.slice(item.id.indexOf("/") + 1);
    const directory = path.join(CACHE, pack.id, slug);
    const sourceManifest = JSON.parse(await readFile(path.join(directory, ".source-manifest.json"), "utf8"));
    if (sourceManifest.assetId !== item.id || sourceManifest.sourceRevision !== index.sourceRevision) {
      throw new Error("Cached source manifest does not match the pinned asset source: " + item.id);
    }
    const modelFile = sourceManifest.modelFile;
    const gltfBytes = await readFile(path.join(directory, modelFile));
    const gltf = readModel(gltfBytes, modelFile);
    const stats = geometryStats(gltf);
    const localFiles = (await walk(directory)).sort();
    const files = [];
    const aggregate = createHash("sha256");
    let fileSizeBytes = 0;
    for (const relative of localFiles) {
      const bytes = await readFile(path.join(directory, relative));
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const sourceUrl = sourceManifest.files[relative];
      if (!sourceUrl) throw new Error("No pinned source URL was recorded for " + item.id + "/" + relative);
      aggregate.update(relative).update("\0").update(sha256).update("\n");
      fileSizeBytes += bytes.length;
      files.push({path: relative, sourceUrl, sha256, sizeBytes: bytes.length});
    }
    const modelUrl = sourceManifest.files[modelFile];
    const asset = {
      id: item.id,
      name: titleFromFile(item.file),
      category: item.category,
      style: item.style,
      tags: item.tags,
      pack: pack.id,
      licenseRef: pack.id,
      sourceUrl: modelUrl,
      sourceRevision: index.sourceRevision,
      format: modelFile.endsWith(".glb") ? "glb" : "gltf",
      modelFile,
      sha256: aggregate.digest("hex"),
      fileSizeBytes,
      triangleCount: stats.triangleCount,
      boundsMeters: stats.boundsMeters,
      sizeMeters: stats.sizeMeters,
      animationNames: (gltf.animations ?? []).map((clip) => clip.name),
      files
    };
    assets.push(asset);
    catalogue[item.id] = asset;
  }
  const packRecord = {...pack, assetCount: assets.length};
  generatedIndex.packs.push(packRecord);
  await writeFile(path.join(CATALOGUE_DIR, pack.id + ".json"), JSON.stringify({pack: packRecord, assets}, null, 2) + "\n");
}
await mkdir(CATALOGUE_DIR, {recursive: true});
await writeFile(INDEX_PATH, JSON.stringify(generatedIndex, null, 2) + "\n");
await writeFile(path.join(ROOT, "src/shared/assets/catalogue.json"), JSON.stringify(catalogue, null, 2) + "\n");
console.log("Generated catalogues for " + Object.keys(catalogue).length + " assets across " + generatedIndex.packs.length + " packs.");
