import {createHash} from "node:crypto";

// v3 hashes a UTF-8 stream of sorted path + NUL + lowercase file SHA-256 + LF records.
// Ordering uses ECMAScript string relational comparison (UTF-16 code units), never locale collation.
export const ASSET_CATALOGUE_DIGEST_ALGORITHM = "path-sha256-v3";

export function compareAssetPaths(left, right) {
  const a = typeof left === "string" ? left : left.path;
  const b = typeof right === "string" ? right : right.path;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortAssetFiles(files) {
  return [...files].sort(compareAssetPaths);
}

export function createAssetCatalogueDigest(files) {
  const aggregate = createHash("sha256");
  for (const file of sortAssetFiles(files)) {
    aggregate.update(file.path).update("\0").update(file.sha256).update("\n");
  }
  return aggregate.digest("hex");
}
