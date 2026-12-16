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

export type FoliageTintShader={vertexShader:string;fragmentShader:string};

/**
 * Patches a MeshStandardMaterial shader so the instance palette is applied once,
 * after Three.js has completed its standard map and vertex/instance-colour chunks.
 */
export const patchFoliageTintShader=(shader:FoliageTintShader):void=>{
  if(!shader.vertexShader.includes("#include <common>")||!shader.vertexShader.includes("#include <begin_vertex>"))
    throw new Error("Foliage tint shader is missing the expected vertex chunks.");
  if(!shader.fragmentShader.includes("#include <common>")||!shader.fragmentShader.includes("#include <color_fragment>"))
    throw new Error("Foliage tint shader is missing the expected fragment chunks.");

  const varying="\nvarying vec3 vEnvironmentFoliageTint;\n";
  shader.vertexShader=shader.vertexShader
    .replace("#include <common>","#include <common>"+varying)
    .replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n  vEnvironmentFoliageTint = instanceColor.rgb;\n#else\n  vEnvironmentFoliageTint = vec3(1.0);\n#endif");

  const detailBase=FOLIAGE_TEXTURE_DETAIL_BASE.toFixed(2);
  const detailRange=FOLIAGE_TEXTURE_DETAIL_RANGE.toFixed(2);
  shader.fragmentShader=shader.fragmentShader
    .replace("#include <common>","#include <common>"+varying)
    .replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n#ifdef USE_MAP\n  float foliageTextureLuminance = clamp(dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);\n#else\n  float foliageTextureLuminance = 0.5;\n#endif\n  float foliageTextureDetail = "+detailBase+" + "+detailRange+" * foliageTextureLuminance;\n  diffuseColor.rgb = vEnvironmentFoliageTint * foliageTextureDetail;"
    );
};
