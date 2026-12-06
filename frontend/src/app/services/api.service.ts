import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Passage {
  id: number;
  content: string;
}

export interface TypingResult {
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  charsTyped: number;
  errors: number;
  passageId: number;
}

export interface SavedResult extends TypingResult {
  timestamp: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getRandomText(): Observable<Passage> {
    return this.http.get<Passage>('/api/texts/random');
  }

  saveResult(result: TypingResult): Observable<SavedResult> {
    return this.http.post<SavedResult>('/api/results', result);
  }

  getResults(): Observable<SavedResult[]> {
    return this.http.get<SavedResult[]>('/api/results');
  }
}
