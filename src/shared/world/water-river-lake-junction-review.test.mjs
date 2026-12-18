import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {copyFile,mkdir,readdir,readFile,stat} from "node:fs/promises";
import path from "node:path";

test("Phase 4.2 visual review renders four 1920x1080 PNGs and stages them for the CI artifact",{
 skip:process.env.CI!=="true"
},async()=>{
 const round="phase-4-2",output=path.join("out","review","RiverLakeJunctionReview",round);
 const rendered=spawnSync(process.execPath,["scripts/still.mjs","RiverLakeJunctionReview","0-3"],{
  stdio:"inherit",env:{...process.env,REVIEW_ROUND:round}
 });
 assert.equal(rendered.status,0,"RiverLakeJunctionReview still rendering must succeed");
 const files=(await readdir(output)).filter(name=>name.toLowerCase().endsWith(".png")).sort();
 assert.equal(files.length,4,"expected four rendered review PNGs");
 const artifactDir=path.join("out","ci-artifacts");
 await mkdir(artifactDir,{recursive:true});
 for(let i=0;i<files.length;i++){
  const source=path.join(output,files[i]!),bytes=await readFile(source),info=await stat(source);
  assert.ok(info.size>1000,files[i]+" must not be empty");
  assert.equal(bytes.toString("ascii",1,4),"PNG",files[i]+" must be a PNG");
  assert.equal(bytes.readUInt32BE(16),1920,files[i]+" width must be 1920");
  assert.equal(bytes.readUInt32BE(20),1080,files[i]+" height must be 1080");
  await copyFile(source,path.join(artifactDir,"Phase4-2-"+["top-down","straight-inlet","curved-inlet","seam-closeup"][i]+".png"));
 }
});
