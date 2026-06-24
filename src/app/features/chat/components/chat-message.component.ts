import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Scale, User } from 'lucide-angular';

@Component({
  selector: 'app-chat-message',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="flex gap-3" [class.justify-end]="message.role === 'user'">
      @if (message.role !== 'user') {
        <div class="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center shrink-0 mt-1">
          <lucide-icon [img]="ScaleIcon" class="w-3 h-3 text-background"></lucide-icon>
        </div>
      }
      <div
        class="max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3"
        [ngClass]="message.role === 'user' ? 'bg-foreground text-background' : 'bg-secondary/60 border border-border/50'"
      >
        @if (message.role === 'user') {
          <p class="text-sm leading-relaxed">{{ message.content }}</p>
        } @else {
          <div class="text-sm leading-relaxed prose prose-sm prose-neutral max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0" [innerHTML]="renderMarkdown(message.content)"></div>
        }
      </div>
      @if (message.role === 'user') {
        <div class="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center shrink-0 mt-1">
          <lucide-icon [img]="UserIcon" class="w-3 h-3 text-foreground/60"></lucide-icon>
        </div>
      }
    </div>
  `
})
export class ChatMessageComponent {
  @Input() message: { role: string; content: string } = { role: '', content: '' };
  readonly ScaleIcon = Scale;
  readonly UserIcon = User;

  renderMarkdown(content: string): string {
    // Simple markdown rendering without external dependency
    let html = content;
    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
    // Headers
    html = html.replace(/^### (.*$)/gm, '<h3 class="text-sm font-semibold my-1">$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2 class="text-sm font-semibold my-2">$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1 class="text-base font-semibold my-2">$1</h1>');
    // Ordered lists
    html = html.replace(/^\d+\. (.*)$/gm, '<li class="my-0.5 ml-4 list-decimal">$1</li>');
    // Unordered lists
    html = html.replace(/^[•\-\*] (.*)$/gm, '<li class="my-0.5 ml-4 list-disc">$1</li>');
    // Wrap consecutive li elements
    html = html.replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, '<ul class="my-1">$1</ul>');
    // Paragraphs (lines not starting with < )
    html = html.replace(/^(?!<)(.*\S.*)$/gm, '<p class="mb-2 last:mb-0">$1</p>');
    // Clean up double-wrapped
    html = html.replace(/<p class="mb-2 last:mb-0"><(h[1-3]|ul|ol|li)/g, '<$1');
    return html;
  }
}
