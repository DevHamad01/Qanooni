import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { AnalysisResult, ResponseLanguage, UploadedDocument } from '../models/api.models';
import { ApiService, toApiError } from './api.service';

export const ACCEPTED_FILE_TYPES = '.pdf,.docx,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.webp';
export const MAX_UPLOAD_MB = 10;

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private api = inject(ApiService);
  private http = inject(HttpClient);

  validate(file: File): string | null {
    const ext = '.' + (file.name.split('.').pop() ?? '').toLowerCase();
    if (!ACCEPTED_FILE_TYPES.split(',').includes(ext)) {
      return 'Unsupported file type. Use PDF, Word (DOCX), TXT, CSV, Excel (XLSX) or an image (JPG/PNG/WEBP).';
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `File is larger than ${MAX_UPLOAD_MB} MB.`;
    if (file.size === 0) return 'The file is empty.';
    return null;
  }

  upload(file: File): Promise<UploadedDocument> {
    const form = new FormData();
    form.append('file', file, file.name);
    return firstValueFrom(
      this.http.post<UploadedDocument>(this.api.url('/documents'), form).pipe(catchError((e) => throwError(() => toApiError(e)))),
    );
  }

  get(id: string) {
    return this.api.get<UploadedDocument>(`/documents/${id}`);
  }

  analyze(id: string, language: ResponseLanguage) {
    return this.api.post<AnalysisResult & { document: UploadedDocument }>(`/documents/${id}/analyze`, { language });
  }

  analyzeText(text: string, language: ResponseLanguage) {
    return this.api.post<AnalysisResult>('/documents/analyze-text', { text, language });
  }

  delete(id: string) {
    return this.api.delete(`/documents/${id}`);
  }
}
