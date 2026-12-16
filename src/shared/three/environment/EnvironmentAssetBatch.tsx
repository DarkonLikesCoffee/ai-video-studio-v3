import React,{useEffect,useMemo} from "react";
import {useLoader} from "@react-three/fiber";
import {staticFile} from "remotion";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/addons/loaders/GLTFLoader.js";
import catalogueJson from "../../assets/catalogue.json";
import type {EnvironmentAssetInstance} from "../../world/environment-asset-types";
import {FOLIAGE_TEXTURE_DETAIL_BASE,FOLIAGE_TEXTURE_DETAIL_RANGE} from "./foliage-tint.ts";

type CatalogueAsset={id:string;pack:string;modelFile:string;pivotOffsetMeters:[number,number,number]};
const catalogue=catalogueJson as unknown as Record<string,CatalogueAsset>;
type Props={id:string;instances:EnvironmentAssetInstance[];tintFoliage?:boolean};

/** Applies optional per-instance tint to the dedicated foliage primitive in supported GLTFs. */
const makeFoliageTintMaterial=(source:THREE.Material):THREE.Material=>{
  const material=source.clone();
  if(!(material instanceof THREE.MeshStandardMaterial))return material;
  material.userData.environmentFoliageMaterial=true;
  const detailBase=FOLIAGE_TEXTURE_DETAIL_BASE.toFixed(2);
  const detailRange=FOLIAGE_TEXTURE_DETAIL_RANGE.toFixed(2);
  material.onBeforeCompile=(shader)=>{
    const varying="\nvarying vec3 vEnvironmentFoliageTint;\n";
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>"+varying)
      .replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n  vEnvironmentFoliageTint = instanceColor.rgb;\n#else\n  vEnvironmentFoliageTint = vec3(1.0);\n#endif");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>"+varying)
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n#ifdef USE_MAP\n  float foliageTextureLuminance = clamp(dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);\n#else\n  float foliageTextureLuminance = 0.5;\n#endif\n  float foliageTextureDetail = "+detailBase+" + "+detailRange+" * foliageTextureLuminance;\n  diffuseColor.rgb = vEnvironmentFoliageTint * foliageTextureDetail;"
      );
  };
  const previousKey=material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey=()=>previousKey()+"-environment-foliage-palette-v2";
  material.needsUpdate=true;
  return material;
};

/** One InstancedMesh per GLTF sub-mesh; repeated models share geometry and material. */
export const EnvironmentAssetBatch:React.FC<Props>=({id,instances,tintFoliage=false})=>{
  const asset=catalogue[id];
  if(!asset)throw new Error("Unknown environment asset catalogue ID: "+id);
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
      // The catalogue's tree GLTFs use a dedicated Leaves_NormalTree primitive.
      const isFoliage=tintFoliage&&materials.length>0
        &&materials.every(material=>/^Leaves_NormalTree$/i.test(material.name));
      const batchMaterial=isFoliage
        ?(Array.isArray(source.material)?source.material.map(makeFoliageTintMaterial):makeFoliageTintMaterial(source.material))
        :source.material;
      const batch=new THREE.InstancedMesh(source.geometry,batchMaterial,instances.length);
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
        if(isFoliage&&item.foliageColor)batch.setColorAt(i,new THREE.Color(item.foliageColor));
      }
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
      batch.computeBoundingSphere();
      return batch;
    });
  },[asset,gltf.scene,id,instances,tintFoliage]);
  useEffect(()=>()=>{for(const mesh of meshes){
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    for(const material of materials)if(material.userData.environmentFoliageMaterial)material.dispose();
  }},[meshes]);
  return <group>{meshes.map((mesh,index)=><primitive key={id+"-"+index} object={mesh}/>)}</group>;
};
