/** Pure typing math, kept separate so it is easy to test. A "word" is 5 characters. */

export const CHARS_PER_WORD = 5;

/** Words per minute from a count of correct characters typed over `ms` milliseconds. */
export function computeWpm(correctChars: number, ms: number): number {
  if (ms <= 0) return 0;
  return correctChars / CHARS_PER_WORD / (ms / 60_000);
}

/** Percentage of keystrokes that were correct. 100 when nothing has been typed. */
export function computeAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return (correctKeystrokes / totalKeystrokes) * 100;
}

/**
 * WPM over the last `windowMs` (or since `startTime`, if that is shorter).
 * Returns null while there is less than `minWindowMs` of data, so callers can keep their default.
 */
export function computeRollingWpm(
  correctTimes: readonly number[],
  now: number,
  startTime: number,
  windowMs = 8_000,
  minWindowMs = 1_500,
): number | null {
  const window = Math.min(windowMs, now - startTime);
  if (window < minWindowMs) return null;
  const from = now - window;
  let count = 0;
  for (let i = correctTimes.length - 1; i >= 0 && correctTimes[i] >= from; i--) count++;
  return computeWpm(count, window);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
