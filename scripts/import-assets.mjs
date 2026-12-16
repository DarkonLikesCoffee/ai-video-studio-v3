import {createHash} from "node:crypto";
import {readFile, readdir, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import * as THREE from "three";
import {ASSET_CATALOGUE_DIGEST_ALGORITHM, compareAssetPaths, createAssetCatalogueDigest} from "./asset-catalogue-digest.mjs";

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

function parseGlb(bytes) {
  if (bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("Invalid GLB header.");
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error("GLB declared length does not match file size.");
  let offset = 12;
  let json = null;
  let binary = null;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = bytes.subarray(offset, offset + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString("utf8").replace(/\0+$/g, "").trim());
    if (type === 0x004e4942) binary = chunk;
    offset += length;
  }
  if (!json) throw new Error("GLB JSON chunk is missing.");
  return {json, binary};
}
function readModel(bytes, modelFile) {
  return modelFile.toLowerCase().endsWith(".glb")
    ? parseGlb(bytes)
    : {json: JSON.parse(bytes.toString("utf8")), binary: null};
}
function round(value) {
  return Math.round(value * 10000) / 10000;
}
function componentCount(type) {
  return ({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16})[type] ?? 0;
}
function componentBytes(type) {
  return ({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4})[type] ?? 0;
}
function readComponent(buffer, offset, type) {
  switch (type) {
    case 5120: return buffer.readInt8(offset);
    case 5121: return buffer.readUInt8(offset);
    case 5122: return buffer.readInt16LE(offset);
    case 5123: return buffer.readUInt16LE(offset);
    case 5125: return buffer.readUInt32LE(offset);
    case 5126: return buffer.readFloatLE(offset);
    default: throw new Error("Unsupported glTF accessor componentType: " + type);
  }
}
function normalizedValue(value, type) {
  if (type === 5120) return Math.max(value / 127, -1);
  if (type === 5121) return value / 255;
  if (type === 5122) return Math.max(value / 32767, -1);
  if (type === 5123) return value / 65535;
  if (type === 5125) return value / 4294967295;
  return value;
}
async function loadBuffers(gltf, directory, glbBinary) {
  const buffers = [];
  for (let i = 0; i < (gltf.buffers ?? []).length; i++) {
    const entry = gltf.buffers[i];
    if (!entry.uri) {
      if (!glbBinary) throw new Error("glTF buffer " + i + " has no URI and no GLB binary chunk.");
      buffers.push(glbBinary);
    } else if (entry.uri.startsWith("data:")) {
      const comma = entry.uri.indexOf(",");
      if (comma < 0) throw new Error("Malformed embedded glTF buffer URI.");
      buffers.push(Buffer.from(entry.uri.slice(comma + 1), "base64"));
    } else {
      const relative = path.posix.normalize(decodeURIComponent(entry.uri).replace(/\\/g,"/"));
      if (!relative || relative.startsWith("../") || relative.startsWith("/")) throw new Error("Unsafe glTF buffer URI: " + entry.uri);
      buffers.push(await readFile(path.join(directory, relative)));
    }
  }
  return buffers;
}
function accessorReader(gltf, buffers, accessorIndex) {
  const accessor = gltf.accessors?.[accessorIndex];
  if (!accessor) throw new Error("Missing glTF accessor " + accessorIndex);
  if (accessor.sparse) throw new Error("Sparse glTF accessors are not supported by the v1 metadata importer.");
  const view = gltf.bufferViews?.[accessor.bufferView];
  if (!view) throw new Error("Missing bufferView for glTF accessor " + accessorIndex);
  const buffer = buffers[view.buffer];
  if (!buffer) throw new Error("Missing binary buffer for glTF accessor " + accessorIndex);
  const componentSize = componentBytes(accessor.componentType);
  const components = componentCount(accessor.type);
  if (!componentSize || !components) throw new Error("Unsupported accessor layout: " + accessor.type);
  const packedSize = componentSize * components;
  const stride = view.byteStride ?? packedSize;
  const baseOffset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  return {
    accessor,
    read(index) {
      const offset = baseOffset + index * stride;
      const values = [];
      for (let component = 0; component < components; component++) {
        let value = readComponent(buffer, offset + component * componentSize, accessor.componentType);
        if (accessor.normalized) value = normalizedValue(value, accessor.componentType);
        values.push(value);
      }
      return values;
    }
  };
}
function localNodeMatrix(node) {
  if (node.matrix) return new THREE.Matrix4().fromArray(node.matrix);
  const position = new THREE.Vector3(...(node.translation ?? [0,0,0]));
  const rotation = new THREE.Quaternion(...(node.rotation ?? [0,0,0,1]));
  const scale = new THREE.Vector3(...(node.scale ?? [1,1,1]));
  return new THREE.Matrix4().compose(position, rotation, scale);
}
function nodeWorldMatrices(gltf) {
  const worlds = new Map();
  const nodes = gltf.nodes ?? [];
  const visited = new Set();
  const visit = (index, parent) => {
    if (visited.has(index)) return;
    const node = nodes[index];
    if (!node) throw new Error("Scene references missing node " + index);
    const world = parent.clone().multiply(localNodeMatrix(node));
    worlds.set(index, world);
    visited.add(index);
    for (const child of node.children ?? []) visit(child, world);
  };
  const scene = gltf.scenes?.[gltf.scene ?? 0];
  const roots = scene?.nodes ?? nodes.map((_,i)=>i).filter((i)=>!nodes.some((n)=>n.children?.includes(i)));
  for (const root of roots) visit(root, new THREE.Matrix4());
  return worlds;
}
function inferFacing(gltf, worlds, assetId) {
  const nodes = gltf.nodes ?? [];
  const findBone = (kind) => nodes.findIndex((node) => {
    const name = (node.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return name === kind || name.endsWith(kind) || name.includes(kind);
  });
  const headIndex = findBone("head");
  const tailIndex = findBone("tail");
  if ((gltf.animations ?? []).length > 0 && headIndex >= 0 && tailIndex >= 0) {
    const headMatrix = worlds.get(headIndex);
    const tailMatrix = worlds.get(tailIndex);
    if (headMatrix && tailMatrix) {
      const head = new THREE.Vector3().setFromMatrixPosition(headMatrix);
      const tail = new THREE.Vector3().setFromMatrixPosition(tailMatrix);
      const direction = head.sub(tail);
      direction.y = 0;
      if (direction.lengthSq() > 1e-8) {
        direction.normalize();
        const facing = [round(direction.x), round(direction.z)];
        if (Math.abs(direction.x) > 0.1 || direction.z < 0.9) {
          console.warn("Facing disagreement with +Z glTF convention for " + assetId + ": skeleton says [" + facing.join(", ") + "].");
        }
        return {facing, facingSource: "skeleton"};
      }
    }
  }
  return {facing: [0, 1], facingSource: "gltf-convention"};
}
function updateBounds(bounds, vector) {
  bounds.min.x = Math.min(bounds.min.x, vector.x);
  bounds.min.y = Math.min(bounds.min.y, vector.y);
  bounds.min.z = Math.min(bounds.min.z, vector.z);
  bounds.max.x = Math.max(bounds.max.x, vector.x);
  bounds.max.y = Math.max(bounds.max.y, vector.y);
  bounds.max.z = Math.max(bounds.max.z, vector.z);
}
function includeAccessorCorners(bounds, reader, matrix) {
  const min = reader.accessor.min;
  const max = reader.accessor.max;
  if (!Array.isArray(min) || !Array.isArray(max)) throw new Error("A POSITION accessor has no min/max bounds.");
  for (const x of [min[0],max[0]]) for (const y of [min[1],max[1]]) for (const z of [min[2],max[2]]) {
    updateBounds(bounds, new THREE.Vector3(x,y,z).applyMatrix4(matrix));
  }
}
async function geometryStats(gltf, directory, glbBinary) {
  const buffers = await loadBuffers(gltf, directory, glbBinary);
  const worlds = nodeWorldMatrices(gltf);
  const meshNodes = new Map();
  for (let nodeIndex=0; nodeIndex<(gltf.nodes ?? []).length; nodeIndex++) {
    const node = gltf.nodes[nodeIndex];
    if (node.mesh === undefined) continue;
    if (!meshNodes.has(node.mesh)) meshNodes.set(node.mesh, []);
    meshNodes.get(node.mesh).push(nodeIndex);
  }

  let triangles = 0;
  const bounds = {min:new THREE.Vector3(Infinity,Infinity,Infinity),max:new THREE.Vector3(-Infinity,-Infinity,-Infinity)};
  for (let meshIndex=0; meshIndex<(gltf.meshes ?? []).length; meshIndex++) {
    const mesh = gltf.meshes[meshIndex];
    const instances = meshNodes.get(meshIndex) ?? [null];
    for (const primitive of mesh.primitives ?? []) {
      const positionIndex = primitive.attributes?.POSITION;
      if (positionIndex === undefined) throw new Error("A glTF primitive has no POSITION attribute.");
      const positions = accessorReader(gltf,buffers,positionIndex);
      const indexAccessor = primitive.indices === undefined ? null : gltf.accessors?.[primitive.indices];
      const count = indexAccessor?.count ?? positions.accessor.count;
      const mode = primitive.mode ?? 4;
      triangles += mode === 4 ? Math.floor(count / 3) : (mode === 5 || mode === 6 ? Math.max(0,count - 2) : 0);

      for (const nodeIndex of instances) {
        const node = nodeIndex === null ? {} : gltf.nodes[nodeIndex];
        const nodeWorld = nodeIndex === null ? new THREE.Matrix4() : (worlds.get(nodeIndex) ?? new THREE.Matrix4());
        if (node.skin === undefined || primitive.attributes?.JOINTS_0 === undefined || primitive.attributes?.WEIGHTS_0 === undefined) {
          includeAccessorCorners(bounds, positions, nodeWorld);
          continue;
        }

        const skin = gltf.skins?.[node.skin];
        if (!skin?.inverseBindMatrices) throw new Error("Skinned mesh is missing inverseBindMatrices.");
        const joints = accessorReader(gltf,buffers,primitive.attributes.JOINTS_0);
        const weights = accessorReader(gltf,buffers,primitive.attributes.WEIGHTS_0);
        const inverseBind = accessorReader(gltf,buffers,skin.inverseBindMatrices);
        const jointMatrices = skin.joints.map((jointNode,index) => {
          const jointWorld = worlds.get(jointNode) ?? new THREE.Matrix4();
          const inverse = new THREE.Matrix4().fromArray(inverseBind.read(index));
          return jointWorld.clone().multiply(inverse).multiply(nodeWorld);
        });
        const position = new THREE.Vector3();
        const transformed = new THREE.Vector3();
        for (let vertex=0; vertex<positions.accessor.count; vertex++) {
          const p = positions.read(vertex);
          const jointIds = joints.read(vertex);
          const jointWeights = weights.read(vertex);
          position.set(0,0,0);
          for (let influence=0; influence<Math.min(jointIds.length,jointWeights.length); influence++) {
            const weight = jointWeights[influence];
            if (weight <= 0) continue;
            const matrix = jointMatrices[jointIds[influence]];
            if (!matrix) continue;
            transformed.set(p[0],p[1],p[2]).applyMatrix4(matrix);
            position.addScaledVector(transformed,weight);
          }
          updateBounds(bounds, position);
        }
      }
    }
  }
  if (!Number.isFinite(bounds.min.x) || !Number.isFinite(bounds.max.x)) throw new Error("No bounded triangle geometry found.");
  const min = [bounds.min.x,bounds.min.y,bounds.min.z].map(round);
  const max = [bounds.max.x,bounds.max.y,bounds.max.z].map(round);
  const size = min.map((value,i)=>round(max[i]-value));
  return {triangleCount:triangles,boundsMeters:{min,max},sizeMeters:size};
}function titleFromFile(file) {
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
    const directory = path.join(CACHE, pack.id);
    const sourceManifest = JSON.parse(await readFile(path.join(directory, ".asset-manifests", slug + ".json"), "utf8"));
    if (sourceManifest.assetId !== item.id || sourceManifest.sourceRevision !== index.sourceRevision || sourceManifest.pack !== pack.id) {
      throw new Error("Cached source manifest does not match the pinned asset source: " + item.id);
    }
    const modelFile = sourceManifest.modelFile;
    const modelBytes = await readFile(path.join(directory, modelFile));
    const parsed = readModel(modelBytes, modelFile);
    const gltf = parsed.json;
    const stats = await geometryStats(gltf, directory, parsed.binary);
    const facingMetadata = inferFacing(gltf, nodeWorldMatrices(gltf), item.id);
    const files = [];
    let fileSizeBytes = 0;
    const seenHashes = new Set();
    for (const record of [...sourceManifest.files].sort(compareAssetPaths)) {
      const bytes = await readFile(path.join(directory, record.path));
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      if (sha256 !== record.sha256 || bytes.length !== record.sizeBytes) {
        throw new Error("Imported cache integrity mismatch for " + item.id + "/" + record.path);
      }
      if (seenHashes.has(sha256)) throw new Error("Per-asset file list contains duplicate SHA-256 values: " + item.id);
      seenHashes.add(sha256);
      fileSizeBytes += bytes.length;
      const file = {path: record.path, sourceUrl: record.sourceUrl, sha256, sizeBytes: bytes.length};
      if (record.aliases?.length) file.aliases = [...record.aliases].sort(compareAssetPaths);
      files.push(file);
    }
    const modelUrl = sourceManifest.sourceUrl;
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
      sha256: createAssetCatalogueDigest(files),
      catalogueDigestAlgorithm: ASSET_CATALOGUE_DIGEST_ALGORITHM,
      fileSizeBytes,
      triangleCount: stats.triangleCount,
      boundsMeters: stats.boundsMeters,
      sizeMeters: stats.sizeMeters,
      ...facingMetadata,
      pivotOffsetMeters: [
        round(-((stats.boundsMeters.min[0] + stats.boundsMeters.max[0]) / 2)),
        round(-stats.boundsMeters.min[1]),
        round(-((stats.boundsMeters.min[2] + stats.boundsMeters.max[2]) / 2))
      ],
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
await writeFile(INDEX_PATH, JSON.stringify(generatedIndex, null, 2) + "\n");
await writeFile(path.join(ROOT, "src/shared/assets/catalogue.json"), JSON.stringify(catalogue, null, 2) + "\n");
console.log("Generated catalogues for " + Object.keys(catalogue).length + " assets across " + generatedIndex.packs.length + " packs.");
