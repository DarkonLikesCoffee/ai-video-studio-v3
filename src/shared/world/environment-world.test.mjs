import test from "node:test";
import assert from "node:assert/strict";
import {createEnvironmentWorldFields} from "./environment-world.ts";
import {SpatialHash2D} from "./spatial-hash-2d.ts";

const config={
  bounds:{minX:-10,maxX:10,minZ:-10,maxZ:10},
  terrain:{
    ridges:[{amplitude:2,centerX:0,zSlope:0,widthSquared:4}],
    hills:[{strength:1,centerX:2,centerZ:1,spreadX:3,spreadZ:2}],
    depressions:[{strength:.5,centerX:-2,centerZ:-1,spreadX:2,spreadZ:2}],
    rollingWaves:[{amplitude:.4,xFrequency:.1,zFrequency:.2,shape:"sin"}],
    detailWaves:[{amplitude:.1,xFrequency:.3,zFrequency:.4,shape:"cos"}],
  },
  density:{
    base:.5,waves:[{amplitude:.2,xFrequency:.1,zFrequency:.1,shape:"sin"}],
    clusters:[{strength:.4,centerX:0,centerZ:0,spreadX:2,spreadZ:2}],
    clearings:[{strength:.8,centerX:5,centerZ:5,spreadX:1,spreadZ:1}],
    min:.1,max:.9,
  },
  corridor:{
    startZ:-10,endZ:10,segments:20,centerOffset:0,
    centerWaves:[{amplitude:2,frequency:.2,phase:0}],
    halfWidthBase:2,widthWaves:[{amplitude:.2,frequency:.1,phase:0}],
    edgeWaves:[{amplitude:.5,frequency:.3,phase:Math.PI/2,shape:"sin"}],
    surfaceOffset:.05,
  },
};

test("world fields are deterministic and density remains clamped",()=>{
  const a=createEnvironmentWorldFields(config);
  const b=createEnvironmentWorldFields(structuredClone(config));
  for(let x=-10;x<=10;x+=2)for(let z=-10;z<=10;z+=2){
    assert.equal(a.heightAt(x,z),b.heightAt(x,z));
    assert.equal(a.densityAt(x,z),b.densityAt(x,z));
    assert.ok(a.densityAt(x,z)>=config.density.min&&a.densityAt(x,z)<=config.density.max);
    assert.ok(Number.isFinite(a.heightAt(x,z)));
  }
});

test("corridor field includes centre waves and rendered edge offset",()=>{
  const fields=createEnvironmentWorldFields(config);
  const z=0;
  assert.equal(fields.corridorCenterAt(z),0);
  assert.ok(Math.abs(fields.corridorEdgeOffsetAt(z)-.5)<1e-10);
  assert.ok(fields.isInsideCorridor(.5,z));
  assert.ok(!fields.isInsideCorridor(4,z));
  assert.ok(fields.isInsideCorridor(3.4,z,1));
});

test("spatial hash returns nearby points and applies exact distance checks",()=>{
  const hash=new SpatialHash2D(2);
  hash.insert({x:0,z:0});
  hash.insert({x:4,z:0});
  assert.equal(hash.size,2);
  assert.equal(hash.hasWithinDistance(1,0,1.1),true);
  assert.equal(hash.hasWithinDistance(1,0,.9),false);
  assert.deepEqual(hash.nearby(0,0,2),[{x:0,z:0},{x:4,z:0}]);
});

test("spatial hash rejects invalid cell and neighbour settings",()=>{
  assert.throws(()=>new SpatialHash2D(0),/cellSize/);
  const hash=new SpatialHash2D(1);
  assert.throws(()=>hash.nearby(0,0,-1),/neighbourCells/);
});
