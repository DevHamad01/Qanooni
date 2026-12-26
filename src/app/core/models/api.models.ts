// Contracts shared with the FastAPI backend (backend/app/api/routes/*).

export interface Source {
  index: number;
  id: string;
  kind: 'law' | 'user_doc';
  law_id?: string | null;
  title: string;
  short_title?: string | null;
  section: string;
  category?: string | null;
  snippet: string;
  score: number;
}

export interface Attachment {
  id: string;
  filename: string;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: Attachment[];
  sources?: Source[];
  category?: string | null;
  suggested_specialization?: string | null;
  /** client-side only */
  pending?: boolean;
  status?: string;
  steps?: string[];
  error?: { code: string; message: string } | null;
}

export interface ChatSession {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  message_count: number;
}

export interface ChatSessionDetail extends ChatSession {
  messages: ChatMessage[];
}

export type StreamEvent =
  | { event: 'session'; data: ChatSession }
  | { event: 'status'; data: { step: string; label: string } }
  | { event: 'retrieved'; data: { count: number } }
  | { event: 'token'; data: { text: string } }
  | { event: 'done'; data: ChatMessage & { session_id: string } }
  | { event: 'error'; data: { code: string; message: string } };

export interface UploadedDocument {
  id: string;
  filename: string;
  mime: string;
  chars: number;
  pages: number | null;
  preview: string;
  created_at: number;
  truncated?: boolean;
  analysis?: AnalysisResult | null;
}

export interface DocumentAnalysis {
  document_type: string;
  parties: string[];
  summary: string;
  key_points: string[];
  key_clauses: { title: string; explanation: string }[];
  important_dates: { date: string; description: string }[];
  red_flags: { issue: string; severity: 'high' | 'medium' | 'low'; explanation: string }[];
  your_rights: string[];
  your_obligations: string[];
  recommended_actions: string[];
  relevant_laws: { law: string; explanation: string }[];
  overall_risk: 'low' | 'medium' | 'high';
}

export interface AnalysisResult {
  analysis: DocumentAnalysis;
  sources: Source[];
  condensed: boolean;
}

export type ResponseLanguage = 'english' | 'urdu' | 'roman_urdu';

export interface LawSummary {
  id: string;
  title: string;
  short_title: string;
  category: string;
  year: number | null;
  jurisdiction: string;
  size: string;
  description: string;
  highlight: string;
  key_provisions: string[];
  source: string | null;
}

export interface LawDetail extends LawSummary {
  sections: { heading: string; content: string }[];
}

export interface Lawyer {
  id: string;
  name: string;
  initials: string;
  specializations: string[];
  city: string;
  experience_years: number;
  rating: number;
  reviews: number;
  languages: string[];
  bio: string;
  fee: string;
  available: boolean;
}

export interface HealthStatus {
  status: string;
  llm_configured: boolean;
  /** "provider:model" candidates per role, in failover order */
  llm: { main: string[]; fast: string[]; vision: string[] };
  index: { ready: boolean; chunks: number; laws: number };
  auth: { firebase: boolean; required: boolean };
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string = 'error',
    readonly status = 0,
  ) {
    super(message);
  }
}
