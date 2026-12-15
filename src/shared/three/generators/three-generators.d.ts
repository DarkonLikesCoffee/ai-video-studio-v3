declare module "three/addons/generators/TerrainGenerator.js" {
  import type {Group} from "three";

  export class TerrainGenerator {
    constructor(parameters?: Record<string, number>);
    readonly parameters: Record<string, number>;
    readonly minY: number;
    readonly maxY: number;
    build(): Group;
    sampleHeight(x: number, z: number): number;
    sampleSlope(x: number, z: number): number;
    dispose(): void;
  }
}

declare module "three/addons/generators/ForestGenerator.js" {
  import type {Group, InstancedMesh, Vector3} from "three";
  import type {TerrainGenerator} from "three/addons/generators/TerrainGenerator.js";

  export class ForestGenerator {
    constructor(parameters?: Record<string, number | boolean>);
    readonly parameters: Record<string, number | boolean>;
    mesh: InstancedMesh | null;
    build(terrain: TerrainGenerator): Group;
    setCameraPosition(position: Vector3): void;
    dispose(): void;
  }
}
