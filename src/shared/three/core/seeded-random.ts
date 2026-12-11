/**
 * Creates a deterministic pseudo-random number generator.
 *
 * The same unsigned 32-bit seed always produces the same sequence.
 * Create a separate generator for each procedural subsystem so adding
 * random samples to one subsystem does not shift another subsystem's output.
 */
export const createSeededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};
