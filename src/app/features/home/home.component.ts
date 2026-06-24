import { Component } from '@angular/core';
import { HeroSectionComponent } from './components/hero-section.component';
import { ProblemSectionComponent } from './components/problem-section.component';
import { SolutionSectionComponent } from './components/solution-section.component';
import { FeaturesSectionComponent } from './components/features-section.component';
import { DemoConversationComponent } from './components/demo-conversation.component';
import { TrustSectionComponent } from './components/trust-section.component';
import { VoiceShowcaseComponent } from './components/voice-showcase.component';
import { FutureVisionSectionComponent } from './components/future-vision.component';
import { FAQSectionComponent } from './components/faq-section.component';
import { CTASectionComponent } from './components/cta-section.component';

@Component({
  selector: 'app-home',
  standalone: true,
  host: { class: 'contents' },
  imports: [
    HeroSectionComponent,
    ProblemSectionComponent,
    SolutionSectionComponent,
    FeaturesSectionComponent,
    DemoConversationComponent,
    TrustSectionComponent,
    VoiceShowcaseComponent,
    FutureVisionSectionComponent,
    FAQSectionComponent,
    CTASectionComponent,
  ],
  template: `
    <div class="min-h-screen bg-background">
      <app-hero-section></app-hero-section>
      <app-problem-section></app-problem-section>
      <app-solution-section></app-solution-section>
      <app-features-section></app-features-section>
      <app-demo-conversation></app-demo-conversation>
      <app-trust-section></app-trust-section>
      <app-voice-showcase></app-voice-showcase>
      <app-future-vision-section></app-future-vision-section>
      <app-faq-section></app-faq-section>
      <app-cta-section></app-cta-section>
    </div>
  `,
})
export class HomeComponent {}
