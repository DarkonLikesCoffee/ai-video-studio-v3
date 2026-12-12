import {mkdir} from "node:fs/promises";
import {spawnSync} from "node:child_process";
const [id,...extraArgs]=process.argv.slice(2);
if(!id){console.error("Usage: npm run render -- <CompositionId>");process.exit(1);}
const assets = spawnSync(process.execPath, ["scripts/ensure-character-assets-for-composition.mjs", id], {stdio:"inherit"});
if (assets.status !== 0) process.exit(assets.status ?? 1);
await mkdir("out",{recursive:true});
const args=["remotion","render","src/index.ts",id,`out/${id}.mp4`,...extraArgs];
if(process.env.CI) args.push("--gl=swangle");
const result=spawnSync("npx",args,{stdio:"inherit"});
process.exit(result.status??1);
