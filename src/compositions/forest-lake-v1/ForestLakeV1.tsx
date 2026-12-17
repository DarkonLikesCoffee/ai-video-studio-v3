import React from "react";
import {ForestEnvironmentWithConfig} from "../forest-environment-v1/ForestEnvironmentV1.tsx";
import {FOREST_LAKE_CONFIG} from "./forest-lake-config.ts";

export const ForestLakeV1:React.FC=()=>(
  <ForestEnvironmentWithConfig config={FOREST_LAKE_CONFIG} title="FOREST LAKE"/>
);
