import type {RiverControlPoint,RiverDefinition,RiverGeometryConfig,WaterPoint} from "./water-world.ts";

const EPS=1e-8;
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const dist=(a:WaterPoint,b:WaterPoint)=>Math.hypot(b.x-a.x,b.z-a.z);
const add=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x+b.x,z:a.z+b.z});
const sub=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x-b.x,z:a.z-b.z});
const mul=(a:WaterPoint,s:number):WaterPoint=>({x:a.x*s,z:a.z*s});
const dot=(a:WaterPoint,b:WaterPoint)=>a.x*b.x+a.z*b.z;
const cross=(a:WaterPoint,b:WaterPoint)=>a.x*b.z-a.z*b.x;
const norm=(a:WaterPoint)=>{const l=Math.hypot(a.x,a.z);return l>EPS?{x:a.x/l,z:a.z/l}:undefined;};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const DEFAULTS:Required<RiverGeometryConfig>={maxSampleSpacing:4,maxMiterRatio:2.5,bendRadiusSafetyMargin:1,maxSamples:4096,minimumBendRadius:0};

export type RiverGeometrySample={
 x:number;z:number;tangent:WaterPoint;normal:WaterPoint;
 distanceAlongCenterline:number;segmentStartDistance:number;segmentLength:number;
 waterSurfaceElevation:number;width:number;bedDepth:number;segmentIndex:number;segmentFraction:number;
};
export type RiverGeneratedGeometry={
 riverId:string;centerline:RiverGeometrySample[];
 /** One left/right cross-section endpoint per centreline station, including one-sided corner stations. */
 leftBoundary:WaterPoint[];rightBoundary:WaterPoint[];
 /** Joined channel edges. Inner corners are trimmed; outer corners use bevel joins. */
 leftBoundaryPath:WaterPoint[];rightBoundaryPath:WaterPoint[];
 footprint:WaterPoint[];approximationError:0;maxSamples:number;maxMiterRatio:number;warnings:string[];
};
export type RiverGeometryValidation={valid:boolean;errors:string[];warnings:string[]};

const validateConfig=(c:RiverGeometryConfig):string[]=>{
 const errors:string[]=[];
 for(const key of ["minimumBendRadius","maxSampleSpacing","bendRadiusSafetyMargin","maxMiterRatio"] as const){
  const v=c[key];if(v!==undefined&&(!finite(v)||v<0))errors.push("riverGeometry."+key+" must be finite and non-negative");
 }
 if(c.maxSampleSpacing!==undefined&&c.maxSampleSpacing<=0)errors.push("riverGeometry.maxSampleSpacing must be positive");
 if(c.maxMiterRatio!==undefined&&c.maxMiterRatio<1)errors.push("riverGeometry.maxMiterRatio must be at least 1");
 if(c.maxSamples!==undefined&&(!Number.isInteger(c.maxSamples)||c.maxSamples<3||c.maxSamples>100000))errors.push("riverGeometry.maxSamples must be an integer from 3 to 100000");
 return errors;
};
export const validateRiverGeometryConfig=(value:unknown):string[]=>{
 if(!value||typeof value!=="object"||Array.isArray(value))return ["riverGeometry must be an object"];
 return validateConfig(value as RiverGeometryConfig);
};
export const validateRiverDefinition=(value:unknown,path="river"):string[]=>{
 const e:string[]=[];
 if(!value||typeof value!=="object"||Array.isArray(value))return [path+" must be an object"];
 const r=value as Partial<RiverDefinition>;
 if(typeof r.id!=="string"||!r.id.trim())e.push(path+".id must be a non-empty string");
 if(r.kind!=="river"&&r.kind!=="stream")e.push(path+".kind must be river or stream");
 if(!Array.isArray(r.centerline)||r.centerline.length<2)e.push(path+".centerline requires at least two control points");
 if(Array.isArray(r.centerline)){
  r.centerline.forEach((p,i)=>{
   const q=p as Partial<RiverControlPoint>,at=path+".centerline["+i+"]";
   if(!q||typeof q!=="object"||Array.isArray(q)){e.push(at+" must be an object");return;}
   for(const k of ["x","z","waterSurfaceElevation","width","bedDepth"] as const)if(!finite(q[k] as number))e.push(at+"."+k+" must be finite");
   if(finite(q.width as number)&&q.width!<=0)e.push(at+".width must be positive");
   if(finite(q.bedDepth as number)&&q.bedDepth!<=0)e.push(at+".bedDepth must be positive");
  });
  for(let i=1;i<r.centerline.length;i++){
   const a=r.centerline[i-1]!,b=r.centerline[i]!;
   if(a&&b&&finite(a.x)&&finite(a.z)&&finite(b.x)&&finite(b.z)&&dist(a,b)<=EPS)e.push(path+".centerline has a duplicate or zero-length segment at "+(i-1));
  }
  for(let i=1;i<r.centerline.length-1;i++){
   const a=r.centerline[i-1]!,b=r.centerline[i]!,c=r.centerline[i+1]!;
   if(a&&b&&c&&[a.x,a.z,b.x,b.z,c.x,c.z].every(finite)){
    const incoming=norm(sub(b,a)),outgoing=norm(sub(c,b));
    if(incoming&&outgoing&&dot(incoming,outgoing)<-0.999999&&Math.abs(cross(incoming,outgoing))<=EPS)e.push(path+".centerline reverses direction at control point "+i);
   }
  }
 }
 for(const k of ["bankWidth","bankTransitionWidth","maxBankSlope"] as const){
  if(!finite(r[k] as number))e.push(path+"."+k+" must be finite");
  else if((r[k] as number)<0)e.push(path+"."+k+" must be non-negative");
 }
 if(finite(r.bankWidth as number)&&r.bankWidth===0)e.push(path+".bankWidth must be positive");
 return [...new Set(e)];
};

/** Sample the authored polyline. Straight-segment lengths and profile fractions are exact. */
const samplePolyline=(r:RiverDefinition,c:Required<RiverGeometryConfig>)=>{
 const samples:RiverGeometrySample[]=[];
 let cumulative=0;
 for(let segment=0;segment<r.centerline.length-1;segment++){
  const a=r.centerline[segment]!,b=r.centerline[segment+1]!;
  const delta={x:b.x-a.x,z:b.z-a.z},length=dist(a,b),tangent=norm(delta);
  if(!tangent)throw new Error("River "+r.id+" has a zero-length segment at "+segment);
  const normal={x:-tangent.z,z:tangent.x},steps=Math.max(1,Math.ceil(length/c.maxSampleSpacing));
  for(let j=0;j<=steps;j++){
   const u=j/steps;
   if(segment>0&&j===0){
    const previous=samples[samples.length-1]!;
    const turn=cross(previous.tangent,tangent);
    if(Math.abs(turn)<=EPS&&dot(previous.tangent,tangent)>0)continue;
   }
   if(samples.length>=c.maxSamples)throw new Error("River "+r.id+" exceeded riverGeometry.maxSamples while tessellating authored segments");
   samples.push({
    x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),tangent,normal,
    distanceAlongCenterline:cumulative+length*u,segmentStartDistance:cumulative,segmentLength:length,
    waterSurfaceElevation:lerp(a.waterSurfaceElevation,b.waterSurfaceElevation,u),
    width:lerp(a.width,b.width,u),bedDepth:lerp(a.bedDepth,b.bedDepth,u),
    segmentIndex:segment,segmentFraction:u
   });
  }
  cumulative+=length;
 }
 return samples;
};
const onSegment=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>Math.abs(cross(sub(b,a),sub(p,a)))<=EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.z>=Math.min(a.z,b.z)-EPS&&p.z<=Math.max(a.z,b.z)+EPS;
const intersects=(a:WaterPoint,b:WaterPoint,c:WaterPoint,d:WaterPoint)=>{
 const o1=cross(sub(b,a),sub(c,a)),o2=cross(sub(b,a),sub(d,a)),o3=cross(sub(d,c),sub(a,c)),o4=cross(sub(d,c),sub(b,c));
 if(((o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS))&&((o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS)))return true;
 return (Math.abs(o1)<=EPS&&onSegment(c,a,b))||(Math.abs(o2)<=EPS&&onSegment(d,a,b))||(Math.abs(o3)<=EPS&&onSegment(a,c,d))||(Math.abs(o4)<=EPS&&onSegment(b,c,d));
};
const selfIntersectionErrors=(line:readonly WaterPoint[],name:string,closed=false)=>{
 const errors:string[]=[],count=line.length-1;
 const boxes=Array.from({length:count},(_,i)=>{const a=line[i]!,b=line[i+1]!;return{minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z)};});
 for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
  const adjacent=j===i+1||(closed&&i===0&&j===count-1);
  if(adjacent){
   const shared=j===i+1?line[i+1]!:line[0]!;
   const awayA=j===i+1?sub(line[i]!,shared):sub(line[1]!,shared);
   const awayB=j===i+1?sub(line[j+1]!,shared):sub(line[count-1]!,shared);
   if(Math.abs(cross(awayA,awayB))<=EPS&&dot(awayA,awayB)>EPS)errors.push(name+" has overlapping adjacent edges at vertex "+(j===i+1?j:0));
   continue;
  }
  const A=boxes[i]!,B=boxes[j]!;
  if(A.maxX<B.minX-EPS||B.maxX<A.minX-EPS||A.maxZ<B.minZ-EPS||B.maxZ<A.minZ-EPS)continue;
  if(intersects(line[i]!,line[i+1]!,line[j]!,line[j+1]!))errors.push(name+" self-intersects between segments "+i+" and "+j);
 }
 return errors;
};
const signedArea=(p:readonly WaterPoint[])=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length]!;return sum+a.x*b.z-b.x*a.z;},0)/2;
const pointInPolygon=(p:WaterPoint,poly:readonly WaterPoint[])=>{
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i]!,b=poly[j]!;
  if(onSegment(p,a,b))return true;
  if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
 }
 return inside;
};
const lineIntersection=(p:WaterPoint,r:WaterPoint,q:WaterPoint,s:WaterPoint):WaterPoint|undefined=>{
 const denominator=cross(r,s);
 if(Math.abs(denominator)<=EPS)return undefined;
 const t=cross(sub(q,p),s)/denominator;
 return add(p,mul(r,t));
};
const samePoint=(a:WaterPoint,b:WaterPoint)=>dist(a,b)<=EPS;
const buildBoundaryPaths=(riverId:string,samples:RiverGeometrySample[],left:WaterPoint[],right:WaterPoint[],maxMiterRatio:number)=>{
 const leftPath:WaterPoint[]=[left[0]!],rightPath:WaterPoint[]=[right[0]!];
 let skipLeft:{segment:number;point:WaterPoint;tangent:WaterPoint}|undefined;
 let skipRight:{segment:number;point:WaterPoint;tangent:WaterPoint}|undefined;
 for(let i=1;i<samples.length;i++){
  const previous=samples[i-1]!,current=samples[i]!;
  if(samePoint(previous,current)){
   const turn=cross(previous.tangent,current.tangent);
   if(Math.abs(turn)<=EPS)throw new Error("River "+riverId+" has an unsupported duplicate collinear corner station");
   const corner={x:current.x,z:current.z},halfWidth=current.width/2;
   const leftInner=turn>0;
   const innerIn=leftInner?left[i-1]!:right[i-1]!,innerOut=leftInner?left[i]!:right[i]!;
   const miter=lineIntersection(innerIn,previous.tangent,innerOut,current.tangent);
   if(!miter)throw new Error("River "+riverId+" has parallel offset lines at corner "+previous.segmentIndex);
   const ratio=dist(miter,corner)/halfWidth;
   if(!finite(ratio)||ratio>maxMiterRatio+1e-7)throw new Error("River "+riverId+" corner "+previous.segmentIndex+" exceeds maxMiterRatio ("+ratio.toFixed(3)+" > "+maxMiterRatio+")");
   const incomingLength=previous.segmentLength;
   const outgoingLength=current.segmentLength;
   const incomingProjection=dot(sub(miter,corner),previous.tangent);
   const outgoingProjection=dot(sub(miter,corner),current.tangent);
   if(incomingLength+incomingProjection<=EPS||outgoingLength-outgoingProjection<=EPS)
    throw new Error("River "+riverId+" corner "+previous.segmentIndex+" miter consumes an adjacent segment; segment is too short for the channel width");
   const innerPath=leftInner?leftPath:rightPath;
   while(innerPath.length&&dot(sub(innerPath[innerPath.length-1]!,miter),previous.tangent)>EPS)innerPath.pop();
   if(!innerPath.length)throw new Error("River "+riverId+" corner "+previous.segmentIndex+" has no incoming boundary left after trimming");
   if(!samePoint(innerPath[innerPath.length-1]!,miter))innerPath.push(miter);
   if(leftInner){
    rightPath.push(right[i]!);
    skipLeft={segment:current.segmentIndex,point:miter,tangent:current.tangent};
   }else{
    leftPath.push(left[i]!);
    skipRight={segment:current.segmentIndex,point:miter,tangent:current.tangent};
   }
   continue;
  }
  if(!skipLeft||skipLeft.segment!==current.segmentIndex||dot(sub(left[i]!,skipLeft.point),skipLeft.tangent)>EPS)leftPath.push(left[i]!);
  if(!skipRight||skipRight.segment!==current.segmentIndex||dot(sub(right[i]!,skipRight.point),skipRight.tangent)>EPS)rightPath.push(right[i]!);
 }
 return{leftPath,rightPath};
};

export const validateGeneratedRiverGeometry=(value:unknown):RiverGeometryValidation=>{
 const errors:string[]=[],warnings:string[]=[];
 if(!value||typeof value!=="object"||Array.isArray(value))return{valid:false,errors:["generated river geometry must be an object"],warnings};
 const g=value as Partial<RiverGeneratedGeometry>;
 if(typeof g.riverId!=="string"||!g.riverId.trim())errors.push("generated geometry requires a riverId");
 const arrays=["centerline","leftBoundary","rightBoundary","leftBoundaryPath","rightBoundaryPath","footprint"] as const;
 for(const key of arrays)if(!Array.isArray(g[key]))errors.push(key+" must be an array");
 if(arrays.some(key=>!Array.isArray(g[key])))return{valid:false,errors,warnings};
 const samples=g.centerline as RiverGeometrySample[],left=g.leftBoundary as WaterPoint[],right=g.rightBoundary as WaterPoint[];
 const leftPath=g.leftBoundaryPath as WaterPoint[],rightPath=g.rightBoundaryPath as WaterPoint[],footprint=g.footprint as WaterPoint[];
 if(!Array.isArray(g.warnings))errors.push("warnings must be an array");
 else warnings.push(...g.warnings.filter((w):w is string=>typeof w==="string"));
 if(samples.length<2)errors.push("generated centreline requires at least two stations");
 if(left.length!==samples.length||right.length!==samples.length)errors.push("every centreline station must have exactly one corresponding left and right cross-section point");
 const validPoint=(p:unknown):p is WaterPoint=>Boolean(p&&typeof p==="object"&&!Array.isArray(p)&&finite((p as WaterPoint).x)&&finite((p as WaterPoint).z));
 for(let i=0;i<samples.length;i++){
  const s=samples[i] as RiverGeometrySample;
  if(!s||typeof s!=="object"||!validPoint(s)||!validPoint(s.tangent)||!validPoint(s.normal)){errors.push("station "+i+" contains malformed or non-finite coordinates");continue;}
  if(![s.distanceAlongCenterline,s.segmentStartDistance,s.segmentLength,s.waterSurfaceElevation,s.width,s.bedDepth,s.segmentIndex,s.segmentFraction].every(finite))errors.push("station "+i+" contains non-finite attributes");
  if(s.width<=0||s.bedDepth<=0)errors.push("station "+i+" has non-positive width or bed depth");
  if(!Number.isInteger(s.segmentIndex)||s.segmentIndex<0||s.segmentFraction< -EPS||s.segmentFraction>1+EPS||s.segmentLength<=EPS)errors.push("station "+i+" has invalid authored-segment coordinates");
  if(Math.abs(s.distanceAlongCenterline-(s.segmentStartDistance+s.segmentLength*s.segmentFraction))>Math.max(1e-5,s.segmentLength*1e-5))errors.push("station "+i+" distance does not match its exact authored-segment parameter");
  if(Math.abs(Math.hypot(s.tangent.x,s.tangent.z)-1)>1e-5||Math.abs(Math.hypot(s.normal.x,s.normal.z)-1)>1e-5||Math.abs(dot(s.tangent,s.normal))>1e-5||dist(s.normal,{x:-s.tangent.z,z:s.tangent.x})>1e-5)errors.push("station "+i+" has an invalid tangent/normal frame");
  if(i){
   const prev=samples[i-1] as RiverGeometrySample;
   if(validPoint(prev)){
    const step=dist(s,prev),stationStep=s.distanceAlongCenterline-prev.distanceAlongCenterline;
    if(stationStep< -EPS||Math.abs(step-stationStep)>Math.max(1e-5,step*1e-5))errors.push("station "+i+" has inconsistent order or distanceAlongCenterline");
    if(step<=EPS){
     const isCorner=prev.segmentIndex+1===s.segmentIndex&&prev.segmentFraction>=1-EPS&&s.segmentFraction<=EPS&&Math.abs(cross(prev.tangent,s.tangent))>EPS;
     if(!isCorner)errors.push("station "+i+" is a duplicate or zero-length station outside a valid one-sided corner pair");
    }
   }
  }
  const l=left[i],r=right[i];
  if(!validPoint(l)||!validPoint(r)) {errors.push("cross-section "+i+" contains missing or non-finite boundary points");continue;}
  const lv=sub(l,s),rv=sub(r,s),leftSide=cross(s.tangent,lv),rightSide=cross(s.tangent,rv);
  const projectedWidth=dot(sub(l,r),s.normal),mid=mul(add(lv,rv),0.5);
  if(leftSide<=EPS||rightSide>=-EPS||projectedWidth<=EPS)errors.push("cross-section "+i+" is collapsed or reversed");
  if(Math.abs(projectedWidth-s.width)>Math.max(1e-5,s.width*1e-5)||dist(mid,{x:0,z:0})>Math.max(1e-5,s.width*1e-5))errors.push("cross-section "+i+" does not preserve its authored width or centreline station");
 }
 const validateLine=(line:WaterPoint[],name:string)=>{
  if(line.length<2)errors.push(name+" requires at least two points");
  for(let i=0;i<line.length;i++)if(!validPoint(line[i]))errors.push(name+" contains non-finite or malformed point "+i);
  for(let i=1;i<line.length;i++)if(validPoint(line[i-1])&&validPoint(line[i])&&dist(line[i-1]!,line[i]!)<=EPS)errors.push(name+" has a zero-length edge at "+(i-1));
  if(line.every(validPoint))errors.push(...selfIntersectionErrors(line,name));
 };
 validateLine(leftPath,"left boundary path");validateLine(rightPath,"right boundary path");
 for(let i=0;i<leftPath.length-1;i++)for(let j=0;j<rightPath.length-1;j++){
  if(validPoint(leftPath[i])&&validPoint(leftPath[i+1])&&validPoint(rightPath[j])&&validPoint(rightPath[j+1])&&intersects(leftPath[i]!,leftPath[i+1]!,rightPath[j]!,rightPath[j+1]!))errors.push("left and right channel boundary paths intersect");
 }
 if(samples.every(p=>validPoint(p))&&left.length===samples.length&&right.length===samples.length&&left.every(validPoint)&&right.every(validPoint)&&finite(g.maxMiterRatio)&&g.maxMiterRatio!>=1){
  try{
   const canonical=buildBoundaryPaths(g.riverId!,samples,left,right,g.maxMiterRatio!);
   const samePath=(actual:WaterPoint[],expected:WaterPoint[])=>actual.length===expected.length&&actual.every((p,i)=>validPoint(p)&&expected[i]&&samePoint(p,expected[i]!));
   if(!samePath(leftPath,canonical.leftPath)||!samePath(rightPath,canonical.rightPath))errors.push("joined boundary paths do not match the paired cross-sections and authored corner-join contract");
  }catch(error){errors.push("boundary join validation failed: "+(error instanceof Error?error.message:String(error)));}
 }
 const expected=[...rightPath,...leftPath.slice().reverse()];
 if(footprint.length!==expected.length||footprint.some((p,i)=>!validPoint(p)||!expected[i]||!validPoint(expected[i])||!samePoint(p,expected[i]!)))errors.push("footprint does not match the joined left/right boundary paths");
 for(let i=0;i<footprint.length;i++)if(!validPoint(footprint[i]))errors.push("footprint contains non-finite or malformed point "+i);
 if(footprint.length>=3&&footprint.every(validPoint)){
  const closed=[...footprint,footprint[0]!];
  for(let i=0;i<footprint.length;i++)if(validPoint(footprint[i])&&validPoint(footprint[(i+1)%footprint.length])&&dist(footprint[i]!,footprint[(i+1)%footprint.length]!)<=EPS)errors.push("footprint has a zero-length closed edge at "+i);
  errors.push(...selfIntersectionErrors(closed,"footprint",true));
 }
 if(footprint.length<4||footprint.some(p=>!validPoint(p))||Math.abs(signedArea(footprint))<=EPS)errors.push("footprint is degenerate or has zero area");
 else if(signedArea(footprint)<0)errors.push("footprint winding is invalid; expected counter-clockwise");
 if(footprint.length>=4&&footprint.every(validPoint)){
  for(let i=0;i<samples.length;i++)if(validPoint(samples[i])&&!pointInPolygon(samples[i]!,footprint))errors.push("authoritative centreline station "+i+" lies outside the channel footprint");
 }
 if(!Number.isInteger(g.maxSamples)||!finite(g.maxSamples)||g.maxSamples!<3||samples.length>g.maxSamples!)errors.push("generated geometry has an invalid maxSamples limit or exceeds it");
 if(g.approximationError!==0)errors.push("authored polyline approximationError must be exactly zero");
 if(!finite(g.maxMiterRatio)||g.maxMiterRatio!<1)errors.push("generated geometry has an invalid maxMiterRatio");
 return{valid:errors.length===0,errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
};

export const generateRiverGeometry=(river:RiverDefinition,config:RiverGeometryConfig={}):RiverGeneratedGeometry=>{
 const input=validateRiverDefinition(river),cfg=validateConfig(config);
 if(input.length||cfg.length)throw new Error("Invalid river geometry input:\n- "+[...input,...cfg].join("\n- "));
 const c={...DEFAULTS,...config},centerline=samplePolyline(river,c);
 const leftBoundary=centerline.map(s=>add(s,mul(s.normal,s.width/2)));
 const rightBoundary=centerline.map(s=>sub(s,mul(s.normal,s.width/2)));
 const {leftPath:leftBoundaryPath,rightPath:rightBoundaryPath}=buildBoundaryPaths(river.id,centerline,leftBoundary,rightBoundary,c.maxMiterRatio);
 const footprint=[...rightBoundaryPath,...leftBoundaryPath.slice().reverse()];
 const warnings:string[]=[];
 const conservative=river.centerline.reduce((m,p)=>Math.max(m,p.width/2+river.bankWidth+c.bendRadiusSafetyMargin),0);
 for(let i=1;i<river.centerline.length-1;i++){
  const a=river.centerline[i-1]!,b=river.centerline[i]!,d=river.centerline[i+1]!;
  const ab=dist(a,b),bc=dist(b,d),ca=dist(d,a),area2=Math.abs(cross(sub(b,a),sub(d,a)));
  const radius=area2<=EPS?Infinity:ab*bc*ca/(2*area2);
  if(radius<Math.max(c.minimumBendRadius,conservative))warnings.push("authored bend-radius estimate at control point "+i+" is below the conservative warning threshold; final offset and footprint validation remains authoritative");
 }
 const geometry:RiverGeneratedGeometry={riverId:river.id,centerline,leftBoundary,rightBoundary,leftBoundaryPath,rightBoundaryPath,footprint,approximationError:0,maxSamples:c.maxSamples,maxMiterRatio:c.maxMiterRatio,warnings};
 const validation=validateGeneratedRiverGeometry(geometry);
 if(!validation.valid)throw new Error("Invalid generated geometry for river "+river.id+":\n- "+validation.errors.join("\n- "));
 return{...geometry,warnings:validation.warnings};
};
