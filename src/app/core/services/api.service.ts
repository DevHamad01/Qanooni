import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, firstValueFrom, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError } from '../models/api.models';

/** Thin HttpClient wrapper that normalises backend errors ({error: {code, message}}) into ApiError. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  readonly baseUrl = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string | number | undefined | null>): Promise<T> {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
    return this.run(this.http.get<T>(this.url(path), { params: clean }));
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.run(this.http.post<T>(this.url(path), body ?? {}));
  }

  patch<T>(path: string, body: unknown): Promise<T> {
    return this.run(this.http.patch<T>(this.url(path), body));
  }

  delete<T = void>(path: string): Promise<T> {
    return this.run(this.http.delete<T>(this.url(path)));
  }

  url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  private run<T>(obs: Observable<T>): Promise<T> {
    return firstValueFrom(obs.pipe(catchError((e: HttpErrorResponse) => throwError(() => toApiError(e)))));
  }
}

export function toApiError(e: HttpErrorResponse | unknown): ApiError {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return new ApiError('Cannot reach the Qanoon AI server. Please check that the backend is running.', 'network', 0);
    }
    const err = (e.error as { error?: { code?: string; message?: string } })?.error;
    if (err?.message) return new ApiError(err.message, err.code ?? 'error', e.status);
    if (e.status === 413) return new ApiError('The file is too large.', 'too_large', 413);
    return new ApiError(`Request failed (${e.status}). Please try again.`, 'http_error', e.status);
  }
  return e instanceof ApiError ? e : new ApiError((e as Error)?.message ?? 'Unexpected error');
}
