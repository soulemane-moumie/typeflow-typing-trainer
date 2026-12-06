import { Injectable, computed, signal } from '@angular/core';
import { Passage, TypingResult } from './api.service';
import { computeAccuracy, computeRollingWpm, computeWpm } from './typing-stats';

export type CharState = 'pending' | 'correct' | 'wrong';

/** Starting scroll speed before we know how fast the user types. */
export const START_WPM = 60;

/** Holds the state of one typing session: what was typed, when, and the derived stats. */
@Injectable({ providedIn: 'root' })
export class TypingEngine {
  readonly passage = signal<Passage | null>(null);
  readonly states = signal<CharState[]>([]);
  readonly cursor = signal(0);
  readonly startTime = signal<number | null>(null);
  readonly endTime = signal<number | null>(null);
  readonly totalKeystrokes = signal(0);
  readonly correctKeystrokes = signal(0);
  readonly errors = signal(0);
  /** Clock for live stats; advanced by `tick()`. */
  readonly now = signal(0);
  /** Current scroll speed of the ticker in WPM (set by the ticker component). */
  readonly scrollWpm = signal(START_WPM);

  /** Timestamps of correct keystrokes, for the rolling WPM. */
  private correctTimes: number[] = [];

  readonly text = computed(() => this.passage()?.content ?? '');
  readonly started = computed(() => this.startTime() !== null);
  readonly finished = computed(() => this.endTime() !== null);

  readonly elapsedMs = computed(() => {
    const start = this.startTime();
    if (start === null) return 0;
    return Math.max(0, (this.endTime() ?? this.now()) - start);
  });

  readonly correctChars = computed(() => this.states().filter((s) => s === 'correct').length);
  readonly wpm = computed(() => computeWpm(this.correctChars(), this.elapsedMs()));
  readonly accuracy = computed(() => computeAccuracy(this.correctKeystrokes(), this.totalKeystrokes()));

  load(passage: Passage): void {
    this.passage.set(passage);
    this.reset();
  }

  reset(): void {
    this.states.set(Array.from(this.text(), () => 'pending' as CharState));
    this.cursor.set(0);
    this.startTime.set(null);
    this.endTime.set(null);
    this.totalKeystrokes.set(0);
    this.correctKeystrokes.set(0);
    this.errors.set(0);
    this.scrollWpm.set(START_WPM);
    this.correctTimes = [];
  }

  tick(t = performance.now()): void {
    this.now.set(t);
  }

  /** Handles one printable character. Wrong characters are marked and the cursor still advances. */
  type(char: string, t = performance.now()): void {
    const text = this.text();
    const index = this.cursor();
    if (this.finished() || index >= text.length) return;

    if (this.startTime() === null) this.startTime.set(t);
    this.now.set(t);

    const correct = char === text[index];
    this.totalKeystrokes.update((n) => n + 1);
    if (correct) {
      this.correctKeystrokes.update((n) => n + 1);
      this.correctTimes.push(t);
    } else {
      this.errors.update((n) => n + 1);
    }
    this.states.update((s) => {
      const next = s.slice();
      next[index] = correct ? 'correct' : 'wrong';
      return next;
    });
    this.cursor.set(index + 1);

    if (index + 1 >= text.length) this.endTime.set(t);
  }

  backspace(): void {
    const index = this.cursor();
    if (this.finished() || index === 0) return;
    this.states.update((s) => {
      const next = s.slice();
      next[index - 1] = 'pending';
      return next;
    });
    this.cursor.set(index - 1);
  }

  /** WPM over the last few seconds, or null if there isn't enough data yet. */
  rollingWpm(t = performance.now()): number | null {
    const start = this.startTime();
    if (start === null) return null;
    return computeRollingWpm(this.correctTimes, t, start);
  }

  result(): TypingResult {
    return {
      wpm: round1(this.wpm()),
      accuracy: round1(this.accuracy()),
      durationSeconds: round1(this.elapsedMs() / 1000),
      charsTyped: this.totalKeystrokes(),
      errors: this.errors(),
      passageId: this.passage()?.id ?? 0,
    };
  }
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
