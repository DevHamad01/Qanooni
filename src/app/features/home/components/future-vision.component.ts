import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Workflow, Users, FileStack, Globe } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-vision-card',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div
      appInView
      (inView)="isVisible = $event"
      [rootMargin]="'-50px'"
      class="text-center p-6 rounded-2xl border border-border/50 bg-card/50 hover:border-border hover:shadow-lg transition-all duration-300"
    >
      @if (isVisible) {
        <div [@fadeUp]="{ value: true, params: { delay: index * 100 } }">
          <div class="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center mx-auto mb-4">
            <lucide-icon [img]="item.icon" class="w-5 h-5 text-foreground/60"></lucide-icon>
          </div>
          <h3 class="text-sm font-semibold mb-2">{{item.title}}</h3>
          <p class="text-xs text-muted-foreground leading-relaxed">{{item.desc}}</p>
        </div>
      }
    </div>
  `
})
export class VisionCardComponent {
  @Input() item: any;
  @Input() index: number = 0;
  isVisible = false;
}

@Component({
  selector: 'app-future-vision-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, VisionCardComponent, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6">
      <div class="max-w-7xl mx-auto">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">Future Vision</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                This Is Just
                <br />the Beginning.
              </h2>
              <p class="text-muted-foreground max-w-xl mx-auto text-lg">
                We're building the future of legal accessibility in Pakistan.
              </p>
            </div>
          }
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          @for (item of visions; track item.title; let i = $index) {
            <app-vision-card [item]="item" [index]="i"></app-vision-card>
          }
        </div>
      </div>
    </section>
  `
})
export class FutureVisionSectionComponent {
  isHeaderVisible = false;

  visions = [
    { icon: Workflow, title: "AI-Assisted Legal Workflows", desc: "Automated legal processes from filing to resolution." },
    { icon: Users, title: "Lawyer Collaboration", desc: "Connect directly with verified lawyers when you need human expertise." },
    { icon: FileStack, title: "Document Intelligence", desc: "AI that reads, analyzes, and summarizes any legal document." },
    { icon: Globe, title: "Legal Accessibility for All", desc: "Making legal knowledge a basic right for every Pakistani citizen." },
  ];
}
