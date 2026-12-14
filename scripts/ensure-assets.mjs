import {createHash} from "node:crypto";
import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const compositionId = process.argv[2];
if (!compositionId || !/^[A-Za-z0-9_-]+$/.test(compositionId)) {
  throw new Error("Usage: node scripts/ensure-assets.mjs <CompositionId>");
}
const slug = compositionId.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
const aliases = {TinyTown: "tiny-town"};
const manifestPath = path.join(ROOT, "src/compositions", aliases[compositionId] ?? slug, "assets.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const index = JSON.parse(await readFile(path.join(ROOT, "src/shared/assets/catalogue/index.json"), "utf8"));
const catalogue = JSON.parse(await readFile(path.join(ROOT, "src/shared/assets/catalogue.json"), "utf8"));
const destinationRoot = path.join(ROOT, "public", "assets");
const requestedIds = [...new Set(manifest.assets ?? manifest.ids ?? [])];
if (requestedIds.length === 0) throw new Error(compositionId + " has an empty assets.json manifest.");

const packs = new Map(index.packs.map((pack) => [pack.id, pack]));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const safeRelative = (value) => {
  const normalized = path.posix.normalize(value.replace(/\\/g, "/"));
  if (!value || normalized === "." || normalized.startsWith("../") || normalized.startsWith("/") || normalized.includes("..")) {
    throw new Error("Unsafe asset cache path: " + value);
  }
  return normalized;
};
const fetchFile = async (url) => {
  const response = await fetch(url, {headers: {"User-Agent": "ai-video-studio-v3-asset-cache"}});
  if (!response.ok) throw new Error("Asset download failed (" + response.status + "): " + url);
  return Buffer.from(await response.arrayBuffer());
};

let downloaded = 0;
let reused = 0;
let totalBytes = 0;
for (const id of requestedIds) {
  const asset = catalogue[id];
  if (!asset) throw new Error("Composition " + compositionId + " references an unknown asset ID: " + id);
  const pack = packs.get(asset.pack);
  if (!pack) throw new Error("Asset " + id + " references an unknown pack: " + asset.pack);
  if (!pack.license?.name || !pack.license?.url || !pack.license?.verifiedAt || pack.license.name === "Unknown") {
    throw new Error("Asset " + id + " has a missing or unknown license. Refusing download.");
  }
  if (pack.license.name !== "CC0 1.0 Universal" || pack.license.url !== "https://creativecommons.org/publicdomain/zero/1.0/") {
    throw new Error("Asset " + id + " uses an unapproved v1 license: " + pack.license.name);
  }
  if (!Array.isArray(asset.files) || asset.files.length === 0 || !asset.sha256) {
    throw new Error("Asset " + id + " has no generated integrity metadata.");
  }
  const aggregate = createHash("sha256");
  for (const file of [...asset.files].sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)) {
    const relative = safeRelative(file.path);
    if (!file.sourceUrl || !file.sha256 || !Number.isInteger(file.sizeBytes)) {
      throw new Error("Asset " + id + " has incomplete file integrity metadata.");
    }
    const destination = path.join(destinationRoot, id, relative);
    await mkdir(path.dirname(destination), {recursive: true});
    let bytes = null;
    try {
      bytes = await readFile(destination);
      if (sha256(bytes) !== file.sha256 || bytes.length !== file.sizeBytes) bytes = null;
      else reused++;
    } catch { /* download below */ }
    if (!bytes) {
      bytes = await fetchFile(file.sourceUrl);
      if (sha256(bytes) !== file.sha256) throw new Error("SHA-256 mismatch for " + id + "/" + relative + ". Source content changed or is corrupt.");
      if (bytes.length !== file.sizeBytes) throw new Error("File size mismatch for " + id + "/" + relative + ".");
      const temporary = destination + ".download";
      await writeFile(temporary, bytes);
      await rename(temporary, destination);
      downloaded++;
    }
    aggregate.update(relative).update("\0").update(file.sha256).update("\n");
    totalBytes += bytes.length;
  }
  if (aggregate.digest("hex") !== asset.sha256) throw new Error("Aggregate SHA-256 metadata mismatch for " + id + ".");
  console.log("Ready: " + id);
}
console.log("Assets ready for " + compositionId + ": " + requestedIds.length + " models, " + downloaded + " files downloaded, " + reused + " files reused, " + (totalBytes / 1024 / 1024).toFixed(2) + " MiB.");
