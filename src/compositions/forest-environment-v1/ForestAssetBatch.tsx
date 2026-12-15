import React,{useMemo} from "react";
import {useLoader} from "@react-three/fiber";
import {staticFile} from "remotion";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/addons/loaders/GLTFLoader.js";
import catalogueJson from "../../shared/assets/catalogue.json";
import type {ForestAssetInstance} from "./forest-asset-placement";

type CatalogueAsset={id:string;pack:string;modelFile:string;pivotOffsetMeters:[number,number,number]};
const catalogue=catalogueJson as unknown as Record<string,CatalogueAsset>;
type Props={id:string;instances:ForestAssetInstance[]};

/** One InstancedMesh per GLTF sub-mesh; repeated models share geometry and material. */
export const ForestAssetBatch:React.FC<Props>=({id,instances})=>{
  const asset=catalogue[id];
  if(!asset)throw new Error("Unknown forest asset catalogue ID: "+id);
  const gltf=useLoader(GLTFLoader,staticFile("assets/"+asset.pack+"/"+asset.modelFile)) as GLTF;
  const meshes=useMemo(()=>{
    gltf.scene.updateMatrixWorld(true);
    const sourceMeshes:THREE.Mesh[]=[];
    gltf.scene.traverse(object=>{
      const mesh=object as THREE.Mesh;
      if(mesh.isMesh)sourceMeshes.push(mesh);
    });
    const pivot=new THREE.Matrix4().makeTranslation(...asset.pivotOffsetMeters);
    const rootMatrix=new THREE.Matrix4(),instanceMatrix=new THREE.Matrix4();
    const position=new THREE.Vector3(),scale=new THREE.Vector3();
    const quaternion=new THREE.Quaternion(),euler=new THREE.Euler(0,0,0);
    return sourceMeshes.map((source,index)=>{
      const materials=Array.isArray(source.material)?source.material:[source.material];
      // The GLTF catalogue keeps bark and leaves as separate mesh primitives. Tint only
      // meshes whose material names identify foliage; trunk materials and pine needles stay unchanged.
      const isDeciduousFoliage=materials.length>0&&materials.every(material=>/leaves|foliage/i.test(material.name));
      const batch=new THREE.InstancedMesh(source.geometry,source.material,instances.length);
      batch.name=id+"-instances-"+index;
      batch.castShadow=true;
      batch.receiveShadow=true;
      batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      for(let i=0;i<instances.length;i++){
        const item=instances[i]!;
        position.set(...item.position);
        scale.setScalar(item.scale);
        euler.set(0,item.rotation,0);
        quaternion.setFromEuler(euler);
        rootMatrix.compose(position,quaternion,scale);
        instanceMatrix.copy(rootMatrix).multiply(pivot).multiply(source.matrixWorld);
        batch.setMatrixAt(i,instanceMatrix);
        if(isDeciduousFoliage&&item.foliageColor){
          batch.setColorAt(i,new THREE.Color(item.foliageColor));
        }
      }
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
      batch.computeBoundingSphere();
      return batch;
    });
  },[asset,gltf.scene,id,instances]);
  return <group>{meshes.map((mesh,index)=><primitive key={id+"-"+index} object={mesh}/>)}</group>;
};
