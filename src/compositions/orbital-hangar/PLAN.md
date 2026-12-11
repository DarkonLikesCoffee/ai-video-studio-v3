# Orbital Hangar — scene plan

- **Style:** 3D procedural environment. The user did not specify a visual style for this benchmark; 3D is chosen because the project is validating reusable Three.js environment capabilities.
- **Technique:** Three.js geometry and React Three Fiber via the shared `ThreeScene` canvas, with the shared deterministic camera-path evaluator. Repeated structural elements are batched with `InstancedMesh`; no external asset or runtime loader is required.
- **Story:** A slow inspection dolly enters a deep-space maintenance bay and reveals a suspended cargo shuttle inside a large industrial structure.
- **Palette:** graphite and dark steel, cold cyan work lights, restrained amber hazard markings, pale ceramic panels.
- **Motion:** forward camera dolly; gentle shuttle suspension; gantry carriage travels across its rail; paired service arms move through small deterministic arcs; warning beacons pulse from the Remotion frame.
- **Depth/composition:** foreground floor rails and light strips, large midground shuttle and gantry, repeating side-wall ribs, distant segmented blast door and atmospheric fog.
- **Overlay:** restrained animated maintenance HUD with bay ID, system status and a scanning sweep.
- **Sound:** silent. No supplied or licensed sound asset is available; ambient machinery audio is deferred.
- **Timing:** 15 seconds at 30 fps (450 frames). Review frames at 0, 45, 90, 180, 270, 360 and 449.
- **Transitions:** one continuous camera move; no scene cuts or title card.
