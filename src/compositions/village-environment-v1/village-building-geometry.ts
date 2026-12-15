import catalogueJson from "../../shared/assets/catalogue.json" with {type:"json"};

type CatalogueGeometryAsset={sizeMeters:[number,number,number]};
const catalogue=catalogueJson as unknown as Record<string,CatalogueGeometryAsset>;
const wall=catalogue["medieval-village/wall-plaster-straight"];
const roof=catalogue["medieval-village/roof-round-tiles-4x4"];
if(!wall||!roof)throw new Error("Village building geometry assets are missing from the shared catalogue");

/** Dimensions are sourced from the catalogue so modular placement follows real model bounds. */
export const VILLAGE_BUILDING_GEOMETRY={
  wallModuleWidth:wall.sizeMeters[0],
  wallHeight:wall.sizeMeters[1],
  roofWidth:roof.sizeMeters[0],
  roofDepth:roof.sizeMeters[2],
  /** Small intentional overlap seats the roof onto the wall tops. */
  roofSeatOverlap:wall.sizeMeters[1]*0.12,
} as const;

export const VILLAGE_BUILDING_HALF_EXTENT=VILLAGE_BUILDING_GEOMETRY.wallModuleWidth;
