import React from "react";
import {registerRoot,Composition} from "remotion";
import {SpermWhaleTopDown,OrcaTopDown,MargueriteCircle} from "./style-test/SpermWhaleStyleTest";
const Root=()=> <>
<Composition id="SpermWhaleTopDown" component={SpermWhaleTopDown} durationInFrames={45} fps={30} width={1080} height={1920}/>
<Composition id="OrcaTopDown" component={OrcaTopDown} durationInFrames={45} fps={30} width={1080} height={1920}/>
<Composition id="MargueriteCircle" component={MargueriteCircle} durationInFrames={45} fps={30} width={1080} height={1920}/>
</>;
registerRoot(Root);
