import { Injectable, signal } from '@angular/core';

export interface LegalDocument {
  id: string;
  title: string;
  type: 'contract' | 'petition' | 'affidavit' | 'notice' | 'brief' | 'other';
  content: string;
  status: 'draft' | 'review' | 'approved' | 'filed';
  createdAt: Date;
  updatedAt: Date;
  caseId?: string;
  tags: string[];
}

@Injectable({
  providedIn: 'root',
})
export class DocumentService {
  readonly documents = signal<LegalDocument[]>([]);
  readonly isLoading = signal(false);

  addDocument(doc: Omit<LegalDocument, 'id' | 'createdAt' | 'updatedAt'>): LegalDocument {
    const newDoc: LegalDocument = {
      ...doc,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.documents.update((docs) => [newDoc, ...docs]);
    return newDoc;
  }

  updateDocument(id: string, updates: Partial<LegalDocument>): void {
    this.documents.update((docs) =>
      docs.map((d) => (d.id === id ? { ...d, ...updates, updatedAt: new Date() } : d)),
    );
  }

  deleteDocument(id: string): void {
    this.documents.update((docs) => docs.filter((d) => d.id !== id));
  }

  getByCase(caseId: string): LegalDocument[] {
    return this.documents().filter((d) => d.caseId === caseId);
  }

  getByStatus(status: LegalDocument['status']): LegalDocument[] {
    return this.documents().filter((d) => d.status === status);
  }
}
