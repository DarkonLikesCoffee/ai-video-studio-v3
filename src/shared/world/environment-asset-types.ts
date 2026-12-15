export type EnvironmentAssetInstance={
  position:[number,number,number];
  rotation:number;
  scale:number;
  /** Optional per-instance tint used by foliage-capable models. */
  foliageColor?:string;
};
export type EnvironmentAssetBatchData={id:string;instances:EnvironmentAssetInstance[]};
