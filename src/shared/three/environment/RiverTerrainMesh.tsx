import React,{useEffect,useMemo} from "react";
import * as THREE from "three";
import {createRiverTerrainMeshData,type RiverTerrainAdapter,type RiverTerrainMeshConfig} from "../../world/water-river-terrain.ts";

export type RiverTerrainMeshProps={
  adapter:RiverTerrainAdapter;
  config:RiverTerrainMeshConfig;
  color?:THREE.ColorRepresentation;
  roughness?:number;
  metalness?:number;
};

/** Renderable terrain surface built from the same authoritative height adapter used by spatial queries. */
export const RiverTerrainMesh:React.FC<RiverTerrainMeshProps>=({
  adapter,config,color="#657052",roughness=1,metalness=0,
})=>{
  const geometry=useMemo(()=>{
    const data=createRiverTerrainMeshData(adapter,config),mesh=new THREE.BufferGeometry();
    mesh.setAttribute("position",new THREE.BufferAttribute(data.positions,3));
    mesh.setIndex(new THREE.BufferAttribute(data.indices,1));
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  },[adapter,config]);
  // This component owns this memoized geometry. Release the previous instance
  // after replacement, and the active instance when the mesh unmounts.
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/></mesh>;
};
