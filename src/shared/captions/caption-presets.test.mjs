import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {validateCaptionPresetLibrary, createWordCaptionStyles} from "./caption-preset-schema.ts";

const libraryUrl = new URL("./caption-presets.json", import.meta.url);
const library = JSON.parse(await readFile(libraryUrl, "utf8"));

test("the checked-in caption preset library validates", () => {
  assert.deepEqual(validateCaptionPresetLibrary(library), []);
});

test("the default preset exists and every preset has a unique reusable id", () => {
  const ids = library.presets.map((preset) => preset.id);
  assert.ok(ids.includes(library.defaultPresetId));
  assert.equal(new Set(ids).size, ids.length);
});

test("fitness preset preserves the former Biceps Routine caption appearance", () => {
  const preset = library.presets.find((item) => item.id === "fitness-lime");
  assert.ok(preset);
  const styles = createWordCaptionStyles(preset);

  assert.equal(preset.groupSize, 5);
  assert.equal(styles.container.bottom, 132);
  assert.equal(styles.container.left, 74);
  assert.equal(styles.container.right, 74);
  assert.equal(styles.container.fontSize, 35);
  assert.equal(styles.container.background, "rgba(4,12,16,.88)");
  assert.equal(styles.activeWord.color, "#c9ff5f");
  assert.equal(styles.inactiveWord.color, "#f6f7f3");
});

test("documentary ocean preset reproduces the whale caption panel geometry", () => {
  const preset = library.presets.find((item) => item.id === "documentary-ocean");
  assert.ok(preset);
  const styles = createWordCaptionStyles(preset);

  assert.equal(styles.container.top, 72);
  assert.equal(styles.container.left, 56);
  assert.equal(styles.container.right, 56);
  assert.equal(styles.container.minHeight, 112);
  assert.equal(styles.container.fontSize, 34);
  assert.equal(styles.activeWord.color, "#ffffff");
  assert.equal(styles.inactiveWord.color, "#a8bdc8");
});

test("validation rejects duplicate ids and missing default presets", () => {
  const invalid = structuredClone(library);
  invalid.presets.push(structuredClone(invalid.presets[0]));
  invalid.defaultPresetId = "not-a-real-preset";

  const errors = validateCaptionPresetLibrary(invalid);
  assert.ok(errors.some((error) => error.includes("duplicated")));
  assert.ok(errors.some((error) => error.includes("defaultPresetId")));
});

test("validation rejects invalid positions and unusable group sizes", () => {
  const invalid = structuredClone(library);
  invalid.presets[0].layout.position = "floating";
  invalid.presets[0].groupSize = 0;

  const errors = validateCaptionPresetLibrary(invalid);
  assert.ok(errors.some((error) => error.includes("position")));
  assert.ok(errors.some((error) => error.includes("groupSize")));
});
