import { Injectable, signal } from '@angular/core';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  readonly sessions = signal<ChatSession[]>([]);
  readonly activeSession = signal<ChatSession | null>(null);
  readonly isLoading = signal(false);

  createSession(title: string = 'New Chat'): ChatSession {
    const session: ChatSession = {
      id: crypto.randomUUID(),
      title,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.sessions.update((s) => [session, ...s]);
    this.activeSession.set(session);
    return session;
  }

  addMessage(sessionId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>): void {
    const newMessage: ChatMessage = {
      ...message,
      id: crypto.randomUUID(),
      timestamp: new Date(),
    };

    this.sessions.update((sessions) =>
      sessions.map((s) =>
        s.id === sessionId
          ? { ...s, messages: [...s.messages, newMessage], updatedAt: new Date() }
          : s,
      ),
    );

    const active = this.activeSession();
    if (active?.id === sessionId) {
      this.activeSession.set({
        ...active,
        messages: [...active.messages, newMessage],
        updatedAt: new Date(),
      });
    }
  }

  deleteSession(sessionId: string): void {
    this.sessions.update((s) => s.filter((session) => session.id !== sessionId));
    if (this.activeSession()?.id === sessionId) {
      this.activeSession.set(null);
    }
  }
}
