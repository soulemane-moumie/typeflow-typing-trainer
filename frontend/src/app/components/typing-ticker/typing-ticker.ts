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

/** Where the reading marker sits, as a fraction of the viewport width (centre). */
const MARKER_RATIO = 0.5;
const MIN_WPM = 15;
const MAX_WPM = 200;
/** Time constant (s) for easing the scroll speed toward the user's rolling WPM. */
const EASE_SECONDS = 1.0;
/**
 * The text aims for this fraction of the user's rolling WPM, so at a steady pace the caret
 * settles a couple of characters ahead of the marker instead of constantly chasing it.
 */
const PACE_RATIO = 0.9;
/** When the caret is this many characters behind the marker, the text stops completely. */
const BEHIND_STOP_CHARS = 10;
/** When the caret is this many characters ahead of the marker, the text moves at double speed. */
const AHEAD_DOUBLE_CHARS = 20;
const MAX_FACTOR = 3;

/**
 * One line of text that scrolls right-to-left past a fixed centre marker. Its speed starts at
 * 60 WPM, follows the user's rolling WPM, and is corrected by how far the caret is from the marker.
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
      const goal = clamp(rolling * PACE_RATIO, MIN_WPM, MAX_WPM);
      this.targetWpm += (goal - this.targetWpm) * (1 - Math.exp(-dt / EASE_SECONDS));
    }

    // Catch-up in characters, so it feels the same on any screen width:
    // behind → slow down, reaching a stop at BEHIND_STOP_CHARS; ahead → gently speed up.
    const gapChars = this.engine.cursor() - this.scrollPos;
    const factor =
      gapChars >= 0
        ? Math.min(MAX_FACTOR, 1 + gapChars / AHEAD_DOUBLE_CHARS)
        : Math.max(0, 1 + gapChars / BEHIND_STOP_CHARS);

    const effectiveWpm = this.targetWpm * factor;
    const charsPerSecond = (effectiveWpm * CHARS_PER_WORD) / 60;
    this.scrollPos = Math.min(this.engine.text().length, this.scrollPos + charsPerSecond * dt);

    this.engine.scrollWpm.set(Math.round(effectiveWpm));
    this.applyTransform();
  }

  /** Moves the strip directly (no change detection) so character `scrollPos` is centred on the marker. */
  private applyTransform(): void {
    const strip = this.strip?.()?.nativeElement;
    if (!strip) return;
    const x = this.viewportWidth * MARKER_RATIO - (this.scrollPos + 0.5) * this.charWidth;
    strip.style.transform = `translate3d(${x}px, 0, 0)`;
  }
}
