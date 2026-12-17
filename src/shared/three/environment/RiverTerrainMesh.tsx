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
    // Grid-triangle averaging can create abrupt normal changes where the
    // adapted bank crosses the regular mesh grid. Sample the authoritative
    // continuous height field instead, so lighting follows the actual bank
    // profile rather than the incidental triangle layout.
    const normalStep=Math.min(data.gridSpacing.x,data.gridSpacing.z)*0.5;
    const normals=new Float32Array(data.positions.length);
    for(let i=0;i<data.positions.length;i+=3){
      const x=data.positions[i]!,z=data.positions[i+2]!;
      const dx=(adapter.heightAt(x+normalStep,z)-adapter.heightAt(x-normalStep,z))/(2*normalStep);
      const dz=(adapter.heightAt(x,z+normalStep)-adapter.heightAt(x,z-normalStep))/(2*normalStep);
      const length=Math.hypot(dx,1,dz);
      normals[i]=-dx/length;
      normals[i+1]=1/length;
      normals[i+2]=-dz/length;
    }
    mesh.setAttribute("normal",new THREE.BufferAttribute(normals,3));
    mesh.computeBoundingSphere();
    return mesh;
  },[adapter,config]);
  // This component owns this memoized geometry. Release the previous instance
  // after replacement, and the active instance when the mesh unmounts.
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/></mesh>;
};
