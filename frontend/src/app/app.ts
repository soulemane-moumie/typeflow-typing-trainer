import { Component, DestroyRef, inject, signal } from '@angular/core';
import { History } from './components/history/history';
import { LiveStats } from './components/live-stats/live-stats';
import { ResultsPanel, SaveState } from './components/results-panel/results-panel';
import { TypingTicker } from './components/typing-ticker/typing-ticker';
import { ApiService, SavedResult, TypingResult } from './services/api.service';
import { TypingEngine } from './services/typing-engine.service';

@Component({
  selector: 'app-root',
  imports: [TypingTicker, LiveStats, ResultsPanel, History],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class App {
  private readonly api = inject(ApiService);
  protected readonly engine = inject(TypingEngine);

  protected readonly loadError = signal(false);
  protected readonly result = signal<TypingResult | null>(null);
  protected readonly saveState = signal<SaveState>('saving');
  protected readonly history = signal<SavedResult[]>([]);

  constructor() {
    // Keeps the live elapsed time and WPM moving while the user pauses.
    const timer = setInterval(() => {
      if (this.engine.started() && !this.engine.finished()) this.engine.tick();
    }, 200);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    this.nextPassage();
    this.loadHistory();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    if (event.key === 'Tab') {
      event.preventDefault();
      return;
    }

    if (this.engine.finished()) {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.nextPassage();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        this.retry();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.retry();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.engine.backspace();
    } else if (event.key.length === 1) {
      event.preventDefault();
      this.engine.type(event.key);
      if (this.engine.finished()) this.onFinished();
    }
  }

  protected nextPassage(): void {
    this.result.set(null);
    this.api.getRandomText().subscribe({
      next: (passage) => {
        this.loadError.set(false);
        this.engine.load(passage);
      },
      error: () => this.loadError.set(true),
    });
  }

  protected retry(): void {
    this.result.set(null);
    this.engine.reset();
  }

  private onFinished(): void {
    const result = this.engine.result();
    this.result.set(result);
    this.saveState.set('saving');
    this.api.saveResult(result).subscribe({
      next: () => {
        this.saveState.set('saved');
        this.loadHistory();
      },
      error: () => this.saveState.set('error'),
    });
  }

  private loadHistory(): void {
    this.api.getResults().subscribe({
      next: (results) => this.history.set(results),
      error: () => this.history.set([]),
    });
  }
}
