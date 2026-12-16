import test from "node:test";
import assert from "node:assert/strict";
import {
  applyFoliagePaletteTint,
  foliageTextureDetailFactor,
  FOLIAGE_TEXTURE_DETAIL_BASE,
  FOLIAGE_TEXTURE_DETAIL_RANGE,
} from "./foliage-tint.ts";

const ratio=(a,b)=>a/b;

test("green palette remains green across dark and light leaf texture samples",()=>{
  const palette=[0.08,0.36,0.11];
  for(const texture of [[0,0,0],[0.06,0.12,0.04],[1,1,1]]){
    const tinted=applyFoliagePaletteTint(palette,texture);
    assert.ok(tinted[1]>tinted[0]&&tinted[1]>tinted[2],"green channel must remain dominant");
    assert.ok(Math.abs(ratio(tinted[1],tinted[0])-ratio(palette[1],palette[0]))<1e-10);
  }
});

test("gold palette remains gold and the texture retains visible light-dark detail",()=>{
  const palette=[0.62,0.34,0.075];
  const dark=applyFoliagePaletteTint(palette,[0,0,0]);
  const bright=applyFoliagePaletteTint(palette,[1,1,1]);
  assert.ok(dark[0]>dark[1]&&dark[1]>dark[2]);
  assert.ok(bright[0]>bright[1]&&bright[1]>bright[2]);
  assert.ok(bright[0]>dark[0],"bright leaf texels should remain brighter than dark texels");
  assert.ok(Math.abs(ratio(dark[1],dark[0])-ratio(palette[1],palette[0]))<1e-10);
  assert.ok(Math.abs(ratio(bright[2],bright[0])-ratio(palette[2],palette[0]))<1e-10);
});

test("texture detail multiplier is bounded so dark texels cannot black out the palette",()=>{
  assert.equal(foliageTextureDetailFactor([0,0,0]),FOLIAGE_TEXTURE_DETAIL_BASE);
  assert.equal(foliageTextureDetailFactor([1,1,1]),FOLIAGE_TEXTURE_DETAIL_BASE+FOLIAGE_TEXTURE_DETAIL_RANGE);
  for(const sample of [[0,0,0],[0.1,0.2,0.3],[1,1,1]]){
    const factor=foliageTextureDetailFactor(sample);
    assert.ok(factor>=FOLIAGE_TEXTURE_DETAIL_BASE);
    assert.ok(factor<=FOLIAGE_TEXTURE_DETAIL_BASE+FOLIAGE_TEXTURE_DETAIL_RANGE);
  }
});
