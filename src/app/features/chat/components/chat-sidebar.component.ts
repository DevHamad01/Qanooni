import { Component, inject, output } from '@angular/core';
import { LucideAngularModule, MessageSquare, Plus, Trash2 } from 'lucide-angular';
import { ChatStore } from '../state/chat.store';

@Component({
  selector: 'app-chat-sidebar',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="h-full flex flex-col">
      <div class="p-3">
        <button (click)="newChat.emit()"
          class="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4"></lucide-icon> New chat
        </button>
      </div>
      <p class="px-4 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recent conversations</p>
      <nav class="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5" aria-label="Chat history">
        @if (store.sessionsLoading() && !store.sessions().length) {
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-9 mx-1 rounded-lg bg-secondary/60 animate-pulse"></div>
          }
        } @else if (store.sessionsError()) {
          <p class="px-3 py-2 text-xs text-muted-foreground">Couldn't load history. {{ store.sessionsError() }}</p>
        } @else if (!store.sessions().length) {
          <p class="px-3 py-2 text-xs text-muted-foreground">No conversations yet. Ask your first question!</p>
        }
        @for (s of store.sessions(); track s.id) {
          <div class="group relative">
            <button (click)="select.emit(s.id)"
              class="w-full flex items-center gap-2.5 pl-3 pr-8 py-2 rounded-lg text-left text-sm transition-colors"
              [class]="store.activeId() === s.id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'"
              [attr.aria-current]="store.activeId() === s.id ? 'page' : null">
              <lucide-icon [img]="MessageIcon" class="w-3.5 h-3.5 shrink-0 opacity-60"></lucide-icon>
              <span class="truncate flex-1">{{ s.title }}</span>
            </button>
            <span class="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/60 group-hover:hidden">{{ ago(s.updated_at) }}</span>
            <button (click)="remove.emit(s.id)"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-destructive hover:bg-background transition-all"
              [attr.aria-label]="'Delete conversation ' + s.title">
              <lucide-icon [img]="TrashIcon" class="w-3.5 h-3.5"></lucide-icon>
            </button>
          </div>
        }
      </nav>
    </div>
  `,
})
export class ChatSidebarComponent {
  readonly store = inject(ChatStore);
  readonly newChat = output<void>();
  readonly select = output<string>();
  readonly remove = output<string>();

  readonly PlusIcon = Plus;
  readonly MessageIcon = MessageSquare;
  readonly TrashIcon = Trash2;

  ago(ts: number): string {
    const s = Math.max(0, Date.now() / 1000 - ts);
    if (s < 60) return 'now';
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}d`;
  }
}
