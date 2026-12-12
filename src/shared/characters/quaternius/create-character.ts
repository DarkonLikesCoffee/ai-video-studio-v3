import * as THREE from "three";
import type {GLTF} from "three/addons/loaders/GLTFLoader.js";
import {
  getAccessoryOutfit,
  QUATERNIUS_SLOTS,
  type QuaterniusCharacterConfig,
  type QuaterniusOutfitId,
  type QuaterniusSlot,
} from "./catalog";

type OutfitParts = Partial<Record<QuaterniusSlot, THREE.Object3D>>;
type IndexedOutfit = {
  id: QuaterniusOutfitId;
  root: THREE.Object3D;
  skeleton: THREE.Skeleton;
  parts: OutfitParts;
  accessories: Map<string, {object: THREE.Object3D; parentBone: string | null}>;
  animations: THREE.AnimationClip[];
};

export type QuaterniusCharacterInstance = {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  bones: THREE.Bone[];
  animations: THREE.AnimationClip[];
  play: (name: string) => void;
  setColor: (materialName: string, color: string) => void;
  dispose: () => void;
};

const SLOT_BY_SUFFIX: Record<string, QuaterniusSlot> = {
  Head: "head",
  Body: "body",
  Legs: "legs",
  Pants: "legs",
  Feet: "feet",
};

const isBone = (object: THREE.Object3D): object is THREE.Bone =>
  Boolean((object as THREE.Bone).isBone);

const indexOutfit = (id: QuaterniusOutfitId, gltf: GLTF): IndexedOutfit => {
  const armature = gltf.scene.getObjectByName("CharacterArmature") ?? gltf.scene;
  const root = armature.getObjectByName("Root");
  if (!root) throw new Error(id + ": Quaternius Root bone was not found.");

  const parts: OutfitParts = {};
  const accessories = new Map<string, {object: THREE.Object3D; parentBone: string | null}>();
  let skeleton: THREE.Skeleton | null = null;

  for (const child of armature.children) {
    if (child === root) continue;
    const skinnedMeshes: THREE.SkinnedMesh[] = [];
    child.traverse((object) => {
      if ((object as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes.push(object as THREE.SkinnedMesh);
    });
    const firstSkinnedMesh = skinnedMeshes[0];
    if (!firstSkinnedMesh) continue;

    skeleton ??= firstSkinnedMesh.skeleton;
    const slot = SLOT_BY_SUFFIX[child.name.split("_").pop() ?? ""];
    if (slot) parts[slot] = child;
    else accessories.set(child.name, {object: child, parentBone: null});
  }

  root.traverse((object) => {
    if (isBone(object) || !object.parent || !isBone(object.parent)) return;
    let hasMesh = false;
    object.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) hasMesh = true;
    });
    if (hasMesh) {
      accessories.set(object.name, {
        object,
        parentBone: object.parent.name,
      });
    }
  });

  if (!skeleton) throw new Error(id + ": no skinned mesh or skeleton was found.");
  for (const slot of QUATERNIUS_SLOTS) {
    if (!parts[slot]) throw new Error(id + ": required " + slot + " mesh group is missing.");
  }

  return {id, root, skeleton, parts, accessories, animations: gltf.animations};
};

const cloneMaterial = (source: THREE.Material, overrides: Record<string, string>, cache: Map<string, THREE.Material>) => {
  const key = source.name || source.type + "-" + source.uuid;
  const existing = cache.get(key);
  if (existing) return existing;

  const material = source.clone();
  const color = (material as THREE.Material & {color?: THREE.Color}).color;
  if (color && overrides[key]) color.set(overrides[key]);
  cache.set(key, material);
  return material;
};

/** Assemble the modular Quaternius GLBs onto one shared humanoid skeleton. */
export const createQuaterniusCharacter = (
  config: QuaterniusCharacterConfig,
  sourceModels: ReadonlyMap<QuaterniusOutfitId, GLTF>,
): QuaterniusCharacterInstance => {
  const outfitIds = new Set<QuaterniusOutfitId>(Object.values(config.parts));
  for (const accessory of config.accessories) outfitIds.add(getAccessoryOutfit(accessory));

  const indexed = new Map<QuaterniusOutfitId, IndexedOutfit>();
  for (const id of outfitIds) {
    const gltf = sourceModels.get(id);
    if (!gltf) throw new Error("Missing loaded Quaternius model: " + id);
    indexed.set(id, indexOutfit(id, gltf));
  }

  const base = indexed.get(config.parts.body);
  if (!base) throw new Error("The selected Quaternius body model was not loaded.");

  const root = base.root.clone(true);
  const nonBones: THREE.Object3D[] = [];
  root.traverse((object) => {
    if (!isBone(object)) nonBones.push(object);
  });
  nonBones.forEach((object) => object.removeFromParent());

  const bonesByName = new Map<string, THREE.Bone>();
  root.traverse((object) => {
    if (isBone(object)) bonesByName.set(object.name, object);
  });
  const bones = base.skeleton.bones.map((bone) => {
    const match = bonesByName.get(bone.name);
    if (!match) throw new Error("The selected Quaternius models have incompatible skeletons: " + bone.name);
    return match;
  });

  const group = new THREE.Group();
  group.name = config.name || "Quaternius Character";
  group.add(root);

  const skeletons = new Map<QuaterniusOutfitId, THREE.Skeleton>();
  const skeletonFor = (outfit: IndexedOutfit) => {
    let skeleton = skeletons.get(outfit.id);
    if (!skeleton) {
      skeleton = new THREE.Skeleton(
        bones,
        outfit.skeleton.boneInverses.map((matrix) => matrix.clone()),
      );
      skeletons.set(outfit.id, skeleton);
    }
    return skeleton;
  };

  const materials = new Map<string, THREE.Material>();
  const attach = (source: THREE.Object3D, outfit: IndexedOutfit, parentBone: string | null = null) => {
    const clone = source.clone(true);
    const skeleton = skeletonFor(outfit);

    clone.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
        (mesh as THREE.SkinnedMesh).bind(skeleton, (mesh as THREE.SkinnedMesh).bindMatrix);
      }
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((material) => cloneMaterial(material, config.colors, materials))
        : cloneMaterial(mesh.material, config.colors, materials);
    });

    const parent = parentBone ? bonesByName.get(parentBone) : group;
    if (!parent) throw new Error("Quaternius accessory parent bone was not found: " + parentBone);
    parent.add(clone);
  };

  for (const slot of QUATERNIUS_SLOTS) {
    const outfit = indexed.get(config.parts[slot]);
    const part = outfit?.parts[slot];
    if (!outfit || !part) throw new Error("Unable to assemble Quaternius " + slot + " part.");
    attach(part, outfit);
  }

  for (const accessoryId of config.accessories) {
    const outfit = indexed.get(getAccessoryOutfit(accessoryId));
    const nodeName = accessoryId.slice(accessoryId.lastIndexOf("/") + 1);
    const accessory = outfit?.accessories.get(nodeName);
    if (!outfit || !accessory) throw new Error("Unknown Quaternius accessory: " + accessoryId);
    attach(accessory.object, outfit, accessory.parentBone);
  }

  group.updateMatrixWorld(true);
  const animations = base.animations;
  const mixer = new THREE.AnimationMixer(group);
  const play = (name: string) => {
    const clip = animations.find((animation) => animation.name === name) ?? animations[0];
    mixer.stopAllAction();
    if (clip) mixer.clipAction(clip).reset().play();
  };
  play(config.animation);

  return {
    group,
    mixer,
    bones,
    animations,
    play,
    setColor: (materialName, color) => {
      const material = materials.get(materialName) as (THREE.Material & {color?: THREE.Color}) | undefined;
      material?.color?.set(color);
    },
    dispose: () => {
      mixer.stopAllAction();
      materials.forEach((material) => material.dispose());
      materials.clear();
    },
  };
};
