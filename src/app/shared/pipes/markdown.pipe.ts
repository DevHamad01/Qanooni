import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/** Renders model markdown safely: marked -> DOMPurify, then turns [n] citations into superscripts. */
export function renderMarkdown(text: string, withCitations = true): string {
  const raw = marked.parse(text ?? '', { async: false }) as string;
  let html = DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
  if (withCitations) {
    // only touch text nodes (not inside tags): [1], [2][3]
    html = html.replace(/[\[【［]\s*(\d{1,2})\s*[\]】］](?![^<]*>)/g, '<sup class="cite" data-cite="$1" title="Source $1">$1</sup>');
  }
  // open links in a new tab
  return html.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ');
}

@Pipe({ name: 'markdown', standalone: true })
export class MarkdownPipe implements PipeTransform {
  private sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined, citations = true): SafeHtml {
    // Safe: the HTML has already been sanitised by DOMPurify above.
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(value ?? '', citations));
  }
}
