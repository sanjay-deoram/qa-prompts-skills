import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface User {
  user: string;
  role: 'editor' | 'reader';
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly current = signal<User | null>(null);
  readonly canEdit = computed(() => this.current()?.role === 'editor');

  async signIn(user: string, password: string): Promise<void> {
    this.current.set(await firstValueFrom(this.http.post<User>('/api/session', { user, password })));
  }

  /** The cookie outlives a reload and this object doesn't, so ask the server. */
  async isSignedIn(): Promise<boolean> {
    if (this.current()) return true;
    try {
      this.current.set(await firstValueFrom(this.http.get<User>('/api/session')));
      return true;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) return false;
      throw error;
    }
  }
}
