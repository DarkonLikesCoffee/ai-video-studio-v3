import * as THREE from "three";

export type CameraPoint = readonly [number, number, number];
export type CameraPathEasing = "linear" | "smoothstep";

export type CameraPathDefinition = {
  positionPoints: readonly CameraPoint[];
  lookAtPoints: readonly CameraPoint[];
  easing: CameraPathEasing;
};

export type CameraPath = {
  positionCurve: THREE.CatmullRomCurve3;
  lookAtCurve: THREE.CatmullRomCurve3;
  easing: CameraPathEasing;
};

export type CameraPathPose = {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
};

const createCurve = (points: readonly CameraPoint[], name: string) => {
  if (points.length < 2) {
    throw new RangeError(`${name} requires at least two points.`);
  }

  return new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
};

/** Builds deterministic Catmull–Rom curves from serializable point data. */
export const createCameraPath = (definition: CameraPathDefinition): CameraPath => ({
  positionCurve: createCurve(definition.positionPoints, "positionPoints"),
  lookAtCurve: createCurve(definition.lookAtPoints, "lookAtPoints"),
  easing: definition.easing,
});

/** Evaluates a camera pose at a Remotion frame without owning the camera. */
export const evaluateCameraPath = (
  path: CameraPath,
  frame: number,
  durationInFrames: number,
): CameraPathPose => {
  const progress = THREE.MathUtils.clamp(
    frame / Math.max(1, durationInFrames - 1),
    0,
    1,
  );
  const t =
    path.easing === "smoothstep"
      ? progress * progress * (3 - 2 * progress)
      : progress;

  return {
    position: path.positionCurve.getPoint(t),
    lookAt: path.lookAtCurve.getPoint(t),
  };
};
