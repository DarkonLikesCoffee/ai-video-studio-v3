import type {EnvironmentWorldFieldConfig} from "./environment-world.ts";
import type {ScatterLayerConfig} from "./scatter.ts";

/** Shared declarative shape for environments built from named scatter layers. */
export type EnvironmentConfig<
  TScatterLayers extends Record<string,ScatterLayerConfig>=Record<string,ScatterLayerConfig>,
  TAssetMap extends object=Record<string,unknown>,
  TPresentation extends object=Record<string,unknown>
>={
  world:EnvironmentWorldFieldConfig;
  scatterLayers:TScatterLayers;
  assets:TAssetMap;
  presentation:TPresentation;
};
