import test from "node:test";
import assert from "node:assert/strict";
import {scatterLayer} from "./scatter.ts";

const fields={
  bounds:{minX:-10,maxX:10,minZ:-10,maxZ:10},
  heightAt:(x,z)=>x*0.1+z*0.2,
  densityAt:()=>0.8,
  isInsideCorridor:(x,z,clearance=0)=>Math.abs(x)<2+clearance,
  corridorCenterAt:()=>0,
  corridorHalfWidthAt:()=>2,
  corridorEdgeOffsetAt:()=>0,
};
const base={
  count:40,attempts:2000,seed:12345,cellSize:1,neighbourCells:2,
  minimumSpacing:1.2,densityAcceptance:{mode:"fixed",probability:1},
  corridorClearance:0,heightOffset:0.1,placementRadius:0.25,
};

test("scatterLayer is deterministic for the same config and seed",()=>{
  assert.deepEqual(scatterLayer(fields,base),scatterLayer(fields,structuredClone(base)));
});

test("scatterLayer enforces fixed minimum spacing",()=>{
  const points=scatterLayer(fields,{...base,count:60,minimumSpacing:1.5,cellSize:1,neighbourCells:2});
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    const dx=points[i].x-points[j].x,dz=points[i].z-points[j].z;
    assert.ok(dx*dx+dz*dz>=1.5*1.5);
  }
});

test("scatterLayer excludes the configured corridor clearance",()=>{
  const points=scatterLayer(fields,{...base,count:30,corridorClearance:1.25});
  assert.ok(points.every(point=>Math.abs(point.x)>=3.25));
});

test("density-scaled acceptance biases placement toward dense areas",()=>{
  const biasedFields={...fields,densityAt:x=>x>0?0.95:0.08,isInsideCorridor:()=>false};
  const points=scatterLayer(biasedFields,{
    ...base,count:500,attempts:30000,seed:9876,cellSize:0.2,neighbourCells:1,
    minimumSpacing:0.05,placementRadius:0.01,
    densityAcceptance:{mode:"density-scaled",multiplier:1},
    corridorClearance:0,
  });
  const denseShare=points.filter(point=>point.x>0).length/points.length;
  assert.ok(denseShare>0.85,"expected high-density half to dominate accepted placements; got "+denseShare);
});

test("scatterLayer respects both target count and attempt limits",()=>{
  const capped=scatterLayer({...fields,isInsideCorridor:()=>false},{...base,count:2,attempts:100});
  assert.equal(capped.length,2);
  const limited=scatterLayer({...fields,isInsideCorridor:()=>false},{...base,count:100,attempts:3});
  assert.ok(limited.length<=3);
});

test("scatterLayer can exclude domain-specific regions such as water and shoreline buffers",()=>{
  const excluded=scatterLayer({...fields,isInsideCorridor:()=>false},{
    ...base,count:80,attempts:8000,excludeAt:(x,z)=>Math.hypot(x,z)<4,
  });
  assert.ok(excluded.length>0);
  assert.ok(excluded.every(point=>Math.hypot(point.x,point.z)>=4));
});
