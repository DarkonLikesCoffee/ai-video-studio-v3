import catalogueJson from "../../shared/assets/catalogue.json" with {type:"json"};

type CatalogueGeometryAsset={
  boundsMeters:{min:[number,number,number];max:[number,number,number]};
  pivotOffsetMeters:[number,number,number];
  sizeMeters:[number,number,number];
};
const catalogue=catalogueJson as unknown as Record<string,CatalogueGeometryAsset>;
const straightWall=catalogue["medieval-village/wall-plaster-straight"];
const doorWall=catalogue["medieval-village/wall-plaster-door-round"];
const windowWall=catalogue["medieval-village/wall-plaster-window-wide-flat"];
const roof=catalogue["medieval-village/roof-round-tiles-4x4"];
const fence=catalogue["medieval-village/prop-wooden-fence-single"];
const brickWall=catalogue["medieval-village/wall-uneven-brick-straight"];
if(!straightWall||!doorWall||!windowWall||!roof||!fence||!brickWall)throw new Error("Village building geometry assets are missing from the shared catalogue");

const topOf=(asset:CatalogueGeometryAsset)=>asset.boundsMeters.max[1]+asset.pivotOffsetMeters[1];
const bottomOf=(asset:CatalogueGeometryAsset)=>asset.boundsMeters.min[1]+asset.pivotOffsetMeters[1];

/**
 * Geometry is expressed relative to the renderer's catalogue pivot transform.
 * This makes assembly offsets agree with the actual imported GLTF bounds.
 */
export const VILLAGE_BUILDING_GEOMETRY={
  wallModuleWidth:straightWall.sizeMeters[0],
  wallHeight:Math.max(topOf(straightWall),topOf(doorWall),topOf(windowWall)),
  roofWidth:roof.sizeMeters[0],
  roofDepth:roof.sizeMeters[2],
  roofBaseOffset:bottomOf(roof),
  fenceWidth:fence.sizeMeters[0],
  /** Align the brick module tops with plaster modules despite a 2.1 mm catalogue height difference. */
  brickWallYOffset:topOf(straightWall)-topOf(brickWall),
  yardFenceGateWidth:1.15,
  yardFenceFrontOffset:2.8,
  /** A small 4 cm overlap hides tiny seams without burying the roof in the walls. */
  roofSeatOverlap:0.04,
} as const;

export const VILLAGE_BUILDING_HALF_EXTENT=VILLAGE_BUILDING_GEOMETRY.wallModuleWidth;
