import React,{useMemo} from "react";
import {useLoader} from "@react-three/fiber";
import {staticFile} from "remotion";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/addons/loaders/GLTFLoader.js";
import catalogueJson from "./catalogue.json";

type CatalogueAsset={pack:string;modelFile:string;pivotOffsetMeters:[number,number,number]};
type InstanceTransform={position:[number,number,number];rotation?:[number,number,number];scale?:number|[number,number,number]};
const catalogue=catalogueJson as unknown as Record<string,CatalogueAsset>;

/** Render repeated static catalogue foliage as GPU instanced meshes. */
export const InstancedAssetModel:React.FC<{id:string;instances:InstanceTransform[]}>=({id,instances})=>{
 const asset=catalogue[id];
 if(!asset) throw new Error("Unknown InstancedAssetModel id: "+id);
 const url=staticFile("assets/"+asset.pack+"/"+asset.modelFile);
 const gltf=useLoader(GLTFLoader,url) as GLTF;
 const object=useMemo(()=>{
  const root=new THREE.Group();
  gltf.scene.updateMatrixWorld(true);
  const pivot=new THREE.Matrix4().makeTranslation(...asset.pivotOffsetMeters);
  gltf.scene.traverse(node=>{
   if(!(node instanceof THREE.Mesh)||node instanceof THREE.SkinnedMesh) return;
   const instanced=new THREE.InstancedMesh(node.geometry,node.material,instances.length);
   instanced.name=node.name||id;
   instanced.frustumCulled=false;
   const sourceMatrix=node.matrixWorld.clone();
   instances.forEach((instance,index)=>{
    const rotation=new THREE.Euler(...(instance.rotation??[0,0,0]));
    const quaternion=new THREE.Quaternion().setFromEuler(rotation);
    const scale=typeof instance.scale==="number"
     ? new THREE.Vector3(instance.scale,instance.scale,instance.scale)
     : new THREE.Vector3(...(instance.scale??[1,1,1]));
    const transform=new THREE.Matrix4().compose(new THREE.Vector3(...instance.position),quaternion,scale);
    transform.multiply(pivot).multiply(sourceMatrix);
    instanced.setMatrixAt(index,transform);
   });
   instanced.instanceMatrix.needsUpdate=true;
   instanced.computeBoundingSphere();
   root.add(instanced);
  });
  return root;
 },[asset,gltf.scene,id,instances]);
 return <primitive object={object}/>;
};
