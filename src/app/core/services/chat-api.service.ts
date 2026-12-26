import { Injectable, inject } from '@angular/core';
import { ApiError, ChatSession, ChatSessionDetail, StreamEvent } from '../models/api.models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

export interface ChatRequest {
  message: string;
  session_id?: string | null;
  doc_ids?: string[];
}

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  listSessions() {
    return this.api.get<ChatSession[]>('/chat/sessions');
  }

  getSession(id: string) {
    return this.api.get<ChatSessionDetail>(`/chat/sessions/${id}`);
  }

  renameSession(id: string, title: string) {
    return this.api.patch<ChatSession>(`/chat/sessions/${id}`, { title });
  }

  deleteSession(id: string) {
    return this.api.delete(`/chat/sessions/${id}`);
  }

  /**
   * Streams a chat turn over Server-Sent Events. Uses fetch (not EventSource) so we can POST a body,
   * send auth headers and cancel with an AbortSignal.
   */
  async *stream(req: ChatRequest, signal: AbortSignal): AsyncGenerator<StreamEvent> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'X-Guest-Id': this.auth.guestId,
    };
    const token = await this.auth.getIdToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let response: Response;
    try {
      response = await fetch(this.api.url('/chat/stream'), {
        method: 'POST',
        headers,
        body: JSON.stringify(req),
        signal,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      throw new ApiError('Cannot reach the Qanoon AI server. Please check that the backend is running.', 'network');
    }
    if (!response.ok || !response.body) {
      let message = `Request failed (${response.status}).`;
      let code = 'http_error';
      try {
        const body = await response.json();
        message = body?.error?.message ?? message;
        code = body?.error?.code ?? code;
      } catch {
        /* non-JSON error body */
      }
      throw new ApiError(message, code, response.status);
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          const evt = parseFrame(frame);
          if (evt) yield evt;
        }
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      throw new ApiError('The connection was interrupted. Please try again.', 'stream_interrupted');
    } finally {
      reader.releaseLock();
    }
  }
}

function parseFrame(frame: string): StreamEvent | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of frame.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue; // comments / keep-alive pings
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
  }
  if (!data.length) return null;
  try {
    return { event, data: JSON.parse(data.join('\n')) } as StreamEvent;
  } catch {
    return null;
  }
}
