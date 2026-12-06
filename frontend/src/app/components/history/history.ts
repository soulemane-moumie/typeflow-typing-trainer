import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { SavedResult } from '../../services/api.service';

@Component({
  selector: 'app-history',
  imports: [DecimalPipe],
  template: `
    <h3>Recent results</h3>
    @if (recent().length === 0) {
      <p class="empty">No results yet. Finish a passage to see it here.</p>
    } @else {
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>WPM</th>
            <th>Accuracy</th>
            <th>Time</th>
            <th>Errors</th>
          </tr>
        </thead>
        <tbody>
          @for (r of recent(); track $index) {
            <tr>
              <td>{{ r.timestamp.replace('T', ' ') }}</td>
              <td class="accent">{{ r.wpm | number: '1.0-1' }}</td>
              <td>{{ r.accuracy | number: '1.0-1' }}%</td>
              <td>{{ r.durationSeconds | number: '1.0-1' }}s</td>
              <td>{{ r.errors }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    h3 {
      margin: 0 0 0.75rem;
      font-weight: 500;
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
    .empty {
      color: var(--muted);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-family: var(--mono);
      font-size: 0.9rem;
    }
    th {
      text-align: left;
      font-weight: 500;
      color: var(--muted);
      border-bottom: 1px solid var(--border);
      padding: 0.4rem 0.5rem;
    }
    td {
      padding: 0.4rem 0.5rem;
      border-bottom: 1px solid var(--border);
    }
    .accent {
      color: var(--accent-glow);
    }
  `,
})
export class History {
  readonly results = input.required<SavedResult[]>();
  protected readonly recent = computed(() => this.results().slice(0, 10));
}
