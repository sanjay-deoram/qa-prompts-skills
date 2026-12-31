import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Draft {
  id: string;
  quantity: number;
  version: number;
}

@Injectable({ providedIn: 'root' })
export class DraftClient {
  private readonly http = inject(HttpClient);

  read(id: string): Promise<Draft> {
    return firstValueFrom(this.http.get<Draft>(`/api/drafts/${id}`));
  }

  create(quantity: number): Promise<Draft> {
    return firstValueFrom(this.http.post<Draft>('/api/drafts', { quantity }));
  }

  save({ id, version }: Draft, quantity: number): Promise<Draft> {
    return firstValueFrom(this.http.put<Draft>(`/api/drafts/${id}`, { quantity, version }));
  }
}
