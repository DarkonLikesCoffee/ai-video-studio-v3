import type {RiverControlPoint,RiverDefinition,RiverGeometryConfig,WaterPoint} from "./water-world.ts";

const EPS=1e-8;
const finite=(v:number)=>typeof v==="number"&&Number.isFinite(v);
const dist=(a:WaterPoint,b:WaterPoint)=>Math.hypot(b.x-a.x,b.z-a.z);
const add=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x+b.x,z:a.z+b.z});
const sub=(a:WaterPoint,b:WaterPoint):WaterPoint=>({x:a.x-b.x,z:a.z-b.z});
const mul=(a:WaterPoint,s:number):WaterPoint=>({x:a.x*s,z:a.z*s});
const dot=(a:WaterPoint,b:WaterPoint)=>a.x*b.x+a.z*b.z;
const cross=(a:WaterPoint,b:WaterPoint)=>a.x*b.z-a.z*b.x;
const norm=(a:WaterPoint)=>{const l=Math.hypot(a.x,a.z);return l>EPS?{x:a.x/l,z:a.z/l}:undefined;};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const pointLerp=(a:WaterPoint,b:WaterPoint,t:number):WaterPoint=>({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)});
const DEFAULTS:Required<RiverGeometryConfig>={maxSampleSpacing:4,maxApproximationError:0.05,maxMiterRatio:2,bendRadiusSafetyMargin:1,maxSamples:4096,minimumBendRadius:0};

export type RiverGeometrySample={
 x:number;z:number;tangent:WaterPoint;normal:WaterPoint;
 distanceAlongCenterline:number;waterSurfaceElevation:number;width:number;bedDepth:number;
};
export type RiverBoundaryJoin={kind:"miter"|"bevel"|"trim";controlPointIndex:number;points:WaterPoint[]};
export type RiverGeneratedGeometry={
 riverId:string;centerline:RiverGeometrySample[];leftBoundary:WaterPoint[];rightBoundary:WaterPoint[];
 leftJoins:RiverBoundaryJoin[];rightJoins:RiverBoundaryJoin[];
 maxApproximationError:number;maxSamples:number;
 /** Positive signed area for the consistently counter-clockwise channel footprint. */
 footprint:WaterPoint[];approximationError:number;warnings:string[];
};
export type RiverGeometryValidation={valid:boolean;errors:string[];warnings:string[]};

const validateConfig=(c:RiverGeometryConfig):string[]=>{
 const errors:string[]=[];
 for(const key of ["minimumBendRadius","maxSampleSpacing","maxApproximationError","maxMiterRatio","bendRadiusSafetyMargin"] as const){
  const v=c[key];if(v!==undefined&&(!finite(v)||v<0))errors.push("riverGeometry."+key+" must be finite and non-negative");
 }
 if(c.maxSampleSpacing!==undefined&&c.maxSampleSpacing<=0)errors.push("riverGeometry.maxSampleSpacing must be positive");
 if(c.maxApproximationError!==undefined&&c.maxApproximationError<=0)errors.push("riverGeometry.maxApproximationError must be positive");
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
   if(!q||typeof q!=="object"){e.push(at+" must be an object");return;}
   for(const k of ["x","z","waterSurfaceElevation","width","bedDepth"] as const)if(!finite(q[k] as number))e.push(at+"."+k+" must be finite");
   if(finite(q.width as number)&&q.width!<=0)e.push(at+".width must be positive");
   if(finite(q.bedDepth as number)&&q.bedDepth!<=0)e.push(at+".bedDepth must be positive");
  });
  for(let i=1;i<r.centerline.length;i++){
   const a=r.centerline[i-1]!,b=r.centerline[i]!;
   if(a&&b&&finite(a.x)&&finite(a.z)&&finite(b.x)&&finite(b.z)&&dist(a,b)<=EPS)e.push(path+".centerline has a duplicate or zero-length segment at "+(i-1));
  }
 }
 for(const k of ["bankWidth","bankTransitionWidth","maxBankSlope"] as const){
  if(!finite(r[k] as number))e.push(path+"."+k+" must be finite");
  else if((r[k] as number)<0)e.push(path+"."+k+" must be non-negative");
 }
 if(finite(r.bankWidth as number)&&r.bankWidth===0)e.push(path+".bankWidth must be positive");
 return [...new Set(e)];
};

/** Centripetal Catmull-Rom interpolation (alpha = 0.5), evaluated over one control-point interval. */
const splinePoint=(points:readonly RiverControlPoint[],segment:number,u:number):WaterPoint=>{
 const p1=points[segment]!,p2=points[segment+1]!;
 const p0=segment===0?{x:2*p1.x-p2.x,z:2*p1.z-p2.z}:points[segment-1]!;
 const p3=segment+2>=points.length?{x:2*p2.x-p1.x,z:2*p2.z-p1.z}:points[segment+2]!;
 const xy=(p:WaterPoint)=>p;
 const knot=(a:WaterPoint,b:WaterPoint)=>Math.max(EPS,Math.sqrt(dist(a,b)));
 const t0=0,t1=t0+knot(xy(p0),xy(p1)),t2=t1+knot(xy(p1),xy(p2)),t3=t2+knot(xy(p2),xy(p3)),t=lerp(t1,t2,u);
 const l=(a:WaterPoint,b:WaterPoint,ta:number,tb:number)=>pointLerp(a,b,(t-ta)/(tb-ta));
 const A1=l(p0,p1,t0,t1),A2=l(p1,p2,t1,t2),A3=l(p2,p3,t2,t3);
 const B1=pointLerp(A1,A2,(t-t0)/(t2-t0)),B2=pointLerp(A2,A3,(t-t1)/(t3-t1));
 return pointLerp(B1,B2,(t-t1)/(t2-t1));
};
const tangentAt=(points:readonly RiverControlPoint[],segment:number,u:number):WaterPoint|undefined=>{
 const h=1e-4,a=splinePoint(points,segment,Math.max(0,u-h)),b=splinePoint(points,segment,Math.min(1,u+h));
 return norm(sub(b,a));
};
const pointLineError=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>{
 const ab=sub(b,a),l=dot(ab,ab);if(l<EPS)return dist(p,a);
 const t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/l));return dist(p,add(a,mul(ab,t)));
};
const radiusAt=(a:WaterPoint,b:WaterPoint,c:WaterPoint)=>{
 const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a),area2=Math.abs(cross(sub(b,a),sub(c,a)));
 return area2<EPS?Infinity:ab*bc*ca/(2*area2);
};
type RawSample={point:WaterPoint;segment:number;u:number;};
const sampleCurve=(r:RiverDefinition,c:Required<RiverGeometryConfig>)=>{
 const raw:RawSample[]=[];let maxError=0;
 const push=(segment:number,u:number)=>{const p=splinePoint(r.centerline,segment,u);if(!raw.length||dist(raw[raw.length-1]!.point,p)>EPS||raw[raw.length-1]!.segment!==segment)raw.push({point:p,segment,u});};
 const recurse=(segment:number,u0:number,u1:number,p0:WaterPoint,p1:WaterPoint,depth:number)=>{
  const um=(u0+u1)/2,uq1=(u0+um)/2,uq3=(um+u1)/2,pm=splinePoint(r.centerline,segment,um),pq1=splinePoint(r.centerline,segment,uq1),pq3=splinePoint(r.centerline,segment,uq3);
  const error=Math.max(pointLineError(pm,p0,p1),pointLineError(pq1,p0,p1),pointLineError(pq3,p0,p1));
  const t0=tangentAt(r.centerline,segment,u0),tm=tangentAt(r.centerline,segment,um),t1=tangentAt(r.centerline,segment,u1);
  const angle=(a:WaterPoint|undefined,b:WaterPoint|undefined)=>a&&b?Math.acos(Math.max(-1,Math.min(1,dot(a,b)))):Math.PI;
  const tangentAngle=Math.max(angle(t0,tm),angle(tm,t1));
  const chord=dist(p0,p1),r0=radiusAt(p0,pm,p1);
  const width0=lerp(r.centerline[segment]!.width,r.centerline[segment+1]!.width,u0);
  const width1=lerp(r.centerline[segment]!.width,r.centerline[segment+1]!.width,u1);
  const elev0=lerp(r.centerline[segment]!.waterSurfaceElevation,r.centerline[segment+1]!.waterSurfaceElevation,u0);
  const elev1=lerp(r.centerline[segment]!.waterSurfaceElevation,r.centerline[segment+1]!.waterSurfaceElevation,u1);
  const split=error>c.maxApproximationError||chord>c.maxSampleSpacing||tangentAngle>Math.PI/18||
   Math.abs(width1-width0)>Math.max(0.05,Math.min(width0,width1)*0.05)||
   Math.abs(elev1-elev0)>Math.max(0.05,chord*0.02)||
   (finite(r0)&&r0<Math.max(width0,width1)*0.75);
  if(split){
   if(depth>=24)throw new Error("River "+r.id+" adaptive sampling did not converge within riverGeometry.maxApproximationError="+c.maxApproximationError);
   if(raw.length>=c.maxSamples-1)throw new Error("River "+r.id+" exceeded riverGeometry.maxSamples before meeting approximation constraints");
   recurse(segment,u0,um,p0,pm,depth+1);recurse(segment,um,u1,pm,p1,depth+1);
  }else{maxError=Math.max(maxError,error);push(segment,u1);}
 };
 for(let i=0;i<r.centerline.length-1;i++){
  const p0=splinePoint(r.centerline,i,0),p1=splinePoint(r.centerline,i,1);
  push(i,0);
  recurse(i,0,1,p0,p1,0);
 }
 if(raw.length>c.maxSamples)throw new Error("River "+r.id+" exceeded riverGeometry.maxSamples");
 return{raw,maxError};
};
const onSegment=(p:WaterPoint,a:WaterPoint,b:WaterPoint)=>Math.abs(cross(sub(b,a),sub(p,a)))<=EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.z>=Math.min(a.z,b.z)-EPS&&p.z<=Math.max(a.z,b.z)+EPS;
const intersects=(a:WaterPoint,b:WaterPoint,c:WaterPoint,d:WaterPoint)=>{
 const o1=cross(sub(b,a),sub(c,a)),o2=cross(sub(b,a),sub(d,a)),o3=cross(sub(d,c),sub(a,c)),o4=cross(sub(d,c),sub(b,c));
 if(((o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS))&&((o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS)))return true;
 return (Math.abs(o1)<=EPS&&onSegment(c,a,b))||(Math.abs(o2)<=EPS&&onSegment(d,a,b))||(Math.abs(o3)<=EPS&&onSegment(a,c,d))||(Math.abs(o4)<=EPS&&onSegment(b,c,d));
};
const selfIntersectionErrors=(line:readonly WaterPoint[],name:string,closed=false)=>{
 const e:string[]=[];
 const count=line.length-1;
 const bounds=(a:WaterPoint,b:WaterPoint)=>({minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z)});
 const boxes=Array.from({length:count},(_,i)=>bounds(line[i]!,line[i+1]!));
 for(let i=0;i<count;i++)for(let j=i+2;j<count;j++){
  if(closed&&i===0&&j===count-1)continue;
  const a=line[i]!,b=line[i+1]!,c=line[j]!,d=line[j+1]!;
  const A=boxes[i]!,B=boxes[j]!;
  if(A.maxX<B.minX-EPS||B.maxX<A.minX-EPS||A.maxZ<B.minZ-EPS||B.maxZ<A.minZ-EPS)continue;
  if(intersects(a,b,c,d)){
   const fmt=(p:WaterPoint)=>"("+p.x.toFixed(5)+","+p.z.toFixed(5)+")";
   e.push(name+" self-intersects between segments "+i+" "+fmt(a)+"->"+fmt(b)+" and "+j+" "+fmt(c)+"->"+fmt(d));
  }
 }
 return e;
};
const buildBoundary=(controlPoints:readonly RiverControlPoint[],side:1|-1,maxRatio:number)=>{
 const points:WaterPoint[]=[],joins:RiverBoundaryJoin[]=[];
 for(let i=0;i<controlPoints.length;i++){
  const p=controlPoints[i]!,prev=controlPoints[Math.max(0,i-1)]!,next=controlPoints[Math.min(controlPoints.length-1,i+1)]!;
  const incoming=i===0?norm(sub(next,p))!:norm(sub(p,prev))!;
  const outgoing=i===controlPoints.length-1?incoming:norm(sub(next,p))!;
  const n0={x:-incoming.z*side,z:incoming.x*side},n1={x:-outgoing.z*side,z:outgoing.x*side};
  const half=p.width/2,den=1+dot(n0,n1),miter=den>EPS?mul(add(n0,n1),half/den):undefined;
  const ratio=miter?dist({x:0,z:0},miter)/half:Infinity;
  if(i===0){points.push(add({x:p.x,z:p.z},mul(n1,half)));continue;}
  if(i===controlPoints.length-1){points.push(add({x:p.x,z:p.z},mul(n0,half)));continue;}
  const turn=cross(incoming,outgoing),isInner=side*turn>EPS;
  // Offset joins belong to authored waypoints, not every adaptive spline
  // sample. The inside offset lines are trimmed at their intersection;
  // only the outside miter is subject to the spike limit.
  if(miter&&(isInner||ratio<=maxRatio+EPS)){
   const q=add({x:p.x,z:p.z},miter);
   points.push(q);
   joins.push({kind:isInner&&ratio>maxRatio+EPS?"trim":"miter",controlPointIndex:i,points:[q]});
  }else{
   if(!miter)throw new Error("River boundary has an undefined offset join at control point "+i);
   const entry=add({x:p.x,z:p.z},mul(n0,half)),exit=add({x:p.x,z:p.z},mul(n1,half));
   points.push(entry,exit);
   joins.push({kind:"bevel",controlPointIndex:i,points:[entry,exit]});
  }
 }
 return{points,joins};
};
const signedArea=(p:readonly WaterPoint[])=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length]!;return sum+a.x*b.z-b.x*a.z;},0)/2;
export const validateGeneratedRiverGeometry=(g:RiverGeneratedGeometry):RiverGeometryValidation=>{
 const errors:string[]=[],warnings=[...g.warnings],samples=g.centerline;
 if(samples.length<2)errors.push("generated centreline requires at least two samples");
 errors.push(...selfIntersectionErrors(samples,"generated centreline"));
 for(let i=0;i<samples.length;i++){
  const s=samples[i]!;
  if(![s.x,s.z,s.tangent.x,s.tangent.z,s.normal.x,s.normal.z,s.distanceAlongCenterline,s.waterSurfaceElevation,s.width,s.bedDepth].every(finite))errors.push("sample "+i+" contains non-finite coordinates or attributes");
  if(s.width<=0||s.bedDepth<=0)errors.push("sample "+i+" has non-positive width or bed depth");
  if(Math.abs(Math.hypot(s.tangent.x,s.tangent.z)-1)>1e-5)errors.push("sample "+i+" has an unstable tangent");
  if(i&&dist(s,samples[i-1]!)<=EPS)errors.push("generated centreline has a zero-length segment at "+(i-1));
  if(i>0&&i<samples.length-1){
   const radius=radiusAt(samples[i-1]!,s,samples[i+1]!);
   if(radius< s.width/2)warnings.push("sample "+i+" has high curvature relative to local channel width; generated offsets remain authoritative");
   const before=norm(sub(s,samples[i-1]!)),after=norm(sub(samples[i+1]!,s));
   if(!before||!after||dot(before,after)<-0.95)errors.push("sample "+i+" has an unstable or reversing tangent");
  }
 }
 for(const [name,line] of [["left boundary",g.leftBoundary],["right boundary",g.rightBoundary]] as const){
  if(line.length<2)errors.push(name+" requires at least two points");
  if(line.some(p=>!finite(p.x)||!finite(p.z)))errors.push(name+" contains non-finite coordinates");
  errors.push(...selfIntersectionErrors(line,name));
  for(let i=1;i<line.length;i++)if(dist(line[i-1]!,line[i]!)<=EPS)errors.push(name+" has a zero-length segment at "+(i-1));
 }
 const closest=(p:WaterPoint,line:readonly WaterPoint[])=>{
  let best:WaterPoint|undefined,bestDistance=Infinity;
  for(let i=0;i<line.length-1;i++){
   const a=line[i]!,b=line[i+1]!,ab=sub(b,a),length=dot(ab,ab),t=length<=EPS?0:Math.max(0,Math.min(1,dot(sub(p,a),ab)/length));
   const q=add(a,mul(ab,t)),d=dist(p,q);if(d<bestDistance){best=q;bestDistance=d;}
  }
  return best;
 };
 for(let i=0;i<samples.length;i++){
  const s=samples[i]!,left=closest(s,g.leftBoundary),right=closest(s,g.rightBoundary);
  if(!left||!right){errors.push("cross-section "+i+" has no boundary support");continue;}
  const leftSide=cross(s.tangent,sub(left,s)),rightSide=cross(s.tangent,sub(right,s));
  if(leftSide<=EPS||rightSide>=-EPS||leftSide-rightSide<=EPS)errors.push("cross-section "+i+" is collapsed or reversed");
 }
 for(let i=0;i<g.leftBoundary.length-1;i++)for(let j=0;j<g.rightBoundary.length-1;j++){
  if(intersects(g.leftBoundary[i]!,g.leftBoundary[i+1]!,g.rightBoundary[j]!,g.rightBoundary[j+1]!))errors.push("left and right channel boundaries intersect");
 }
 if(g.footprint.some(p=>!finite(p.x)||!finite(p.z)))errors.push("footprint contains non-finite coordinates");
 if(g.footprint.length>=3)errors.push(...selfIntersectionErrors([...g.footprint,g.footprint[0]!],"footprint",true));
 if(g.footprint.length<4||Math.abs(signedArea(g.footprint))<=EPS)errors.push("footprint is degenerate or has zero area");
 else if(signedArea(g.footprint)<0)errors.push("footprint winding is invalid; expected counter-clockwise");
 if(g.centerline.length>g.maxSamples)errors.push("generated geometry exceeds maxSamples");
 if(g.approximationError>g.maxApproximationError+EPS)errors.push("generated geometry exceeds maxApproximationError");
 return{valid:errors.length===0,errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
};

export const generateRiverGeometry=(river:RiverDefinition,config:RiverGeometryConfig={}):RiverGeneratedGeometry=>{
 const inputErrors=validateRiverDefinition(river),cfgErrors=validateConfig(config);
 if(inputErrors.length||cfgErrors.length)throw new Error("Invalid river geometry input:\n- "+[...inputErrors,...cfgErrors].join("\n- "));
 const c={...DEFAULTS,...config};
 const {raw,maxError}=sampleCurve(river,c);
 if(maxError>c.maxApproximationError+EPS)throw new Error("River "+river.id+" exceeded riverGeometry.maxApproximationError: "+maxError+" > "+c.maxApproximationError);
 if(raw.length>c.maxSamples)throw new Error("River "+river.id+" exceeded riverGeometry.maxSamples");
 const segmentLengths=new Map<number,number>();
 for(let i=1;i<raw.length;i++){const a=raw[i-1]!,b=raw[i]!;if(a.segment===b.segment)segmentLengths.set(a.segment,(segmentLengths.get(a.segment)??0)+dist(a.point,b.point));}
 const cumulativeBySegment=new Map<number,number>();let globalLength=0;
 const samples:RiverGeometrySample[]=[];
 for(let i=0;i<raw.length;i++){
  const item=raw[i]!,previous=raw[i-1];
  if(previous)globalLength+=dist(previous.point,item.point);
  if(previous&&dist(previous.point,item.point)<=EPS)continue;
  if(!previous||previous.segment!==item.segment)cumulativeBySegment.set(item.segment,0);
  else cumulativeBySegment.set(item.segment,(cumulativeBySegment.get(item.segment)??0)+dist(previous.point,item.point));
  const segmentLength=segmentLengths.get(item.segment)??0;
  const local=(cumulativeBySegment.get(item.segment)??0)/(segmentLength||1);
  const a=river.centerline[item.segment]!,b=river.centerline[item.segment+1]!;
  const tangent=tangentAt(river.centerline,item.segment,item.u)??(previous?norm(sub(item.point,previous.point)):undefined);
  if(!tangent)throw new Error("River "+river.id+" has an unstable endpoint tangent");
  samples.push({x:item.point.x,z:item.point.z,tangent,normal:{x:-tangent.z,z:tangent.x},
   distanceAlongCenterline:globalLength,waterSurfaceElevation:lerp(a.waterSurfaceElevation,b.waterSurfaceElevation,local),
   width:lerp(a.width,b.width,local),bedDepth:lerp(a.bedDepth,b.bedDepth,local)});
 }
 const warnings:string[]=[];
 const conservative=river.centerline.reduce((m,p)=>Math.max(m,p.width/2+river.bankWidth+c.bendRadiusSafetyMargin),0);
 if(samples.some((s,i)=>i>0&&i<samples.length-1&&radiusAt(samples[i-1]!,s,samples[i+1]!)<Math.max(c.minimumBendRadius,conservative)))
  warnings.push("authored bend-radius estimate is below the conservative warning threshold; final generated geometry validation remains authoritative");
 const left=buildBoundary(river.centerline,1,c.maxMiterRatio),right=buildBoundary(river.centerline,-1,c.maxMiterRatio);
 const footprint=[...right.points,...left.points.slice().reverse()];
 const geometry:RiverGeneratedGeometry={riverId:river.id,centerline:samples,leftBoundary:left.points,rightBoundary:right.points,
  leftJoins:left.joins,rightJoins:right.joins,footprint,approximationError:maxError,maxApproximationError:c.maxApproximationError,maxSamples:c.maxSamples,warnings};
 const validation=validateGeneratedRiverGeometry(geometry);
 if(!validation.valid)throw new Error("Invalid generated geometry for river "+river.id+":\n- "+validation.errors.join("\n- "));
 return{...geometry,warnings:validation.warnings};
};
