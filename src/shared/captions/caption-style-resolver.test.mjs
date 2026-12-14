import test from "node:test";
import assert from "node:assert/strict";
import {mergeWordCaptionStyles} from "./caption-preset-schema.ts";
import {resolveWordCaptionStyleConfig} from "./caption-style-resolver.ts";

const baseStyles = {
  container: {position: "absolute", bottom: 132, left: 74, right: 74, fontSize: 35, background: "rgba(4,12,16,.88)"},
  activeWord: {color: "#c9ff5f", background: "#111111", fontWeight: 800},
  inactiveWord: {color: "#f6f7f3", fontWeight: 500},
};

const makeDependencies = () => {
  const calls = {getCaptionPreset: 0, getWordCaptionStyles: 0, mergeWordCaptionStyles: 0};
  return {
    calls,
    dependencies: {
      defaultPresetId: "fitness-lime",
      getCaptionPreset: (id) => {
        calls.getCaptionPreset += 1;
        if (id !== "fitness-lime") throw new Error(`Unknown preset: ${id}`);
        return {groupSize: 5};
      },
      getWordCaptionStyles: (id) => {
        calls.getWordCaptionStyles += 1;
        if (id !== "fitness-lime") throw new Error(`Unknown preset: ${id}`);
        return baseStyles;
      },
      mergeWordCaptionStyles: (base, overrides) => {
        calls.mergeWordCaptionStyles += 1;
        return mergeWordCaptionStyles(base, overrides);
      },
    },
  };
};

test("one-off overrides merge into a preset without changing the preset styles", () => {
  const {dependencies} = makeDependencies();
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    styleOverrides: {
      container: {fontSize: 42, bottom: 160},
      activeWord: {color: "#70ff98"},
    },
  }, dependencies);

  assert.equal(resolved.groupSize, 5);
  assert.equal(resolved.styles.container.fontSize, 42);
  assert.equal(resolved.styles.container.bottom, 160);
  assert.equal(resolved.styles.container.background, baseStyles.container.background);
  assert.equal(resolved.styles.activeWord.color, "#70ff98");
  assert.equal(resolved.styles.activeWord.background, baseStyles.activeWord.background);
  assert.deepEqual(resolved.styles.inactiveWord, baseStyles.inactiveWord);
  assert.equal(baseStyles.container.fontSize, 35);
  assert.equal(baseStyles.container.bottom, 132);
  assert.equal(baseStyles.activeWord.color, "#c9ff5f");
});

test("an explicit group size overrides the preset default", () => {
  const {dependencies} = makeDependencies();
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    groupSize: 3,
  }, dependencies);

  assert.equal(resolved.groupSize, 3);
});

test("custom mode uses only supplied styles and its required group size", () => {
  const {calls, dependencies} = makeDependencies();
  const customStyles = {
    container: {position: "absolute", bottom: 100, fontSize: 38},
    activeWord: {color: "#00ff88", fontWeight: 800},
    inactiveWord: {color: "#ffffff", fontWeight: 500},
  };

  const resolved = resolveWordCaptionStyleConfig({customStyles, groupSize: 6}, dependencies);

  assert.strictEqual(resolved.styles, customStyles);
  assert.equal(resolved.groupSize, 6);
  assert.deepEqual(calls, {
    getCaptionPreset: 0,
    getWordCaptionStyles: 0,
    mergeWordCaptionStyles: 0,
  });
});

test("custom mode rejects preset options before attempting preset lookup", () => {
  const {calls, dependencies} = makeDependencies();
  const customStyles = {container: {}, activeWord: {}, inactiveWord: {}};

  assert.throws(
    () =>
      resolveWordCaptionStyleConfig({
        customStyles,
        groupSize: 4,
        presetId: "not-a-real-preset",
      }, dependencies),
    /customStyles cannot be combined/,
  );
  assert.equal(calls.getCaptionPreset, 0);
});

test("custom mode requires a usable group size", () => {
  const {dependencies} = makeDependencies();
  const customStyles = {container: {}, activeWord: {}, inactiveWord: {}};

  assert.throws(
    () => resolveWordCaptionStyleConfig({customStyles, groupSize: 0}, dependencies),
    /groupSize must be a finite number/,
  );
});

test("legacy complete styles remain supported with preset grouping", () => {
  const {dependencies} = makeDependencies();
  const legacyStyles = {container: {fontSize: 30}, activeWord: {}, inactiveWord: {}};
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    styles: legacyStyles,
  }, dependencies);

  assert.strictEqual(resolved.styles, legacyStyles);
  assert.equal(resolved.groupSize, 5);
});

test("partial overrides and legacy full styles cannot be combined", () => {
  const {dependencies} = makeDependencies();

  assert.throws(
    () =>
      resolveWordCaptionStyleConfig({
        presetId: "fitness-lime",
        styleOverrides: {container: {fontSize: 40}},
        styles: {container: {}, activeWord: {}, inactiveWord: {}},
      }, dependencies),
    /Use styleOverrides or the deprecated styles prop/,
  );
});
