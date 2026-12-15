import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";

const root=process.cwd();
const index=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue/index.json"),"utf8"));
const catalogue=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue.json"),"utf8"));
const selection=JSON.parse(await readFile(path.join(root,"src/shared/assets/catalogue/import-selection.json"),"utf8"));
const tinyTownManifest=JSON.parse(await readFile(path.join(root,"src/compositions/tiny-town/assets.json"),"utf8"));
const tinyTownSource=await readFile(path.join(root,"src/compositions/tiny-town/TinyTown.tsx"),"utf8");
const reviewWorkflow=await readFile(path.join(root,".github/workflows/review.yml"),"utf8");
const importWorkflow=await readFile(path.join(root,".github/workflows/asset-import.yml"),"utf8");
const assetModelSource=await readFile(path.join(root,"src/shared/assets/AssetModel.tsx"),"utf8");
const importerSource=await readFile(path.join(root,"scripts/import-assets.mjs"),"utf8");
const orientationTestSource=await readFile(path.join(root,"src/compositions/asset-orientation-test/AssetOrientationTest.tsx"),"utf8");
const orientationTestManifest=JSON.parse(await readFile(path.join(root,"src/compositions/asset-orientation-test/assets.json"),"utf8"));

test("curated selection includes the staged import set and all generated catalogue entries",()=>{
 const selectedIds=new Set(selection.assets.map(item=>item.id));
 assert.equal(selection.assets.length,63);
 assert.ok(Object.keys(catalogue).length>=40);
 assert.ok(index.packs.length>=2);
 for(const id of Object.keys(catalogue)) assert.ok(selectedIds.has(id),"Generated catalogue asset is not selected: "+id);
});
test("Ultimate Stylized Nature import selection is exactly the requested 23 models",()=>{
 const packId="ultimate-stylized-nature-may-2022";
 const pack=index.packs.find(item=>item.id===packId);
 assert.ok(pack);
 assert.equal(pack.assetCount,23);
 assert.equal(pack.sourceRevision??index.sourceRevision,index.sourceRevision);
 assert.ok(pack.sourceUrl.includes(index.sourceRevision));
 assert.equal(pack.sourceDirectory,"Ultimate Stylized Nature - May 2022/glTF");
 assert.equal(pack.license.name,"CC0 1.0 Universal");
 assert.equal(pack.license.url,"https://creativecommons.org/publicdomain/zero/1.0/");
 const assets=selection.assets.filter(item=>item.pack===packId);
 assert.equal(assets.length,23);
 const generatedPackIds=Object.keys(catalogue).filter(id=>id.startsWith(packId+"/"));
 assert.ok(generatedPackIds.length===0||generatedPackIds.length===23,"Imported pack must be either pending or complete");
 assert.ok(assets.every(item=>!/^DeadTree/i.test(item.file)));
 assert.equal(assets.filter(item=>/^MapleTree_[1-5]\.gltf$/.test(item.file)).length,5);
 assert.equal(assets.filter(item=>/^BirchTree_[1-5]\.gltf$/.test(item.file)).length,5);
 assert.equal(assets.filter(item=>/^Bush(?:_Flowers|_Large|_Large_Flowers|_Small|_Small_Flowers)?\.gltf$/.test(item.file)).length,6);
 assert.equal(assets.filter(item=>/^Flower_[1-5]_Clump\.gltf$/.test(item.file)).length,5);
 assert.deepEqual(assets.filter(item=>/^Grass_(?:Large|Small)\.gltf$/.test(item.file)).map(item=>item.file).sort(),["Grass_Large.gltf","Grass_Small.gltf"]);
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
  const generatedCount=Object.values(catalogue).filter(asset=>asset.pack===pack.id).length;
  assert.ok(generatedCount===pack.assetCount||(generatedCount===0&&selection.assets.some(item=>item.pack===pack.id)),"Pack count mismatch: "+pack.id);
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
test("review rendering is read-only and catalogue import is manual-dispatch only",()=>{
 assert.match(reviewWorkflow,/permissions:\s+contents:\s+read/);
 assert.doesNotMatch(reviewWorkflow,/git push|prepare-asset-import\.mjs|import-assets\.mjs/);
 assert.match(importWorkflow,/workflow_dispatch:/);
 assert.match(importWorkflow,/contents:\s+write/);
});
