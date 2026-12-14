import test from "node:test";
import assert from "node:assert/strict";
import {getWordCaptionStyles} from "./caption-presets.ts";
import {resolveWordCaptionStyleConfig} from "./caption-style-resolver.ts";

test("one-off overrides merge into a preset without changing the preset styles", () => {
  const base = getWordCaptionStyles("fitness-lime");
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    styleOverrides: {
      container: {fontSize: 42, bottom: 160},
      activeWord: {color: "#70ff98"},
    },
  });

  assert.equal(resolved.groupSize, 5);
  assert.equal(resolved.styles.container.fontSize, 42);
  assert.equal(resolved.styles.container.bottom, 160);
  assert.equal(resolved.styles.container.background, base.container.background);
  assert.equal(resolved.styles.activeWord.color, "#70ff98");
  assert.equal(resolved.styles.activeWord.background, base.activeWord.background);
  assert.deepEqual(resolved.styles.inactiveWord, base.inactiveWord);
  assert.equal(base.container.fontSize, 35);
  assert.equal(base.container.bottom, 132);
  assert.equal(base.activeWord.color, "#c9ff5f");
});

test("an explicit group size overrides the preset default", () => {
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    groupSize: 3,
  });

  assert.equal(resolved.groupSize, 3);
});

test("custom mode uses only supplied styles and its required group size", () => {
  const customStyles = {
    container: {position: "absolute", bottom: 100, fontSize: 38},
    activeWord: {color: "#00ff88", fontWeight: 800},
    inactiveWord: {color: "#ffffff", fontWeight: 500},
  };

  const resolved = resolveWordCaptionStyleConfig({customStyles, groupSize: 6});

  assert.strictEqual(resolved.styles, customStyles);
  assert.equal(resolved.groupSize, 6);
});

test("custom mode rejects preset options before attempting preset lookup", () => {
  const customStyles = {
    container: {},
    activeWord: {},
    inactiveWord: {},
  };

  assert.throws(
    () =>
      resolveWordCaptionStyleConfig({
        customStyles,
        groupSize: 4,
        presetId: "not-a-real-preset",
      }),
    /customStyles cannot be combined/,
  );
});

test("custom mode requires a usable group size", () => {
  const customStyles = {container: {}, activeWord: {}, inactiveWord: {}};

  assert.throws(
    () => resolveWordCaptionStyleConfig({customStyles, groupSize: 0}),
    /groupSize must be a finite number/,
  );
});

test("legacy complete styles remain supported with preset grouping", () => {
  const legacyStyles = {container: {fontSize: 30}, activeWord: {}, inactiveWord: {}};
  const resolved = resolveWordCaptionStyleConfig({
    presetId: "fitness-lime",
    styles: legacyStyles,
  });

  assert.strictEqual(resolved.styles, legacyStyles);
  assert.equal(resolved.groupSize, 5);
});

test("partial overrides and legacy full styles cannot be combined", () => {
  assert.throws(
    () =>
      resolveWordCaptionStyleConfig({
        presetId: "fitness-lime",
        styleOverrides: {container: {fontSize: 40}},
        styles: {container: {}, activeWord: {}, inactiveWord: {}},
      }),
    /Use styleOverrides or the deprecated styles prop/,
  );
});
