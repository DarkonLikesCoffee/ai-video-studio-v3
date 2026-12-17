import test from "node:test";
import assert from "node:assert/strict";
import {createRiverTerrainAdapter,createRiverTerrainMeshData} from "./water-river-terrain.ts";

const river={
  id:"test-river",kind:"river",
  centerline:[
    {x:0,z:-10,waterSurfaceElevation:5,width:4,bedDepth:2},
    {x:0,z:0,waterSurfaceElevation:4.8,width:6,bedDepth:1.8},
    {x:10,z:0,waterSurfaceElevation:4.6,width:8,bedDepth:1.6},
  ],
  bankWidth:4,bankTransitionWidth:12,maxBankSlope:4,
};
const straightRiver={
  id:"straight-test-river",kind:"river",
  centerline:[
    {x:0,z:-20,waterSurfaceElevation:5,width:4,bedDepth:2},
    {x:0,z:20,waterSurfaceElevation:5,width:4,bedDepth:2},
  ],
  bankWidth:4,bankTransitionWidth:12,maxBankSlope:1,
};
const terminalRiver={
  id:"terminal-test-river",kind:"river",
  centerline:[
    {x:0,z:0,waterSurfaceElevation:6,width:4,bedDepth:2},
    {x:0,z:12,waterSurfaceElevation:6.2,width:5,bedDepth:2.1},
    {x:12,z:12,waterSurfaceElevation:6.4,width:6,bedDepth:2.2},
  ],
  bankWidth:4,bankTransitionWidth:10,maxBankSlope:6,
};
const flatTerrain=()=>10;
const options=(terrainGradientBound=0,extra={})=>({
  terrainGradientBound,validationGridSpacing:1,maxValidationSamples:250000,
  geometry:{maxSampleSpacing:2},...extra,
});
const makeAdapter=(definition=river,terrain=flatTerrain,terrainGradientBound=0,extra={})=>
  createRiverTerrainAdapter(definition,terrain,options(terrainGradientBound,extra));
const makeStraightAdapter=(definition=straightRiver,terrain=flatTerrain,terrainGradientBound=0,extra={})=>
  createRiverTerrainAdapter(definition,terrain,options(terrainGradientBound,extra));

const coveredMeshConfig=(adapter,extraBounds=2)=>{
  const required=adapter.meshRequirements.requiredBounds,spacing=adapter.meshRequirements.maximumGridSpacing*.8;
  const bounds={
    minX:required.minX-extraBounds,maxX:required.maxX+extraBounds,
    minZ:required.minZ-extraBounds,maxZ:required.maxZ+extraBounds,
  };
  return{
    bounds,segmentsX:Math.ceil((bounds.maxX-bounds.minX)/spacing),
    segmentsZ:Math.ceil((bounds.maxZ-bounds.minZ)/spacing),
  };
};

test("river channel floor is below the water surface by the authored depth profile",()=>{
  const adapter=makeAdapter(),sample=adapter.sampleAt(0,-5);
  assert.ok(sample);assert.equal(sample.zone,"channel");
  assert.ok(sample.bedElevation<sample.waterSurfaceElevation);
  assert.ok(Math.abs(sample.waterSurfaceElevation-sample.bedElevation-sample.bedDepth)<1e-10);
  assert.equal(adapter.heightAt(0,-5),sample.bedElevation);
});

test("variable width and bed profiles interpolate along the authored centreline",()=>{
  const adapter=makeAdapter(),middle=adapter.sampleAt(0,-5);
  assert.ok(middle);assert.equal(middle.width,5);assert.equal(middle.waterSurfaceElevation,4.9);
  assert.equal(middle.bedDepth,1.9);assert.ok(Math.abs(middle.bedElevation-3)<1e-10);
  const later=adapter.sampleAt(4,0);
  assert.ok(later);assert.equal(later.width,6.8);assert.equal(later.waterSurfaceElevation,4.72);
  assert.equal(later.bedDepth,1.72);
});

test("channel and bank membership follow the exact Phase 1 miter/bevel footprint",()=>{
  const adapter=makeAdapter();
  const outsideBevel=adapter.sampleAt(-2,2);
  assert.ok(outsideBevel);assert.equal(outsideBevel.zone,"bank");
  assert.ok(outsideBevel.signedChannelDistance<0);
});

test("river terminates at the authored start cap without extending the full-depth channel",()=>{
  const adapter=makeAdapter(terminalRiver),bed=terminalRiver.centerline[0].waterSurfaceElevation-terminalRiver.centerline[0].bedDepth;
  const justInside=adapter.sampleAt(0,.1),atCap=adapter.sampleAt(0,0),justOutside=adapter.sampleAt(0,-.1);
  assert.ok(justInside);assert.ok(atCap);assert.ok(justOutside);
  assert.equal(justInside.zone,"channel");assert.equal(atCap.zone,"channel");
  assert.ok(justInside.width>=4&&justInside.width<4.02);assert.equal(atCap.width,4);
  assert.ok(Math.abs(atCap.bedElevation-bed)<1e-10);
  assert.equal(justOutside.zone,"bank");
  assert.ok(justOutside.signedChannelDistance<0);
  assert.ok(justOutside.terrainElevation>bed);
  assert.ok(justOutside.terrainElevation<justOutside.waterSurfaceElevation);
  assert.ok(adapter.heightAt(0,-4)>=justOutside.waterSurfaceElevation-1e-5);
  assert.equal(adapter.sampleAt(0,-14.1),undefined);
  assert.equal(adapter.heightAt(0,-14.1),10);
});

test("river terminates at the authored end cap with its terminal width/depth and a smooth finite apron",()=>{
  const adapter=makeAdapter(terminalRiver),end=terminalRiver.centerline.at(-1);
  const bed=end.waterSurfaceElevation-end.bedDepth;
  const justInside=adapter.sampleAt(11.9,12),atCap=adapter.sampleAt(12,12),justOutside=adapter.sampleAt(12.1,12);
  assert.ok(justInside);assert.ok(atCap);assert.ok(justOutside);
  assert.equal(justInside.zone,"channel");assert.equal(atCap.zone,"channel");
  assert.ok(Math.abs(atCap.width-6)<1e-10);
  assert.ok(Math.abs(atCap.bedDepth-2.2)<1e-10);
  assert.ok(Math.abs(atCap.bedElevation-bed)<1e-10);
  assert.equal(justOutside.zone,"bank");
  assert.ok(justOutside.signedChannelDistance<0);
  assert.ok(justOutside.terrainElevation>bed);
  assert.ok(justOutside.terrainElevation<justOutside.waterSurfaceElevation);
  assert.equal(adapter.heightAt(12+4+10,12),10);
  assert.equal(adapter.sampleAt(12+4+10.1,12),undefined);
});

test("terminal cap apron is continuous at start, end, bank shoulder and restored-terrain boundaries",()=>{
  const adapter=makeAdapter(terminalRiver);
  for(const [x,z] of [[0,0],[12,12]]){
    const towardStart=x===0?{inside:[0,.01],outside:[0,-.01]}:{inside:[11.99,12],outside:[12.01,12]};
    const inside=adapter.heightAt(...towardStart.inside),outside=adapter.heightAt(...towardStart.outside);
    assert.ok(Math.abs(outside-inside)<.1);
  }
  const bankEdge=adapter.heightAt(12+4,12);
  const afterBank=adapter.heightAt(12+4.01,12);
  const restored=adapter.heightAt(12+14,12);
  assert.ok(Math.abs(afterBank-bankEdge)<.02);
  assert.equal(restored,10);
});

const cornerRiver=(angleDegrees,id="corner")=>{
  const angle=angleDegrees*Math.PI/180,length=24;
  const points=[
    {x:-length,z:0,waterSurfaceElevation:5,width:4,bedDepth:2},
    {x:0,z:0,waterSurfaceElevation:5.2,width:4.5,bedDepth:2.1},
    {x:length*Math.cos(angle),z:length*Math.sin(angle),waterSurfaceElevation:5.4,width:5,bedDepth:2.2},
  ];
  return{id,kind:"river",centerline:points,bankWidth:4,bankTransitionWidth:12,maxBankSlope:6};
};

test("both 90-degree turn directions, acute and obtuse corners preserve coherent inside/outside banks",()=>{
  for(const angle of [-90,90,-35,35,-120,120]){
    const definition=cornerRiver(angle,"corner-"+angle),adapter=makeAdapter(definition);
    const corner={x:0,z:0};
    let leftBank=0,rightBank=0,channel=0,maximumNeighbourSlope=0;
    const step=.2,range=8,values=new Map();
    for(let iz=-range/step;iz<=range/step;iz++){
      for(let ix=-range/step;ix<=range/step;ix++){
        const x=corner.x+ix*step,z=corner.z+iz*step,key=ix+","+iz;
        const sample=adapter.sampleAt(x,z),height=adapter.heightAt(x,z);
        values.set(key,height);
        if(!sample)continue;
        if(sample.zone==="channel"){
          channel++;
          assert.ok(Math.abs(height-sample.bedElevation)<1e-6);
        }else if(sample.zone==="bank"){
          if(ix<0)leftBank++;else rightBank++;
          assert.ok(height>=Math.min(sample.bedElevation,sample.waterSurfaceElevation)-1e-5);
          assert.ok(height<=Math.max(sample.originalTerrainElevation,sample.waterSurfaceElevation)+1e-5);
        }
      }
    }
    for(let iz=-range/step;iz<=range/step;iz++)for(let ix=-range/step;ix<=range/step;ix++){
      const here=values.get(ix+","+iz);
      for(const [dx,dz] of [[1,0],[0,1]]){
        const next=values.get((ix+dx)+","+(iz+dz));
        if(next!==undefined&&here!==undefined)
          maximumNeighbourSlope=Math.max(maximumNeighbourSlope,Math.abs(next-here)/step);
      }
    }
    assert.ok(channel>0,"expected channel samples for "+angle+" degrees");
    assert.ok(leftBank>0&&rightBank>0,"expected bank samples on both sides for "+angle+" degrees");
    assert.ok(maximumNeighbourSlope<6,"unexpected elevation spike at "+angle+" degrees: "+maximumNeighbourSlope);
  }
});

test("a tight near-limit bend keeps terrain elevations bounded without changing Phase 1 geometry",()=>{
  const adapter=makeAdapter(cornerRiver(130,"tight-near-limit"),flatTerrain,0,{
    geometry:{maxSampleSpacing:1,maxMiterRatio:2.5},
  });
  assert.equal(adapter.geometry.approximationError,0);
  const cornerHeights=[];
  for(let i=0;i<=120;i++){
    const angle=i/120*Math.PI*2;
    const x=2.5*Math.cos(angle),z=2.5*Math.sin(angle);
    const sample=adapter.sampleAt(x,z);
    if(sample){
      const height=adapter.heightAt(x,z);
      assert.ok(height>=Math.min(sample.bedElevation,sample.waterSurfaceElevation)-1e-5);
      assert.ok(height<=10+1e-5);
      cornerHeights.push(height);
    }
  }
  assert.ok(cornerHeights.length>80);
  assert.ok(Math.max(...cornerHeights)-Math.min(...cornerHeights)<8);
});

test("terrain remains continuous across the complete corner blend region with varying profiles",()=>{
  const definition=cornerRiver(90,"varying-corner");
  definition.centerline[0].waterSurfaceElevation=4.8;
  definition.centerline[0].bedDepth=1.8;
  definition.centerline[1].waterSurfaceElevation=5.1;
  definition.centerline[1].bedDepth=2;
  definition.centerline[2].waterSurfaceElevation=5.3;
  definition.centerline[2].bedDepth=2.1;
  definition.centerline[0].width=3.5;
  definition.centerline[1].width=4.5;
  definition.centerline[2].width=5.5;
  const adapter=makeAdapter(definition),step=.1,heights=[];
  for(let i=0;i<=160;i++){
    const x=-4+i*step;
    const previous=adapter.heightAt(x,-.25),current=adapter.heightAt(x,.25);
    heights.push(previous,current);
    assert.ok(Math.abs(current-previous)/.5<6);
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)<8);
});


test("the profile Lipschitz bound covers changing candidate order, short-segment terminal aprons and variable profiles",()=>{
  const points=[
    {x:0,z:0,waterSurfaceElevation:4,width:2.4,bedDepth:1},
    {x:1.8,z:0,waterSurfaceElevation:10,width:3,bedDepth:2.1},
    {x:7,z:5,waterSurfaceElevation:3,width:4.2,bedDepth:1.4},
    {x:13,z:0,waterSurfaceElevation:9,width:3.6,bedDepth:3},
    {x:14.8,z:0,waterSurfaceElevation:5,width:2.8,bedDepth:1.2},
  ];
  const definition={
    id:"profile-bound-multi-corner",kind:"river",centerline:points,
    bankWidth:4,bankTransitionWidth:12,maxBankSlope:1000,
  };
  const adapter=makeAdapter(definition,()=>100,0,{
    geometry:{maxSampleSpacing:.75,maxMiterRatio:2.5},validationGridSpacing:.1,
  });
  const expectedBound=(read)=>{
    const values=points.map(read),minimum=Math.min(...values),maximum=Math.max(...values);
    let segmentGradient=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z);
      segmentGradient=Math.max(segmentGradient,Math.abs(values[i]-values[i-1])/length);
    }
    return segmentGradient+6*(points.length-2)*(maximum-minimum)/2;
  };
  const expectedSurface=expectedBound(point=>point.waterSurfaceElevation);
  const expectedBed=expectedBound(point=>point.waterSurfaceElevation-point.bedDepth);
  assert.ok(Math.abs(adapter.slopeBounds.profileSurfaceGradient-expectedSurface)<1e-9);
  assert.ok(Math.abs(adapter.slopeBounds.profileBedGradient-expectedBed)<1e-9);

  const distanceToSegment=(point,a,b)=>{
    const dx=b.x-a.x,dz=b.z-a.z,lengthSquared=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/lengthSquared));
    return Math.hypot(point.x-a.x-dx*t,point.z-a.z-dz*t);
  };
  const beforeCorner={x:points[1].x-.5,z:points[1].z-.5};
  const afterCorner={x:points[1].x+.5,z:points[1].z+.5};
  assert.ok(distanceToSegment(beforeCorner,points[0],points[1])<
    distanceToSegment(beforeCorner,points[1],points[2]),"incoming segment should be nearest before the corner bisector");
  assert.ok(distanceToSegment(afterCorner,points[0],points[1])>
    distanceToSegment(afterCorner,points[1],points[2]),"outgoing segment should be nearest after the corner bisector");
  assert.ok(adapter.sampleAt(beforeCorner.x,beforeCorner.z));
  assert.ok(adapter.sampleAt(afterCorner.x,afterCorner.z));

  // Because the first and last authored segments are shorter than the
  // two-unit blend radius, the adjacent candidate also contributes at each
  // terminal cap and in its finite exterior apron. These samples exercise
  // endpoint-clamped projection together with the ordinary corner blending.
  const startCap=adapter.sampleAt(points[0].x,points[0].z);
  const startApron=adapter.sampleAt(points[0].x-.1,points[0].z);
  const endCap=adapter.sampleAt(points.at(-1).x,points.at(-1).z);
  const endApron=adapter.sampleAt(points.at(-1).x+.1,points.at(-1).z);
  assert.ok(startCap&&startApron&&endCap&&endApron);
  assert.equal(startCap.zone,"channel");assert.equal(startApron.zone,"bank");
  assert.equal(endCap.zone,"channel");assert.equal(endApron.zone,"bank");
  assert.ok(startApron.waterSurfaceElevation>points[0].waterSurfaceElevation);
  assert.ok(endApron.waterSurfaceElevation>points.at(-1).waterSurfaceElevation);
  assert.equal(adapter.sampleAt(points[0].x-16.1,points[0].z),undefined);
  assert.equal(adapter.heightAt(points[0].x-16.1,points[0].z),100);
  assert.equal(adapter.sampleAt(points.at(-1).x+16.1,points.at(-1).z),undefined);
  assert.equal(adapter.heightAt(points.at(-1).x+16.1,points.at(-1).z),100);

  // Finite differences across the full two-unit neighborhoods around both
  // terminal caps and every supported corner are diagnostics; the analytic
  // formula above is the guarantee.
  const directions=[[1,0],[0,1],[1,1],[-1,1]],step=.1;
  for(const center of points){
    const samples=new Map();
    for(let iz=-20;iz<=20;iz++)for(let ix=-20;ix<=20;ix++){
      const x=center.x+ix*step,z=center.z+iz*step;
      const sample=adapter.sampleAt(x,z);
      if(sample)samples.set(ix+","+iz,sample);
    }
    for(let iz=-20;iz<=20;iz++)for(let ix=-20;ix<=20;ix++){
      const here=samples.get(ix+","+iz);
      if(!here)continue;
      for(const [dx,dz] of directions){
        const next=samples.get((ix+dx)+","+(iz+dz));
        if(!next)continue;
        const length=Math.hypot(dx*step,dz*step);
        assert.ok(Math.abs(next.waterSurfaceElevation-here.waterSurfaceElevation)/length<=
          adapter.slopeBounds.profileSurfaceGradient+1e-3);
        assert.ok(Math.abs(next.bedElevation-here.bedElevation)/length<=
          adapter.slopeBounds.profileBedGradient+1e-3);
      }
    }
  }
});


test("all segment profiles may be active together and nearest-candidate ties switch without breaking the analytic bound",()=>{
  const radius=1.5,angles=[-120,-80,-40,0,40,80,120];
  const elevations=[4,8,2,9,3,7,5],depths=[1,1.4,.8,1.7,1.1,1.5,.9];
  const points=angles.map((degrees,i)=>{
    const angle=degrees*Math.PI/180;
    return{
      x:radius*Math.cos(angle),z:radius*Math.sin(angle),
      waterSurfaceElevation:elevations[i],width:.2,bedDepth:depths[i],
    };
  });
  const definition={
    id:"all-active-profile-candidates",kind:"river",centerline:points,
    bankWidth:.3,bankTransitionWidth:2.5,maxBankSlope:1000,
  };
  const adapter=makeAdapter(definition,()=>100,0,{
    geometry:{maxSampleSpacing:.2,maxMiterRatio:2.5},validationGridSpacing:.1,
  });

  // Reconstruct the actual candidate set from generated subsegments, grouped
  // exactly as nearestProfile groups them by authored segmentIndex.
  const candidateDistances=(x,z)=>{
    const distances=new Map(),line=adapter.geometry.centerline;
    for(let i=0;i<line.length-1;i++){
      const a=line[i],b=line[i+1],dx=b.x-a.x,dz=b.z-a.z;
      const lengthSquared=dx*dx+dz*dz;
      if(lengthSquared<=1e-16)continue;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/lengthSquared));
      const px=a.x+dx*t,pz=a.z+dz*t;
      const candidateDistance=Math.hypot(x-px,z-pz);
      const segmentIndex=a.segmentIndex===b.segmentIndex?a.segmentIndex:b.segmentIndex;
      if(!distances.has(segmentIndex)||candidateDistance<distances.get(segmentIndex))
        distances.set(segmentIndex,candidateDistance);
    }
    return distances;
  };
  const activeAt=(x,z)=>{
    const values=[...candidateDistances(x,z).entries()];
    const nearest=Math.min(...values.map(([,d])=>d));
    return{
      all:values,nearest,
      active:values.filter(([,d])=>d-nearest<2).map(([index])=>index),
      nearestIndices:values.filter(([,d])=>Math.abs(d-nearest)<1e-6).map(([index])=>index),
    };
  };

  const atTie=activeAt(0,0),left=activeAt(-.03,0),right=activeAt(.03,0);
  assert.equal(atTie.all.length,points.length-1);
  assert.equal(atTie.active.length,points.length-1,"every authored segment must contribute inside the full blend region");
  assert.equal(atTie.nearestIndices.length,points.length-1,"the symmetric query must exercise a multi-candidate nearest tie");
  assert.equal(left.active.length,points.length-1);
  assert.equal(right.active.length,points.length-1);
  assert.notDeepEqual(left.nearestIndices,right.nearestIndices,"nearest-candidate identity must change across the tie");

  const profileRange=(read)=>{
    const values=points.map(read),minimum=Math.min(...values),maximum=Math.max(...values);
    let segmentGradient=0;
    for(let i=1;i<points.length;i++){
      const length=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
      segmentGradient=Math.max(segmentGradient,Math.abs(values[i]-values[i-1])/length);
    }
    return segmentGradient+6*(points.length-2)*(maximum-minimum)/2;
  };
  const surfaceBound=profileRange(point=>point.waterSurfaceElevation);
  const bedBound=profileRange(point=>point.waterSurfaceElevation-point.bedDepth);
  assert.ok(Math.abs(adapter.slopeBounds.profileSurfaceGradient-surfaceBound)<1e-9);
  assert.ok(Math.abs(adapter.slopeBounds.profileBedGradient-bedBound)<1e-9);

  // The finite differences are regression diagnostics only. The global
  // guarantee comes from the analytic Lipschitz/quotient derivation.
  const samples=[-.0301,-.03,-.0299,-.0001,0,.0001,.0299,.03,.0301]
    .map(x=>({x,sample:adapter.sampleAt(x,0)}));
  assert.ok(samples.every(item=>item.sample),"the test points must lie within the generated river envelope");
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],dx=b.x-a.x;
    assert.ok(Math.abs(b.sample.waterSurfaceElevation-a.sample.waterSurfaceElevation)/dx<=surfaceBound+1e-3);
    assert.ok(Math.abs(b.sample.bedElevation-a.sample.bedElevation)/dx<=bedBound+1e-3);
  }
});

test("the analytic bank shoulder bound rejects an impossible configured slope",()=>{
  assert.throws(()=>makeStraightAdapter({...straightRiver,bankWidth:1}),/analytic bank-shoulder gradient bound.*exceeds maxBankSlope.*increase bankWidth/);
});

test("a steep terrain gradient is rejected by the certified global bank-slope bound",()=>{
  const steepTerrain=(x)=>100+2*x;
  assert.throws(()=>makeStraightAdapter(straightRiver,steepTerrain,2),/analytic outer-transition gradient bound.*exceeds maxBankSlope/);
});

test("a sampled terrain gradient cannot exceed the caller-declared global bound",()=>{
  const steepTerrain=(x)=>100+2*x;
  assert.throws(()=>makeStraightAdapter(straightRiver,steepTerrain,1),/terrainGradientBound 1.000 is below a sampled terrain gradient/);
});

test("rapidly varying terrain profiles are rejected using authored-segment gradient bounds",()=>{
  const rapidlyChanging={
    ...straightRiver,
    centerline:[
      {...straightRiver.centerline[0],waterSurfaceElevation:5,bedDepth:1},
      {...straightRiver.centerline[1],waterSurfaceElevation:45,bedDepth:1},
    ],
  };
  assert.throws(()=>makeStraightAdapter(rapidlyChanging,()=>100,0),/analytic bank-shoulder gradient bound.*exceeds maxBankSlope/);
});

test("profile variation between generated stations is bounded from authored control segments",()=>{
  const rapidlyChanging={
    ...straightRiver,
    centerline:[
      {...straightRiver.centerline[0],waterSurfaceElevation:5,bedDepth:1},
      {...straightRiver.centerline[1],waterSurfaceElevation:45,bedDepth:1},
    ],
  };
  assert.throws(()=>makeStraightAdapter(rapidlyChanging,()=>100,0,{
    geometry:{maxSampleSpacing:.25},
  }),/analytic bank-shoulder gradient bound.*exceeds maxBankSlope/);
});

test("rapidly varying terrain with a truthful derivative bound is rejected even when grid samples alias",()=>{
  const highFrequency=(x)=>100+2*Math.sin(20*x);
  assert.throws(()=>makeStraightAdapter(straightRiver,highFrequency,40),/analytic outer-transition gradient bound.*exceeds maxBankSlope/);
});

test("a terrain callback without a certified global gradient bound is unsupported",()=>{
  assert.throws(()=>createRiverTerrainAdapter(straightRiver,flatTerrain,{geometry:{maxSampleSpacing:2}}),
    /requires a finite, non-negative terrainGradientBound certified/);
});

test("non-finite terrain samples and insufficient validation budgets fail explicitly",()=>{
  assert.throws(()=>makeStraightAdapter(straightRiver,(x,z)=>x>0?NaN:10,0),/terrainHeightAt returned a non-finite value/);
  assert.throws(()=>makeStraightAdapter(straightRiver,flatTerrain,0,{maxValidationSamples:9}),
    /slope validation needs .* above maxValidationSamples/);
});

test("a configured bed above the original terrain is rejected instead of raising the channel floor",()=>{
  assert.throws(()=>makeStraightAdapter(straightRiver,()=>1),/cannot prove the configured bed remains below source terrain|bed elevation .* is above original terrain/);
});

test("mesh vertex heights are the Float32 representation of the same spatial height query",()=>{
  const adapter=makeAdapter(),config=coveredMeshConfig(adapter),mesh=createRiverTerrainMeshData(adapter,config);
  assert.equal(mesh.positions.length,(config.segmentsX+1)*(config.segmentsZ+1)*3);
  assert.equal(mesh.indices.length,config.segmentsX*config.segmentsZ*6);
  for(const [ix,iz] of [[20,15],[22,15],[25,15],[20,20],[24,20],[30,20]]){
    const index=(iz*(config.segmentsX+1)+ix)*3,x=mesh.positions[index],z=mesh.positions[index+2];
    assert.equal(mesh.positions[index+1],Math.fround(adapter.heightAt(x,z)));
  }
});

test("mesh bounds must cover the entire channel, bank and transition envelope",()=>{
  const adapter=makeStraightAdapter(),required=adapter.meshRequirements.requiredBounds;
  assert.throws(()=>createRiverTerrainMeshData(adapter,{
    bounds:{minX:required.minX+.1,maxX:required.maxX,minZ:required.minZ,maxZ:required.maxZ},
    segmentsX:100,segmentsZ:100,
  }),/mesh bounds do not cover the complete channel\/bank\/transition envelope; required bounds/);
});

test("mesh resolution must provide enough cells across channel, bank, transition and geometry detail",()=>{
  const adapter=makeStraightAdapter(),required=adapter.meshRequirements.requiredBounds;
  assert.throws(()=>createRiverTerrainMeshData(adapter,{
    bounds:required,segmentsX:2,segmentsZ:2,
  }),/mesh is under-resolved.*four cells across the smallest channel\/bank\/transition feature/);
});

test("invalid mesh bounds and segment counts are rejected",()=>{
  const adapter=makeStraightAdapter();
  assert.throws(()=>createRiverTerrainMeshData(adapter,{
    bounds:{minX:1,maxX:1,minZ:-1,maxZ:1},segmentsX:4,segmentsZ:4,
  }),/bounds must be finite and have positive area/);
  assert.throws(()=>createRiverTerrainMeshData(adapter,{
    bounds:adapter.meshRequirements.requiredBounds,segmentsX:0,segmentsZ:4,
  }),/segmentsX and segmentsZ must be positive integers/);
});
