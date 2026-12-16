import test from "node:test";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {ASSET_CATALOGUE_DIGEST_ALGORITHM, compareAssetPaths, createAssetCatalogueDigest, sortAssetFiles} from "./asset-catalogue-digest.mjs";

const root=process.cwd();
const index=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue/index.json"),"utf8"));
const catalogue=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue.json"),"utf8"));
const selection=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue/import-selection.json"),"utf8"));
const cubeWorldPack=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue/cube-world.json"),"utf8"));
const tinyTownManifest=JSON.parse(await readFile(path.join(root,"src/compositions/tiny-town/assets.json"),"utf8"));
const tinyTownSource=await readFile(path.join(root,"src/compositions/tiny-town/TinyTown.tsx"),"utf8");
const reviewWorkflow=await readFile(path.join(root,".github/workflows/review.yml"),"utf8");
const importWorkflow=await readFile(path.join(root,".github/workflows/asset-import.yml"),"utf8");
const assetModelSource=await readFile(path.join(root,"src/shared/assets/AssetModel.tsx"),"utf8");
const importerSource=await readFile(path.join(root,"scripts/import-assets.mjs"),"utf8");
const compositionAssetSetup=await readFile(path.join(root,"scripts/ensure-character-assets-for-composition.mjs"),"utf8");
const orientationTestSource=await readFile(path.join(root,"src/compositions/asset-orientation-test/AssetOrientationTest.tsx"),"utf8");
const orientationTestManifest=JSON.parse(await readFile(path.join(root,"src/compositions/asset-orientation-test/assets.json"),"utf8"));

test("generated catalogue entries, import selections, and pack counts stay in sync",()=>{
 assert.equal(Object.keys(catalogue).length,55,"expected 55 assets across the four imported packs");
 assert.deepEqual(Object.fromEntries(index.packs.map(pack=>[pack.id,pack.assetCount])),{
  "medieval-village":15,
  "stylized-nature":23,
  "animated-animals":2,
  "cube-world":15
 },"pack asset counts changed unexpectedly");
 assert.equal(Object.keys(catalogue).length,selection.assets.length);
 assert.equal(new Set(selection.assets.map(item=>item.id)).size,selection.assets.length,"duplicate import selection IDs");
 assert.deepEqual([...Object.keys(catalogue)].sort(),selection.assets.map(item=>item.id).sort(),"catalogue IDs must exactly match import selections");
 assert.equal(Object.keys(catalogue).length,index.packs.reduce((sum,pack)=>sum+pack.assetCount,0));
 assert.ok(index.packs.length>=2);
});
test("aggregate digest v3 is deterministic across record order and locale environments",()=>{
 const records=[
  {path:"zeta/model.gltf",sha256:"a".repeat(64)},
  {path:"alpha/model.gltf",sha256:"b".repeat(64)},
  {path:"Ä-tree/model.gltf",sha256:"c".repeat(64)},
  {path:"a-tree/model.gltf",sha256:"d".repeat(64)}
 ];
 const expected=createAssetCatalogueDigest(records);
 assert.equal(ASSET_CATALOGUE_DIGEST_ALGORITHM,"path-sha256-v3");
 assert.deepEqual(sortAssetFiles(records).map(file=>file.path),["a-tree/model.gltf","alpha/model.gltf","zeta/model.gltf","Ä-tree/model.gltf"]);
 const helperUrl=new URL("./asset-catalogue-digest.mjs",import.meta.url).href;
 const childCode=`import {createAssetCatalogueDigest} from ${JSON.stringify(helperUrl)}; const records=${JSON.stringify(records)}; console.log(createAssetCatalogueDigest(records));`;
 for(const locale of ["C","C.UTF-8","tr_TR.UTF-8","sv_SE.UTF-8","en_US.UTF-8"]){
  const output=execFileSync(process.execPath,["--input-type=module","-e",childCode],{
   encoding:"utf8",
   env:{...process.env,LANG:locale,LC_ALL:locale}
  }).trim();
  assert.equal(output,expected,"digest changed in a fresh Node process with locale "+locale);
 }
 assert.equal(compareAssetPaths("a","A"),1,"ordering must use deterministic UTF-16 code-unit comparison");
 assert.doesNotMatch(importerSource,/localeCompare/);
});
test("catalogue entries contain pinned files, measured bounds, and derived pivots",()=>{
 for(const [id,asset] of Object.entries(catalogue)){
  assert.equal(asset.id,id);
  assert.ok(asset.sourceUrl.includes(index.sourceRevision));
  assert.match(asset.sha256,/^[a-f0-9]{64}$/);
  assert.ok(asset.fileSizeBytes>0);
  assert.ok(asset.triangleCount>0);
  assert.ok(asset.sizeMeters.every(value=>Number.isFinite(value)&&value>=0));
  assert.ok(asset.pivotOffsetMeters?.length===3&&asset.pivotOffsetMeters.every(Number.isFinite));
  assert.ok(asset.facing?.length===2&&asset.facing.every(Number.isFinite),"Missing facing vector: "+id);
  assert.ok(["skeleton","gltf-convention"].includes(asset.facingSource),"Missing facing source: "+id);
  assert.ok(Array.isArray(asset.animationNames));
  assert.ok(asset.files.length>0);
  assert.ok(asset.licenseRef);
  assert.equal(new Set(asset.files.map(file=>file.sha256)).size,asset.files.length,"duplicate file SHA in "+id);
  assert.equal(asset.catalogueDigestAlgorithm,ASSET_CATALOGUE_DIGEST_ALGORITHM,"aggregate digest algorithm missing or unsupported: "+id);
  for(const file of sortAssetFiles(asset.files)){
   assert.match(file.sha256,/^[a-f0-9]{64}$/,"invalid file SHA-256: "+id+"/"+file.path);
   assert.ok(file.sizeBytes>0,"invalid file size: "+id+"/"+file.path);
  }
  assert.equal(asset.sha256,createAssetCatalogueDigest(asset.files),"aggregate SHA-256 mismatch: "+id);
  assert.equal(asset.fileSizeBytes,asset.files.reduce((sum,file)=>sum+file.sizeBytes,0),"file size total mismatch: "+id);
  assert.equal(asset.licenseRef,asset.pack,"license reference must match asset pack: "+id);
  assert.ok(asset.files.some(file=>file.path===asset.modelFile&&file.sourceUrl===asset.sourceUrl),"model source metadata mismatch: "+id);
  assert.ok(asset.files.some(file=>file.path===asset.modelFile),"model file path missing for "+id);
  const b=asset.boundsMeters;
  const expected=[
   -Math.round(((b.min[0]+b.max[0])/2)*10000)/10000,
   -Math.round(b.min[1]*10000)/10000,
   -Math.round(((b.min[2]+b.max[2])/2)*10000)/10000
  ];
  expected.forEach((value,i)=>assert.ok(Math.abs(value-asset.pivotOffsetMeters[i])<0.00011));
 }
});
test("animated animal facing is skeleton-derived and other assets are explicitly unverified +Z",()=>{
 for(const id of ["animated-animals/horse","animated-animals/fox"]){
  assert.deepEqual(catalogue[id].facing,[0,1],id+" should face +Z from its skeleton");
  assert.equal(catalogue[id].facingSource,"skeleton");
 }
 for(const [id,asset] of Object.entries(catalogue)){
  if(!id.startsWith("animated-animals/")) {
   assert.deepEqual(asset.facing,[0,1],id+" should use the documented +Z fallback");
   assert.equal(asset.facingSource,"gltf-convention");
  }
 }
 assert.match(importerSource,/findBone\("head"\)/);
 assert.match(importerSource,/findBone\("tail"\)/);
 assert.match(importerSource,/facingSource: "skeleton"/);
 assert.match(importerSource,/Facing disagreement/);
});
test("directional AssetModel instances use heading and orientation regression scenes cover both axes",()=>{
 assert.match(assetModelSource,/heading\?:\[number,0,number\]/);
 assert.match(assetModelSource,/Math\.atan2\(heading\[0\],heading\[2\]\)/);
 assert.match(assetModelSource,/requires heading/);
 assert.match(orientationTestSource,/const heading:\[number,0,number\]=direction==="negative-z"\?\[0,0,-1\]:\[1,0,0\]/);
 assert.match(orientationTestSource,/<AssetModel id="animated-animals\/horse" position=\{horsePosition\} heading=\{heading\}/);
 assert.doesNotMatch(orientationTestSource,/animated-animals\/horse"[^>]*rotation=/);
 assert.match(tinyTownSource,/animated-animals\/fox" position=\{fox\} heading=\{\[1,0,0\]\}/);
 assert.match(orientationTestSource,/negative-z/);
 assert.match(orientationTestSource,/positive-x/);
 assert.ok(tinyTownSource.includes('id="medieval-village/prop-wagon" position={[3.7,0,3.6]} heading={[-0.2474,0,0.9689]}'));
 assert.deepEqual(orientationTestManifest.assets.sort(),["animated-animals/fox","animated-animals/horse"]);
 for(const id of orientationTestManifest.assets) assert.ok(catalogue[id],"Missing orientation test asset: "+id);
});
test("every pack has an explicitly verified CC0 license and matching entry count",()=>{
 for(const pack of index.packs){
  assert.equal(pack.license.name,"CC0 1.0 Universal");
  assert.equal(pack.license.url,"https://creativecommons.org/publicdomain/zero/1.0/");
  assert.ok(pack.license.verifiedAt);
  assert.equal(Object.values(catalogue).filter(asset=>asset.pack===pack.id).length,pack.assetCount);
 }
});
test("TinyTown only references known catalogue assets and its explicit manifest",()=>{
 const componentIds=[...new Set([...tinyTownSource.matchAll(/<AssetModel\s+id="([^"]+)"/g)].map(match=>match[1]))];
 assert.equal(tinyTownManifest.assets.length,12);
 for(const id of tinyTownManifest.assets) assert.ok(catalogue[id],"Missing catalogue ID in TinyTown manifest: "+id);
 for(const id of componentIds) assert.ok(tinyTownManifest.assets.includes(id),"TinyTown uses an unlisted asset: "+id);
 for(const id of tinyTownManifest.assets) assert.ok(componentIds.includes(id),"TinyTown manifest lists an unused asset: "+id);
 assert.match(tinyTownSource,/sizeMeters\[0\]/);
 assert.match(tinyTownSource,/sizeMeters\[1\]/);
 assert.match(tinyTownSource,/cameraAngle/);
});
test("forest preset showcase resolves its host folder before ensuring its declared assets",()=>{
 assert.match(compositionAssetSetup,/ForestConfigurationShowcase:\s*"forest-environment-v1"/);
 assert.match(compositionAssetSetup,/path\.basename\(compositionDirectory\)/);
 assert.match(compositionAssetSetup,/ensure-assets\.mjs/);
});

test("review rendering is read-only and catalogue import is manual-dispatch only",()=>{
 assert.match(reviewWorkflow,/permissions:\s+contents:\s+read/);
 assert.doesNotMatch(reviewWorkflow,/git push|prepare-asset-import\.mjs|import-assets\.mjs/);
 assert.match(importWorkflow,/workflow_dispatch:/);
 assert.match(importWorkflow,/contents:\s+write/);
});

test("Cube World import contains the exact 15 pinned assets and CC0 source metadata",()=>{
 const expected=[
  "cube-world/bamboo","cube-world/bamboo-mid","cube-world/bamboo-small",
  "cube-world/bush","cube-world/grass-big","cube-world/grass-small",
  "cube-world/plant-2","cube-world/plant-3","cube-world/tree-1",
  "cube-world/tree-2","cube-world/tree-3","cube-world/rock-1",
  "cube-world/rock-2","cube-world/flowers-1","cube-world/flowers-2"
 ].sort();
 const pack=index.packs.find(item=>item.id==="cube-world");
 assert.ok(pack,"Cube World pack is missing from index");
 assert.equal(pack.assetCount,15);
 assert.equal(pack.sourceDirectory,"Cube World - Aug 2023/Environment/glTF");
 assert.ok(pack.sourceUrl.includes(index.sourceRevision));
 assert.equal(pack.license.name,"CC0 1.0 Universal");
 assert.equal(pack.license.url,"https://creativecommons.org/publicdomain/zero/1.0/");
 assert.ok(pack.license.verifiedAt);
 assert.deepEqual(cubeWorldPack.pack,pack);
 assert.deepEqual(cubeWorldPack.assets.map(asset=>asset.id).sort(),expected);
 for(const id of expected){
  const asset=catalogue[id];
  assert.ok(asset,"Missing Cube World catalogue asset: "+id);
  assert.equal(asset.pack,"cube-world");
  assert.equal(asset.licenseRef,"cube-world");
  assert.equal(asset.sourceRevision,index.sourceRevision);
  assert.ok(asset.sourceUrl.startsWith("https://raw.githubusercontent.com/DarkonLikesCoffee/FreeModels/"+index.sourceRevision+"/Cube%20World%20-%20Aug%202023/Environment/glTF/"));
  assert.equal(asset.format,"gltf");
  assert.equal(asset.files.length,1,"embedded GLTF should have one model file: "+id);
  assert.equal(asset.files[0].path,asset.modelFile);
  assert.equal(asset.files[0].sourceUrl,asset.sourceUrl);
  assert.match(asset.files[0].sha256,/^[a-f0-9]{64}$/);
  assert.ok(asset.files[0].sizeBytes>0);
 }
 assert.equal(catalogue["cube-world/bamboo"].sizeMeters[1],4.4404);
 assert.equal(catalogue["cube-world/bamboo-mid"].sizeMeters[1],2.6122);
 assert.equal(catalogue["cube-world/bamboo-small"].sizeMeters[1],1.7241);
});
