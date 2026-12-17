import React,{useEffect,useMemo} from "react";
import * as THREE from "three";
import {createRiverWaterSurfaceGeometry} from "../../world/water-river-surface.ts";
import type {RiverGeneratedGeometry} from "../../world/water-river-geometry.ts";
export type RiverWaterSurfaceProps={
 geometry:RiverGeneratedGeometry;maxTriangleEdge?:number;color?:THREE.ColorRepresentation;
 roughness?:number;metalness?:number;opacity?:number;
};
/** Shared sloped-river renderer; material settings remain independent of geometry generation. */
export const RiverWaterSurface:React.FC<RiverWaterSurfaceProps>=({
 geometry,maxTriangleEdge=2,color="#3f8990",roughness=.24,metalness=.12,opacity=.94,
})=>{
 const meshGeometry=useMemo(()=>{
  const data=createRiverWaterSurfaceGeometry(geometry,maxTriangleEdge),mesh=new THREE.BufferGeometry();
  mesh.setAttribute("position",new THREE.BufferAttribute(data.positions,3));
  mesh.setAttribute("normal",new THREE.BufferAttribute(data.normals,3));
  mesh.setIndex(new THREE.BufferAttribute(data.indices,1));
  mesh.computeBoundingSphere();return mesh;
 },[geometry,maxTriangleEdge]);
 useEffect(()=>()=>meshGeometry.dispose(),[meshGeometry]);
 return <mesh geometry={meshGeometry} renderOrder={2}>
  <meshStandardMaterial color={color} roughness={roughness} metalness={metalness}
   transparent={opacity<1} opacity={opacity} side={THREE.DoubleSide}
   polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
 </mesh>;
};
