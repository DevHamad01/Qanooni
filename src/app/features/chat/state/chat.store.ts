import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiError, Attachment, ChatMessage, ChatSession } from '../../../core/models/api.models';
import { ChatApiService } from '../../../core/services/chat-api.service';

/** Conversation state for the chat page (root-scoped so it survives navigation). */
@Injectable({ providedIn: 'root' })
export class ChatStore {
  private api = inject(ChatApiService);
  private abort: AbortController | null = null;

  readonly sessions = signal<ChatSession[]>([]);
  readonly sessionsLoading = signal(false);
  readonly sessionsError = signal<string | null>(null);
  readonly activeId = signal<string | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly loadingSession = signal(false);
  readonly streaming = signal(false);

  readonly isEmpty = computed(() => this.messages().length === 0 && !this.loadingSession());
  readonly activeSession = computed(() => this.sessions().find((s) => s.id === this.activeId()) ?? null);

  async loadSessions() {
    this.sessionsLoading.set(true);
    this.sessionsError.set(null);
    try {
      this.sessions.set(await this.api.listSessions());
    } catch (e) {
      this.sessionsError.set((e as ApiError).message);
    } finally {
      this.sessionsLoading.set(false);
    }
  }

  async openSession(id: string) {
    if (id === this.activeId() && this.messages().length) return;
    this.stop();
    this.activeId.set(id);
    this.messages.set([]);
    this.loadingSession.set(true);
    try {
      const detail = await this.api.getSession(id);
      if (this.activeId() === id) this.messages.set(withInterruptedTurn(detail.messages));
    } catch (e) {
      this.activeId.set(null);
      throw e;
    } finally {
      this.loadingSession.set(false);
    }
  }

  newChat() {
    this.stop();
    this.activeId.set(null);
    this.messages.set([]);
  }

  async deleteSession(id: string) {
    await this.api.deleteSession(id);
    this.sessions.update((list) => list.filter((s) => s.id !== id));
    if (this.activeId() === id) this.newChat();
  }

  async renameSession(id: string, title: string) {
    const updated = await this.api.renameSession(id, title);
    this.sessions.update((list) => list.map((s) => (s.id === id ? updated : s)));
  }

  stop() {
    this.abort?.abort();
    this.abort = null;
    if (this.streaming()) {
      this.patchLast((m) => ({ ...m, pending: false, status: undefined, content: m.content || '_Stopped._' }));
      this.streaming.set(false);
    }
  }

  /** Re-send the last user message after an error. */
  retry() {
    const msgs = this.messages();
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const idx = msgs.lastIndexOf(lastUser);
    this.messages.set(msgs.slice(0, idx));
    void this.send(lastUser.content, lastUser.attachments ?? []);
  }

  async send(text: string, attachments: Attachment[] = []) {
    const message = text.trim();
    if (!message || this.streaming()) return;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    this.streaming.set(true);
    this.messages.update((m) => [
      ...m,
      { role: 'user', content: message, attachments },
      { role: 'assistant', content: '', pending: true, status: 'Understanding your question', steps: [] },
    ]);

    try {
      for await (const evt of this.api.stream(
        { message, session_id: this.activeId(), doc_ids: attachments.map((a) => a.id) },
        signal,
      )) {
        switch (evt.event) {
          case 'session':
            this.activeId.set(evt.data.id);
            this.sessions.update((list) => [evt.data, ...list.filter((s) => s.id !== evt.data.id)]);
            break;
          case 'status':
            this.patchLast((m) => ({ ...m, status: evt.data.label, steps: [...(m.steps ?? []), evt.data.label] }));
            break;
          case 'token':
            this.patchLast((m) => ({ ...m, content: m.content + evt.data.text }));
            break;
          case 'done':
            this.patchLast((m) => ({
              ...m,
              id: evt.data.id,
              content: evt.data.content || m.content,
              sources: evt.data.sources ?? [],
              category: evt.data.category,
              suggested_specialization: evt.data.suggested_specialization,
              pending: false,
              status: undefined,
            }));
            this.bumpSession(evt.data.session_id);
            break;
          case 'error':
            this.fail(evt.data.code, evt.data.message);
            break;
        }
      }
    } catch (e) {
      const err = e as ApiError;
      this.fail(err.code ?? 'error', err.message);
    } finally {
      if (this.abort?.signal === signal) this.abort = null;
      this.patchLast((m) => (m.pending ? { ...m, pending: false, status: undefined } : m));
      this.streaming.set(false);
    }
  }

  private fail(code: string, message: string) {
    this.patchLast((m) => ({ ...m, pending: false, status: undefined, error: { code, message } }));
  }

  private bumpSession(id: string) {
    this.sessions.update((list) => {
      const s = list.find((x) => x.id === id);
      if (!s) return list;
      const updated = { ...s, updated_at: Date.now() / 1000, message_count: s.message_count + 2 };
      return [updated, ...list.filter((x) => x.id !== id)];
    });
  }

  private patchLast(fn: (m: ChatMessage) => ChatMessage) {
    this.messages.update((msgs) => {
      if (!msgs.length || msgs[msgs.length - 1].role !== 'assistant') return msgs;
      return [...msgs.slice(0, -1), fn(msgs[msgs.length - 1])];
    });
  }
}

/**
 * A thread that ends with an unanswered user message means the previous answer was interrupted
 * (tab closed / reload mid-stream). Show an explicit, retryable placeholder instead of a dangling question.
 */
function withInterruptedTurn(messages: ChatMessage[]): ChatMessage[] {
  if (!messages.length || messages[messages.length - 1].role !== 'user') return messages;
  return [
    ...messages,
    {
      role: 'assistant',
      content: '',
      error: { code: 'interrupted', message: 'This answer was interrupted before it finished. Try again.' },
    },
  ];
}
