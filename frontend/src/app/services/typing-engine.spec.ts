import { TestBed } from '@angular/core/testing';
import { TypingEngine } from './typing-engine.service';
import { computeAccuracy, computeRollingWpm, computeWpm } from './typing-stats';

describe('typing stats', () => {
  it('computes WPM as (chars / 5) per minute', () => {
    expect(computeWpm(300, 60_000)).toBe(60);
    expect(computeWpm(50, 5_000)).toBe(120);
    expect(computeWpm(10, 0)).toBe(0);
  });

  it('computes accuracy from keystrokes', () => {
    expect(computeAccuracy(9, 10)).toBe(90);
    expect(computeAccuracy(0, 0)).toBe(100);
  });

  it('computes rolling WPM over the recent window only', () => {
    // 5 chars/sec for the last 8s, preceded by a slow start.
    const times = [0, 1000, ...Array.from({ length: 40 }, (_, i) => 12_000 + i * 200)];
    expect(computeRollingWpm(times, 20_000, 0)).toBeCloseTo(60, 0);
    expect(computeRollingWpm(times, 1_000, 0)).toBeNull();
  });
});

describe('TypingEngine', () => {
  let engine: TypingEngine;

  beforeEach(() => {
    engine = TestBed.inject(TypingEngine);
    engine.load({ id: 3, content: 'abc' });
  });

  it('tracks correct and wrong characters and finishes at the end', () => {
    engine.type('a', 0);
    engine.type('x', 1000);
    expect(engine.states()).toEqual(['correct', 'wrong', 'pending']);
    expect(engine.errors()).toBe(1);

    engine.backspace();
    engine.type('b', 1500);
    engine.type('c', 2000);

    expect(engine.finished()).toBe(true);
    const result = engine.result();
    expect(result.accuracy).toBe(75);
    expect(result.durationSeconds).toBe(2);
    expect(result.wpm).toBe(18); // 3 chars / 5 / (2s / 60s)
    expect(result.passageId).toBe(3);
  });

  it('reset clears progress', () => {
    engine.type('a', 0);
    engine.reset();
    expect(engine.cursor()).toBe(0);
    expect(engine.started()).toBe(false);
    expect(engine.states()).toEqual(['pending', 'pending', 'pending']);
  });
});
