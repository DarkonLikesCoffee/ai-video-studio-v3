import {createHash} from "node:crypto";
import {copyFile,link,mkdir,readFile,rename,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {ASSET_CATALOGUE_DIGEST_ALGORITHM, sortAssetFiles, createAssetCatalogueDigest} from "./asset-catalogue-digest.mjs";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const compositionId=process.argv[2];
if(!compositionId||!/^[A-Za-z0-9_-]+$/.test(compositionId)) throw new Error("Usage: node scripts/ensure-assets.mjs <CompositionId>");
const slug=compositionId.replace(/([a-z0-9])([A-Z])/g,"$1-$2").replace(/([A-Z])([A-Z][a-z])/g,"$1-$2").toLowerCase();
const manifestPath=path.join(ROOT,"src/compositions",slug,"assets.json");
const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
const index=JSON.parse(await readFile(path.join(ROOT,"src/shared/assets/catalogue/index.json"),"utf8"));
const catalogue=JSON.parse(await readFile(path.join(ROOT,"src/shared/assets/catalogue.json"),"utf8"));
const destinationRoot=path.join(ROOT,"public","assets");
const requestedIds=[...new Set(manifest.assets??manifest.ids??[])];
if(requestedIds.length===0) throw new Error(compositionId+" has an empty assets.json manifest.");
const packs=new Map(index.packs.map(pack=>[pack.id,pack]));
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
const safeRelative=value=>{
 const normalized=path.posix.normalize(value.replace(/\\/g,"/"));
 if(!value||normalized==="."||normalized.startsWith("../")||normalized.startsWith("/")||normalized.split("/").includes("..")) throw new Error("Unsafe asset cache path: "+value);
 return normalized;
};
const fetchFile=async url=>{
 const response=await fetch(url,{headers:{"User-Agent":"ai-video-studio-v3-asset-cache"}});
 if(!response.ok) throw new Error("Asset download failed ("+response.status+"): "+url);
 return Buffer.from(await response.arrayBuffer());
};
const materializedByHash=new Map();
const sizesByHash=new Map();
let downloaded=0;
let reused=0;
async function materialize(packId,relative,file){
 const destination=path.join(destinationRoot,packId,safeRelative(relative));
 await mkdir(path.dirname(destination),{recursive:true});
 try{
  const existing=await readFile(destination);
  if(sha256(existing)===file.sha256&&existing.length===file.sizeBytes){
   if(!materializedByHash.has(file.sha256)) materializedByHash.set(file.sha256,destination);
   sizesByHash.set(file.sha256,file.sizeBytes);
   return;
  }
 }catch{}
 const canonical=materializedByHash.get(file.sha256);
 await rm(destination,{force:true});
 if(canonical){
  try{await link(canonical,destination);}catch{await copyFile(canonical,destination);}
  reused++;
  sizesByHash.set(file.sha256,file.sizeBytes);
  return;
 }
 if(!file.sourceUrl||!file.sha256||!Number.isInteger(file.sizeBytes)) throw new Error("Incomplete file integrity metadata.");
 const bytes=await fetchFile(file.sourceUrl);
 if(sha256(bytes)!==file.sha256) throw new Error("SHA-256 mismatch for "+packId+"/"+relative+". Source content changed or is corrupt.");
 if(bytes.length!==file.sizeBytes) throw new Error("File size mismatch for "+packId+"/"+relative+".");
 const temporary=destination+".download";
 await writeFile(temporary,bytes);
 await rename(temporary,destination);
 materializedByHash.set(file.sha256,destination);
 sizesByHash.set(file.sha256,bytes.length);
 downloaded++;
}
for(const id of requestedIds){
 const asset=catalogue[id];
 if(!asset) throw new Error("Composition "+compositionId+" references unknown asset ID: "+id);
 const pack=packs.get(asset.pack);
 if(!pack) throw new Error("Asset "+id+" references an unknown pack: "+asset.pack);
 if(!pack.license?.name||!pack.license?.url||!pack.license?.verifiedAt||pack.license.name==="Unknown") throw new Error("Asset "+id+" has a missing or unknown license. Refusing download.");
 if(pack.license.name!=="CC0 1.0 Universal"||pack.license.url!=="https://creativecommons.org/publicdomain/zero/1.0/") throw new Error("Asset "+id+" uses an unapproved v1 license: "+pack.license.name);
 if(!Array.isArray(asset.files)||asset.files.length===0||!asset.sha256||!asset.modelFile) throw new Error("Asset "+id+" has no generated integrity metadata.");
 const seen=new Set();
 for(const file of sortAssetFiles(asset.files)){
  if(seen.has(file.sha256)) throw new Error("Catalogue file list is not SHA-deduplicated for "+id);
  seen.add(file.sha256);
  const relative=safeRelative(file.path);
  if(!file.sourceUrl||!file.sha256||!Number.isInteger(file.sizeBytes)) throw new Error("Asset "+id+" has incomplete file metadata.");
  await materialize(pack.id,relative,file);
  for(const alias of file.aliases??[]) await materialize(pack.id,safeRelative(alias),file);
  sizesByHash.set(file.sha256,file.sizeBytes);
 }
 // The per-file SHA-256 values are the integrity authority. asset.sha256 remains a
 // catalogue-wide change detector, so verify it only when the importer has refreshed it.
 if(asset.catalogueDigestAlgorithm&&asset.catalogueDigestAlgorithm!==ASSET_CATALOGUE_DIGEST_ALGORITHM) throw new Error("Unsupported aggregate digest algorithm for "+id+": "+asset.catalogueDigestAlgorithm);
 if(asset.catalogueDigestAlgorithm===ASSET_CATALOGUE_DIGEST_ALGORITHM&&createAssetCatalogueDigest(asset.files)!==asset.sha256) throw new Error("Aggregate SHA-256 metadata mismatch for "+id+".");
}
const uniqueBytes=[...sizesByHash.values()].reduce((sum,size)=>sum+size,0);
console.log("Assets ready for "+compositionId+": "+requestedIds.length+" models, "+downloaded+" unique files downloaded, "+reused+" reused/linked, "+(uniqueBytes/1048576).toFixed(2)+" MiB unique cache data.");
