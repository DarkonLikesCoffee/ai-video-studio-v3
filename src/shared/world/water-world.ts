import type {EnvironmentBounds} from "./environment-world.ts";
export type WaterBodyKind="ocean"|"sea"|"lake"|"pond"|"river"|"stream"|"rapid"|"wetland"|"swamp"|"marsh"|"estuary"|"delta";
export type WaterFlowRegime="still"|"flowing"|"tidal"|"seasonal";
export type WaterPoint={x:number;z:number};
export type WaterBoundary={kind:"polygon";points:WaterPoint[]};
export type WaterHydrology={regime:WaterFlowRegime;flowDirection?:[number,number];sourceElevation?:number;outletElevation?:number;connections?:string[]};
export type WaterBodyDefinition={id:string;kind:WaterBodyKind;boundary:WaterBoundary;surfaceElevation:number;bedElevation?:number;depthOffset?:number;hydrology?:WaterHydrology};
export type WaterSystemConfig={bodies:WaterBodyDefinition[];shorelineBand?:number};
export type WaterPointSample={bodyId:string;kind:WaterBodyKind;surfaceElevation:number;terrainElevation:number;depth:number;signedShoreDistance:number;isWater:boolean;isShoreline:boolean;isSubmerged:boolean};
const finite=(n:number)=>Number.isFinite(n);
const pointSegmentDistance=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;const t=l===0?0:Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l));return Math.hypot(p.x-(a.x+t*dx),p.z-(a.z+t*dz));};
const pointInPolygon=(p:WaterPoint,pts:WaterPoint[])=>{let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i]!,b=pts[j]!;if(((a.z>p.z)!==(b.z>p.z))&&(p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x))inside=!inside;}return inside;};
const distanceToBoundary=(p:WaterPoint,pts:WaterPoint[])=>{let d=Infinity;for(let i=0;i<pts.length;i++)d=Math.min(d,pointSegmentDistance(p,pts[i]!,pts[(i+1)%pts.length]!));return d;};
const signedDistance=(p:WaterPoint,pts:WaterPoint[])=>(pointInPolygon(p,pts)?1:-1)*distanceToBoundary(p,pts);
export const validateWaterSystemConfig=(value:unknown):string[]=>{
 const errors:string[]=[];if(!value||typeof value!=="object"||Array.isArray(value))return["water config must be an object"];
 const config=value as Partial<WaterSystemConfig>;if(!Array.isArray(config.bodies))errors.push("water.bodies must be an array");const bodies=Array.isArray(config.bodies)?config.bodies:[],ids=new Set<string>();
 const kinds:WaterBodyKind[]=["ocean","sea","lake","pond","river","stream","rapid","wetland","swamp","marsh","estuary","delta"];
 bodies.forEach((body,i)=>{const p="water.bodies["+i+"]";if(!body||typeof body!=="object"){errors.push(p+" must be an object");return;}
 if(typeof body.id!=="string"||!body.id.trim())errors.push(p+".id must be a non-empty string");else if(ids.has(body.id))errors.push(p+".id must be unique");else ids.add(body.id);
 if(!kinds.includes(body.kind))errors.push(p+".kind is unsupported");if(!finite(body.surfaceElevation))errors.push(p+".surfaceElevation must be finite");
 if(body.bedElevation!==undefined&&!finite(body.bedElevation))errors.push(p+".bedElevation must be finite");if(body.depthOffset!==undefined&&(!finite(body.depthOffset)||body.depthOffset<0))errors.push(p+".depthOffset must be finite and non-negative");
 if(body.boundary?.kind!=="polygon"||!Array.isArray(body.boundary.points))errors.push(p+".boundary must be a polygon with points");else{const pts=body.boundary.points;if(pts.length<3)errors.push(p+".boundary requires at least three points");pts.forEach((v,j)=>{if(!v||!finite(v.x)||!finite(v.z))errors.push(p+".boundary.points["+j+"] must contain finite x and z");});if(pts.length>=3&&pts.every(v=>v&&finite(v.x)&&finite(v.z))){const area=pts.reduce((s,v,j)=>{const n=pts[(j+1)%pts.length]!;return s+v.x*n.z-n.x*v.z;},0)/2;if(Math.abs(area)<1e-5)errors.push(p+".boundary polygon must have non-zero area");if(new Set(pts.map(v=>v.x+","+v.z)).size!==pts.length)errors.push(p+".boundary polygon must not repeat vertices");}}
 if(body.hydrology){if(!["still","flowing","tidal","seasonal"].includes(body.hydrology.regime))errors.push(p+".hydrology.regime is unsupported");const d=body.hydrology.flowDirection;if(d&&(!Array.isArray(d)||d.length!==2||!d.every(finite)||Math.hypot(...d)<1e-6))errors.push(p+".hydrology.flowDirection must be a non-zero finite [x,z] vector");for(const f of ["sourceElevation","outletElevation"] as const)if(body.hydrology[f]!==undefined&&!finite(body.hydrology[f]!))errors.push(p+".hydrology."+f+" must be finite");if(body.hydrology.connections&&(!Array.isArray(body.hydrology.connections)||body.hydrology.connections.some(id=>typeof id!=="string"||!id.trim())))errors.push(p+".hydrology.connections must contain non-empty body IDs");}
 });
 if(config.shorelineBand!==undefined&&(!finite(config.shorelineBand)||config.shorelineBand<0))errors.push("water.shorelineBand must be finite and non-negative");for(const b of bodies)if(b?.hydrology?.connections)for(const id of b.hydrology.connections)if(!ids.has(id))errors.push("water body "+b.id+" connects to unknown body "+id);return errors;
};
export const assertWaterSystemConfigValid=(config:WaterSystemConfig):void=>{const e=validateWaterSystemConfig(config);if(e.length)throw new Error("Invalid water configuration:\n- "+e.join("\n- "));};
export type WaterWorldFields={bodies:readonly WaterBodyDefinition[];bodyAt:(x:number,z:number)=>WaterBodyDefinition|undefined;sampleAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>WaterPointSample|undefined;isWaterAt:(x:number,z:number)=>boolean;surfaceElevationAt:(x:number,z:number)=>number|undefined;depthAt:(x:number,z:number,terrainHeightAt?:(x:number,z:number)=>number)=>number;shorelineDistanceAt:(x:number,z:number)=>number;signedShoreDistanceAt:(x:number,z:number)=>number;isShorelineAt:(x:number,z:number,band?:number)=>boolean;isSubmergedAt:(x:number,z:number,terrainHeightAt:(x:number,z:number)=>number)=>boolean;isInsideWaterBounds:(x:number,z:number)=>boolean;bounds:EnvironmentBounds|undefined};
export const createWaterWorldFields=(config:WaterSystemConfig):WaterWorldFields=>{
 assertWaterSystemConfigValid(config);const bodies=[...config.bodies].sort((a,b)=>a.id.localeCompare(b.id));
 const bb=bodies.map(body=>{const xs=body.boundary.points.map(p=>p.x),zs=body.boundary.points.map(p=>p.z);return{minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};});
 const bounds=bb.length?{minX:Math.min(...bb.map(b=>b.minX)),maxX:Math.max(...bb.map(b=>b.maxX)),minZ:Math.min(...bb.map(b=>b.minZ)),maxZ:Math.max(...bb.map(b=>b.maxZ))}:undefined;
 const candidates=(x:number,z:number)=>bodies.filter((body,i)=>{const b=bb[i]!;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&pointInPolygon({x,z},body.boundary.points);});
 const bodyAt=(x:number,z:number)=>candidates(x,z).sort((a,b)=>{const dep=(v:WaterBodyDefinition)=>v.surfaceElevation-(v.bedElevation??v.surfaceElevation)+(v.depthOffset??0);return dep(b)-dep(a)||a.id.localeCompare(b.id);})[0];
 const signedShoreDistanceAt=(x:number,z:number)=>{const p={x,z},inside=bodies.filter(b=>pointInPolygon(p,b.boundary.points));if(inside.length)return Math.min(...inside.map(b=>distanceToBoundary(p,b.boundary.points)));let nearest=Infinity;for(const b of bodies)nearest=Math.min(nearest,distanceToBoundary(p,b.boundary.points));return nearest===Infinity?-Infinity:-nearest;};
 const shorelineDistanceAt=(x:number,z:number)=>Math.abs(signedShoreDistanceAt(x,z));
 const sampleAt=(x:number,z:number,height:(x:number,z:number)=>number):WaterPointSample|undefined=>{const b=bodyAt(x,z);if(!b)return;const y=height(x,z),d=Math.max(0,b.surfaceElevation-(b.bedElevation??y)+(b.depthOffset??0)),shore=distanceToBoundary({x,z},b.boundary.points);return{bodyId:b.id,kind:b.kind,surfaceElevation:b.surfaceElevation,terrainElevation:y,depth:d,signedShoreDistance:shore,isWater:true,isShoreline:shore<=(config.shorelineBand??0),isSubmerged:y<b.surfaceElevation};};
 return{bodies,bodyAt,sampleAt,isWaterAt:(x,z)=>Boolean(bodyAt(x,z)),surfaceElevationAt:(x,z)=>bodyAt(x,z)?.surfaceElevation,
 depthAt:(x,z,height)=>{const b=bodyAt(x,z);return b?Math.max(0,b.surfaceElevation-(b.bedElevation??(height?height(x,z):b.surfaceElevation))+(b.depthOffset??0)):0;},
 shorelineDistanceAt,signedShoreDistanceAt,isShorelineAt:(x,z,band=config.shorelineBand??0)=>band>0&&shorelineDistanceAt(x,z)<=band,
 isSubmergedAt:(x,z,height)=>{const b=bodyAt(x,z);return Boolean(b&&height(x,z)<b.surfaceElevation);},
 isInsideWaterBounds:(x,z)=>Boolean(bounds&&x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ),bounds};
};
/** Ear-clips a simple polygon (including concave coves) into a deterministic still-water surface. */
export const createWaterSurfaceGeometry=(body:WaterBodyDefinition,subdivisionsPerEdge=1)=>{
 if(!Number.isInteger(subdivisionsPerEdge)||subdivisionsPerEdge<1||subdivisionsPerEdge>128)throw new Error("subdivisionsPerEdge must be an integer from 1 to 128");
 const source=body.boundary.points;if(source.length<3)throw new Error("Water surface requires at least three boundary points");const pts:WaterPoint[]=[];
 for(let i=0;i<source.length;i++){const a=source[i]!,b=source[(i+1)%source.length]!;pts.push(a);for(let s=1;s<subdivisionsPerEdge;s++){const t=s/subdivisionsPerEdge;pts.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}}
 const area=pts.reduce((sum,p,i)=>{const n=pts[(i+1)%pts.length]!;return sum+p.x*n.z-n.x*p.z;},0)/2,ccw=area>0,remaining=pts.map((_,i)=>i),triangles:number[]=[];
 const orient=(a:WaterPoint,b:WaterPoint,c:WaterPoint)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const inside=(p:WaterPoint,a:WaterPoint,b:WaterPoint,c:WaterPoint)=>{const v=[orient(p,a,b),orient(p,b,c),orient(p,c,a)];return ccw?v.every(x=>x>=-1e-8):v.every(x=>x<=1e-8);};
 let guard=remaining.length*remaining.length;while(remaining.length>3&&guard-->0){let clipped=false;for(let k=0;k<remaining.length;k++){const a=remaining[(k-1+remaining.length)%remaining.length]!,b=remaining[k]!,c=remaining[(k+1)%remaining.length]!,turn=orient(pts[a]!,pts[b]!,pts[c]!);if((ccw&&turn<=1e-8)||(!ccw&&turn>=-1e-8))continue;if(remaining.some(i=>i!==a&&i!==b&&i!==c&&inside(pts[i]!,pts[a]!,pts[b]!,pts[c]!)))continue;triangles.push(a,b,c);remaining.splice(k,1);clipped=true;break;}if(!clipped)throw new Error("Water boundary cannot be triangulated; provide a simple non-self-intersecting polygon");}if(remaining.length===3)triangles.push(...remaining);
 const vertices:number[]=[];pts.forEach(p=>vertices.push(p.x,body.surfaceElevation,p.z));return{vertices,indices:triangles,center:pts.reduce((s,p)=>({x:s.x+p.x/pts.length,z:s.z+p.z/pts.length}),{x:0,z:0})};
};
