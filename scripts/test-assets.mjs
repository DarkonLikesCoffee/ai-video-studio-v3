import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const index = JSON.parse(await readFile(path.join(root, "src/shared/assets/catalogue/index.json"), "utf8"));
const catalogue = JSON.parse(await readFile(path.join(root, "src/shared/assets/catalogue.json"), "utf8"));
const selection = JSON.parse(await readFile(path.join(root, "src/shared/assets/catalogue/import-selection.json"), "utf8"));
const tinyTownManifest = JSON.parse(await readFile(path.join(root, "src/compositions/tiny-town/assets.json"), "utf8"));
const tinyTownSource = await readFile(path.join(root, "src/compositions/tiny-town/TinyTown.tsx"), "utf8");

test("v1 catalogue contains 40 generated entries across at least two packs", () => {
  assert.equal(Object.keys(catalogue).length, 40);
  assert.ok(index.packs.length >= 2);
  assert.equal(selection.assets.length, 40);
});
test("every catalogue entry has pinned source and generated integrity/geometry metadata", () => {
  for (const [id, asset] of Object.entries(catalogue)) {
    assert.equal(asset.id, id);
    assert.ok(asset.sourceUrl.includes(index.sourceRevision));
    assert.match(asset.sha256, /^[a-f0-9]{64}$/);
    assert.ok(asset.fileSizeBytes > 0);
    assert.ok(asset.triangleCount > 0);
    assert.ok(asset.sizeMeters.every((value) => Number.isFinite(value) && value >= 0));
    assert.ok(Array.isArray(asset.animationNames));
    assert.ok(asset.files.length > 0);
    assert.ok(asset.licenseRef);
  }
});
test("every pack has an explicitly verified CC0 license and matching entry count", () => {
  for (const pack of index.packs) {
    assert.equal(pack.license.name, "CC0 1.0 Universal");
    assert.equal(pack.license.url, "https://creativecommons.org/publicdomain/zero/1.0/");
    assert.ok(pack.license.verifiedAt);
    assert.equal(catalogueCount(pack.id), pack.assetCount);
  }
});
function catalogueCount(packId) {
  return Object.values(catalogue).filter((asset) => asset.pack === packId).length;
}

test("TinyTown only references known catalogue assets and its explicit manifest", () => {
  const componentIds = [...new Set([...tinyTownSource.matchAll(/<AssetModel\\s+id="([^"]+)"/g)].map((match) => match[1]))];
  assert.equal(tinyTownManifest.assets.length, 10);
  for (const id of tinyTownManifest.assets) assert.ok(catalogue[id], "Missing catalogue ID in TinyTown manifest: " + id);
  for (const id of componentIds) assert.ok(tinyTownManifest.assets.includes(id), "TinyTown uses an unlisted asset: " + id);
  for (const id of tinyTownManifest.assets) assert.ok(componentIds.includes(id), "TinyTown manifest lists an unused asset: " + id);
});
