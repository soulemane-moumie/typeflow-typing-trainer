import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { TypingResult } from '../../services/api.service';

export type SaveState = 'saving' | 'saved' | 'error';

@Component({
  selector: 'app-results-panel',
  imports: [DecimalPipe],
  template: `
    <h2>Passage complete</h2>
    <div class="big">
      <div class="card">
        <span class="value">{{ result().wpm | number: '1.0-1' }}</span>
        <span class="label">WPM</span>
      </div>
      <div class="card">
        <span class="value">{{ result().accuracy | number: '1.0-1' }}%</span>
        <span class="label">Accuracy</span>
      </div>
    </div>
    <div class="small">
      <span><b>{{ result().durationSeconds | number: '1.0-1' }}s</b> time</span>
      <span><b>{{ result().charsTyped }}</b> keystrokes</span>
      <span><b>{{ result().errors }}</b> errors</span>
    </div>
    <p class="save" [class.error]="saveState() === 'error'">
      @switch (saveState()) {
        @case ('saving') { Saving… }
        @case ('saved') { Saved to typing-results.txt ✓ }
        @case ('error') { Could not save the result. Is the backend running? }
      }
    </p>
    <div class="actions">
      <button class="primary" (click)="next.emit()">Next passage <kbd>Enter</kbd></button>
      <button (click)="retry.emit()">Retry <kbd>Esc</kbd></button>
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding: 2rem;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--accent);
      box-shadow: 0 0 40px rgba(59, 130, 246, 0.18);
      text-align: center;
    }
    h2 {
      margin: 0 0 1.5rem;
      font-weight: 500;
      color: var(--text-bright);
    }
    .big {
      display: flex;
      justify-content: center;
      gap: 1.5rem;
    }
    .card {
      display: flex;
      flex-direction: column;
      min-width: 10rem;
      padding: 1rem 1.5rem;
      border-radius: 12px;
      background: var(--bg);
    }
    .value {
      font-family: var(--mono);
      font-size: 3rem;
      color: var(--accent-glow);
    }
    .label {
      text-transform: uppercase;
      letter-spacing: 0.1em;
      font-size: 0.8rem;
      color: var(--muted);
    }
    .small {
      display: flex;
      justify-content: center;
      gap: 2rem;
      margin-top: 1.25rem;
      color: var(--muted);
      b {
        color: var(--text-bright);
        font-family: var(--mono);
      }
    }
    .save {
      margin: 1.25rem 0;
      color: var(--accent-glow);
      &.error {
        color: var(--error);
      }
    }
    .actions {
      display: flex;
      justify-content: center;
      gap: 1rem;
    }
  `,
})
export class ResultsPanel {
  readonly result = input.required<TypingResult>();
  readonly saveState = input.required<SaveState>();
  readonly next = output<void>();
  readonly retry = output<void>();
}
