import {createHash} from "node:crypto";
import {link, mkdir, readFile, rename, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const CACHE=path.join(ROOT,".cache","asset-import");
const ASSET_ROOT=path.join(ROOT,"src","shared","assets");
const INDEX=JSON.parse(await readFile(path.join(ASSET_ROOT,"catalogue","index.json"),"utf8"));
const SELECTION=JSON.parse(await readFile(path.join(ASSET_ROOT,"catalogue","import-selection.json"),"utf8"));
const CATALOGUE=JSON.parse(await readFile(path.join(ASSET_ROOT,"catalogue.json"),"utf8"));
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
const byHash=new Map();
const sizesByHash=new Map();
const downloadedByUrl=new Map();
const safeRelative=value=>{
 const decoded=decodeURIComponent(value);
 const normalized=path.posix.normalize(decoded.replace(/\\/g,"/"));
 if(!decoded||normalized==="."||normalized.startsWith("../")||normalized.startsWith("/")||normalized.includes("://")||normalized.split("/").includes("..")) throw new Error("Unsafe glTF dependency URI: "+value);
 return normalized;
};
const fetchFile=async url=>{
 const response=await fetch(url,{headers:{"User-Agent":"ai-video-studio-v3-asset-import"}});
 if(!response.ok) throw new Error("Asset source download failed ("+response.status+"): "+url);
 return Buffer.from(await response.arrayBuffer());
};
function parseModel(bytes,format){
 if(format!=="glb") return JSON.parse(bytes.toString("utf8"));
 if(bytes.toString("ascii",0,4)!=="glTF") throw new Error("Invalid GLB magic.");
 let offset=12;
 while(offset+8<=bytes.length){
  const length=bytes.readUInt32LE(offset),type=bytes.readUInt32LE(offset+4);
  offset+=8;
  const chunk=bytes.subarray(offset,offset+length);
  if(type===0x4e4f534a) return JSON.parse(chunk.toString("utf8").replace(/\0+$/g,"").trim());
  offset+=length;
 }
 throw new Error("GLB has no JSON chunk.");
}
async function ensureFile(packId,relative,record){
 const target=path.join(CACHE,packId,relative);
 await mkdir(path.dirname(target),{recursive:true});
 const prior=byHash.get(record.sha256);
 if(prior){
  try{
   const current=await readFile(target);
   if(sha256(current)===record.sha256&&current.length===record.sizeBytes) return;
  }catch{}
  await rm(target,{force:true});
  if(prior!==target) await link(prior,target);
  return;
 }
 try{
  const current=await readFile(target);
  if(sha256(current)===record.sha256&&current.length===record.sizeBytes){
   byHash.set(record.sha256,target);
   sizesByHash.set(record.sha256,current.length);
   return;
  }
 }catch{}
 const bytes=await fetchFile(record.sourceUrl);
 if(sha256(bytes)!==record.sha256) throw new Error("SHA-256 mismatch for "+packId+"/"+relative);
 if(bytes.length!==record.sizeBytes) throw new Error("Size mismatch for "+packId+"/"+relative);
 await rm(target,{force:true});
 const temporary=target+".download";
 await writeFile(temporary,bytes);
 await rename(temporary,target);
 byHash.set(record.sha256,target);
 sizesByHash.set(record.sha256,bytes.length);
}
async function downloadRecord(packId,relative,url){
 const target=path.join(CACHE,packId,relative);
 await mkdir(path.dirname(target),{recursive:true});
 const cached=downloadedByUrl.get(url);
 if(cached){
  const record={...cached,path:relative};
  await ensureFile(packId,relative,record);
  return record;
 }
 const bytes=await fetchFile(url);
 const record={path:relative,sourceUrl:url,sha256:sha256(bytes),sizeBytes:bytes.length};
 const prior=byHash.get(record.sha256);
 if(prior){
  await rm(target,{force:true});
  if(prior!==target) await link(prior,target);
 }else{
  await rm(target,{force:true});
  const temporary=target+".download";
  await writeFile(temporary,bytes);
  await rename(temporary,target);
  byHash.set(record.sha256,target);
  sizesByHash.set(record.sha256,bytes.length);
 }
 downloadedByUrl.set(url,record);
 return record;
}
await rm(CACHE,{recursive:true,force:true});
await mkdir(CACHE,{recursive:true});
const packs=new Map(INDEX.packs.map(pack=>[pack.id,pack]));
let requestedCount=0;
for(const item of SELECTION.assets){
 requestedCount++;
 const asset=CATALOGUE[item.id]??{};
 const pack=packs.get(item.pack);
 if(!pack) throw new Error("Unknown pack: "+item.pack);
 if(!pack.license?.name||!pack.license?.url||!pack.license?.verifiedAt||pack.license.name==="Unknown") throw new Error("Missing or unknown license for pack "+pack.id);
 if(pack.license.name!=="CC0 1.0 Universal"||pack.license.url!=="https://creativecommons.org/publicdomain/zero/1.0/") throw new Error("Unapproved license for pack "+pack.id);
 const slug=item.id.slice(item.id.indexOf("/")+1);
 const format=asset.format??(item.file.toLowerCase().endsWith(".glb")?"glb":"gltf");
 const sourcePrefix="https://raw.githubusercontent.com/"+INDEX.sourceRepository+"/"+INDEX.sourceRevision+"/";
 const sourceDirectory=pack.sourceDirectory.split("/").map(encodeURIComponent).join("/");
 const sourceUrl=asset.sourceUrl??(sourcePrefix+sourceDirectory+"/"+encodeURIComponent(item.file));
 if(!sourceUrl.startsWith(sourcePrefix)) throw new Error("Asset source is not pinned to the catalogue revision: "+item.id);
 const listed=new Map((asset.files??[]).map(file=>[file.path,file]));
 const modelFile=slug+"."+format;
 const modelRecord=(asset.files??[]).find(file=>file.sourceUrl===sourceUrl);
 const modelOutput=modelRecord?{...modelRecord,path:modelFile}:await downloadRecord(pack.id,modelFile,sourceUrl);
 if(modelRecord) await ensureFile(pack.id,modelFile,modelOutput);
 const modelBytes=await readFile(path.join(CACHE,pack.id,modelFile));
 const parsed=parseModel(modelBytes,format);
 const uris=new Set();
 for(const entry of [...(parsed.buffers??[]),...(parsed.images??[])]){
  if(!entry.uri||entry.uri.startsWith("data:")) continue;
  uris.add(safeRelative(entry.uri));
 }
 const requested=[modelOutput];
 for(const relative of [...uris].sort()){
  const record=listed.get(relative);
  if(record){
   requested.push({...record,path:relative});
   await ensureFile(pack.id,relative,record);
  }else{
   const dependencyUrl=new URL(relative,sourceUrl).toString();
   requested.push(await downloadRecord(pack.id,relative,dependencyUrl));
  }
 }
 const unique=new Map();
 for(const file of requested){
  const existing=unique.get(file.sha256);
  if(existing){
   if(file.path!==existing.path){
    existing.aliases.push(file.path);
    await ensureFile(pack.id,file.path,file);
   }
  }else{
   unique.set(file.sha256,{path:file.path,sourceUrl:file.sourceUrl,sha256:file.sha256,sizeBytes:file.sizeBytes,aliases:[]});
  }
 }
 const files=[...unique.values()].sort((a,b)=>a.path.localeCompare(b.path));
 for(const file of files) if(!file.aliases.length) delete file.aliases;
 const manifest={pack:pack.id,assetId:item.id,sourceRevision:INDEX.sourceRevision,modelFile,sourceUrl,files};
 const manifestDirectory=path.join(CACHE,pack.id,".asset-manifests");
 await mkdir(manifestDirectory,{recursive:true});
 await writeFile(path.join(manifestDirectory,slug+".json"),JSON.stringify(manifest,null,2)+"\n");
 console.log("Prepared "+item.id+" ("+files.length+" SHA-unique files).");
}
const uniqueBytes=[...sizesByHash.values()].reduce((sum,size)=>sum+size,0);
console.log("Prepared "+requestedCount+" assets, "+byHash.size+" unique downloaded files, "+(uniqueBytes/1048576).toFixed(2)+" MiB unique source data.");
