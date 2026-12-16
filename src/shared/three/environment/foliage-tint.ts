/** Linear RGB helpers shared by the CPU tests and the foliage fragment shader. */
export type LinearRgb=readonly [number,number,number];

/** Keeps leaf texture detail visible without letting dark texels black out the palette. */
export const FOLIAGE_TEXTURE_DETAIL_BASE=0.8;
export const FOLIAGE_TEXTURE_DETAIL_RANGE=0.4;

const clamp01=(value:number)=>Math.max(0,Math.min(1,value));

export const foliageTextureDetailFactor=(textureColor:LinearRgb):number=>{
  const luminance=clamp01(
    textureColor[0]*0.2126+textureColor[1]*0.7152+textureColor[2]*0.0722
  );
  return FOLIAGE_TEXTURE_DETAIL_BASE+FOLIAGE_TEXTURE_DETAIL_RANGE*luminance;
};

/** Applies a bounded, luminance-only texture detail factor to a palette colour. */
export const applyFoliagePaletteTint=(paletteColor:LinearRgb,textureColor:LinearRgb):[number,number,number]=>{
  const detail=foliageTextureDetailFactor(textureColor);
  return [paletteColor[0]*detail,paletteColor[1]*detail,paletteColor[2]*detail];
};
