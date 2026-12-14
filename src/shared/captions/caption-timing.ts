export type TimedWord = {
  text: string;
  startSeconds: number;
  endSeconds: number;
};

// Keep the previous word highlighted across brief timing gaps. This matches
// the 180ms merge threshold used for narration speech intervals.
export const SHORT_PAUSE_HOLD_SECONDS = 0.18;

export const getActiveWordIndex = (
  words: readonly TimedWord[],
  seconds: number,
  shortPauseHoldSeconds = SHORT_PAUSE_HOLD_SECONDS,
): number => {
  if (words.length === 0 || !Number.isFinite(seconds)) return -1;

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!word) continue;

    if (seconds >= word.startSeconds && seconds <= word.endSeconds) {
      return index;
    }

    if (seconds < word.startSeconds) {
      if (index === 0) return -1;

      const previousWord = words[index - 1];
      if (!previousWord) return -1;
      const gapSeconds = word.startSeconds - previousWord.endSeconds;

      return seconds > previousWord.endSeconds && gapSeconds <= shortPauseHoldSeconds
        ? index - 1
        : -1;
    }
  }

  // Do not leave the final caption on screen after narration has ended.
  return -1;
};
