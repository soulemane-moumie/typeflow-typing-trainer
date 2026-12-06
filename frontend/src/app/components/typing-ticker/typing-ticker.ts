import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { START_WPM, TypingEngine } from '../../services/typing-engine.service';
import { CHARS_PER_WORD, clamp } from '../../services/typing-stats';

/** Where the reading marker sits, as a fraction of the viewport width. */
const MARKER_RATIO = 0.35;
const MIN_WPM = 15;
const MAX_WPM = 200;
/** Time constant (s) for easing the scroll speed toward the user's rolling WPM. */
const EASE_SECONDS = 1.0;
/** Catch-up gain when the user types ahead of the marker (text speeds up). */
const AHEAD_GAIN = 1.5;
/**
 * Gain when the user falls behind (text slows down). Chosen so the text stops just before
 * the caret reaches the left edge: (MARKER_RATIO - 0.05) * BEHIND_GAIN ≈ 1.
 */
const BEHIND_GAIN = 1 / (MARKER_RATIO - 0.05);
const MAX_FACTOR = 3;

/**
 * One line of text that scrolls right-to-left past a fixed marker. Its speed starts at 60 WPM,
 * follows the user's rolling WPM, and is corrected by how far the caret is from the marker.
 */
@Component({
  selector: 'app-typing-ticker',
  templateUrl: './typing-ticker.html',
  styleUrl: './typing-ticker.scss',
})
export class TypingTicker {
  protected readonly engine = inject(TypingEngine);

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');
  private readonly measure = viewChild.required<ElementRef<HTMLElement>>('measure');

  /** Position of the text at the marker, in characters (fractional). */
  private scrollPos = 0;
  private targetWpm = START_WPM;
  private charWidth = 0;
  private viewportWidth = 0;
  private lastFrame: number | null = null;
  private rafId = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // A new passage or a retry puts the engine back to "not started": rewind the ticker.
    effect(() => {
      this.engine.text();
      if (!this.engine.started()) {
        this.scrollPos = 0;
        this.targetWpm = START_WPM;
        this.applyTransform();
      }
    });

    afterNextRender(() => {
      const resize = new ResizeObserver(() => this.measureLayout());
      resize.observe(this.viewport().nativeElement);
      this.measureLayout();

      const loop = (t: number) => {
        this.frame(t);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);

      destroyRef.onDestroy(() => {
        cancelAnimationFrame(this.rafId);
        resize.disconnect();
      });
    });
  }

  private measureLayout(): void {
    const sample = this.measure().nativeElement;
    this.charWidth = sample.getBoundingClientRect().width / (sample.textContent?.length || 1);
    this.viewportWidth = this.viewport().nativeElement.clientWidth;
    this.applyTransform();
  }

  private frame(t: number): void {
    // Cap dt so a hidden tab or a long frame doesn't make the text jump.
    const dt = this.lastFrame === null ? 0 : Math.min(0.1, (t - this.lastFrame) / 1000);
    this.lastFrame = t;

    if (!this.engine.started() || this.engine.finished() || this.viewportWidth === 0) return;

    const rolling = this.engine.rollingWpm(t);
    if (rolling !== null) {
      const goal = clamp(rolling, MIN_WPM, MAX_WPM);
      this.targetWpm += (goal - this.targetWpm) * (1 - Math.exp(-dt / EASE_SECONDS));
    }

    const gapPx = (this.engine.cursor() - this.scrollPos) * this.charWidth;
    const gain = gapPx >= 0 ? AHEAD_GAIN : BEHIND_GAIN;
    const factor = clamp(1 + (gain * gapPx) / this.viewportWidth, 0, MAX_FACTOR);

    const effectiveWpm = this.targetWpm * factor;
    const charsPerSecond = (effectiveWpm * CHARS_PER_WORD) / 60;
    this.scrollPos = Math.min(this.engine.text().length, this.scrollPos + charsPerSecond * dt);

    this.engine.scrollWpm.set(Math.round(effectiveWpm));
    this.applyTransform();
  }

  /** Moves the strip directly (no change detection) so position `scrollPos` sits under the marker. */
  private applyTransform(): void {
    const strip = this.strip?.()?.nativeElement;
    if (!strip) return;
    const x = this.viewportWidth * MARKER_RATIO - this.scrollPos * this.charWidth;
    strip.style.transform = `translate3d(${x}px, 0, 0)`;
  }
}
