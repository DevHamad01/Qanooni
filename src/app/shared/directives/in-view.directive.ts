import { Directive, ElementRef, EventEmitter, OnInit, OnDestroy, Output, Input } from '@angular/core';

@Directive({
  selector: '[appInView]',
  standalone: true
})
export class InViewDirective implements OnInit, OnDestroy {
  @Output() inView = new EventEmitter<boolean>();
  @Input() once: boolean = true;
  @Input() rootMargin: string = '0px';
  @Input() threshold: number | number[] = 0;

  private observer: IntersectionObserver | null = null;
  private hasTriggered = false;

  constructor(private el: ElementRef) {}

  ngOnInit() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (this.once && this.hasTriggered) return;
          this.hasTriggered = true;
          this.inView.emit(true);
          if (this.once && this.observer) {
            this.observer.disconnect();
          }
        } else if (!this.once) {
          this.inView.emit(false);
        }
      });
    }, {
      rootMargin: this.rootMargin,
      threshold: this.threshold
    });

    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
