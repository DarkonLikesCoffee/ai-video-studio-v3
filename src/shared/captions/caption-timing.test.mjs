import test from "node:test";
import assert from "node:assert/strict";
import {getActiveWordIndex} from "./caption-timing.ts";

const words = [
  {text: "Hello", startSeconds: 0.1, endSeconds: 0.4},
  {text: "there", startSeconds: 0.4, endSeconds: 0.7},
  {text: "friend", startSeconds: 0.85, endSeconds: 1.3},
];

test("hides captions before the first word", () => {
  assert.equal(getActiveWordIndex(words, 0), -1);
});

test("switches directly between consecutive words", () => {
  assert.equal(getActiveWordIndex(words, 0.4), 0);
  assert.equal(getActiveWordIndex(words, 0.41), 1);
});

test("holds the previous word through a brief timing gap", () => {
  assert.equal(getActiveWordIndex(words, 0.8), 1);
});

test("hides captions during a pause longer than the hold threshold", () => {
  const longPauseWords = [
    ...words.slice(0, 2),
    {text: "friend", startSeconds: 1.0, endSeconds: 1.3},
  ];
  assert.equal(getActiveWordIndex(longPauseWords, 0.9), -1);
});

test("shows the next word when speech resumes", () => {
  assert.equal(getActiveWordIndex(words, 0.85), 2);
});

test("hides captions after the final word and for empty narration", () => {
  assert.equal(getActiveWordIndex(words, 1.31), -1);
  assert.equal(getActiveWordIndex([], 0.5), -1);
});
