import React from "react";
import {Composition, registerRoot} from "remotion";
import {SpermWhaleStyleTest} from "./style-test/SpermWhaleStyleTest";
export const StyleTestRoot=()=> <><Composition id="SpermWhaleStyleTest" component={()=><SpermWhaleStyleTest mode="whale"/>} durationInFrames={45} fps={30} width={1080} height={1920}/><Composition id="SpermOrcaStyleTest" component={()=><SpermWhaleStyleTest mode="orca"/>} durationInFrames={45} fps={30} width={1080} height={1920}/><Composition id="MargueriteStyleTest" component={()=><SpermWhaleStyleTest mode="marguerite"/>} durationInFrames={45} fps={30} width={1080} height={1920}/></>;
registerRoot(StyleTestRoot);
