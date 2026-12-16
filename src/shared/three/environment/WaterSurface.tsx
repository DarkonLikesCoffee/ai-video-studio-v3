import React,{useMemo} from "react";
import * as THREE from "three";
import {createWaterSurfaceGeometry,type WaterBodyDefinition} from "../../world/water-world.ts";
export type WaterSurfaceProps={body:WaterBodyDefinition;color?:string;roughness?:number;metalness?:number;opacity?:number;shorelineSegments?:number};
/** Reusable still-water renderer; flow, ripples and shore materials are separate future adapters. */
export const WaterSurface:React.FC<WaterSurfaceProps>=({body,color="#3f8990",roughness=.24,metalness=.12,opacity=.94,shorelineSegments=2})=>{
 const geometry=useMemo(()=>{
  const data=createWaterSurfaceGeometry(body,shorelineSegments),g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(data.vertices,3));g.setIndex(data.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 },[body,shorelineSegments]);
 return <mesh geometry={geometry} renderOrder={2}><meshStandardMaterial color={color} roughness={roughness} metalness={metalness} transparent={opacity<1} opacity={opacity} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>;
};
