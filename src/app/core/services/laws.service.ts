import { Injectable, inject } from '@angular/core';
import { HealthStatus, LawDetail, LawSummary, Lawyer, Source } from '../models/api.models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class LawsService {
  private api = inject(ApiService);
  private lawsCache: Promise<{ categories: string[]; laws: LawSummary[] }> | null = null;

  listLaws() {
    this.lawsCache ??= this.api.get<{ categories: string[]; laws: LawSummary[] }>('/laws').catch((e) => {
      this.lawsCache = null;
      throw e;
    });
    return this.lawsCache;
  }

  getLaw(id: string) {
    return this.api.get<LawDetail>(`/laws/${id}`);
  }

  search(q: string, category?: string | null) {
    return this.api.get<{ query: string; results: Source[] }>('/laws/search', { q, category, k: 6 });
  }

  lawyers(filters: { q?: string; city?: string | null; specialization?: string | null }) {
    return this.api.get<{ cities: string[]; specializations: string[]; lawyers: Lawyer[] }>('/lawyers', filters);
  }

  health() {
    return this.api.get<HealthStatus>('/health');
  }
}
