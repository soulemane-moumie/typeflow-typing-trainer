import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TypingEngine } from '../../services/typing-engine.service';

@Component({
  selector: 'app-live-stats',
  imports: [DecimalPipe],
  template: `
    <div class="stat">
      <span class="value">{{ engine.wpm() | number: '1.0-0' }}</span>
      <span class="label">WPM</span>
    </div>
    <div class="stat">
      <span class="value">{{ engine.accuracy() | number: '1.0-0' }}%</span>
      <span class="label">Accuracy</span>
    </div>
    <div class="stat">
      <span class="value">{{ engine.scrollWpm() }}</span>
      <span class="label">Scroll speed (WPM)</span>
    </div>
    <div class="stat">
      <span class="value">{{ engine.elapsedMs() / 1000 | number: '1.0-0' }}s</span>
      <span class="label">Time</span>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
    }
    .stat {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0.75rem;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .value {
      font-family: var(--mono);
      font-size: 1.6rem;
      color: var(--accent-glow);
    }
    .label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
  `,
})
export class LiveStats {
  protected readonly engine = inject(TypingEngine);
}
