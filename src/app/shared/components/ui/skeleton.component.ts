import { Component, Input, HostBinding } from '@angular/core';
import { cn } from '../../utils/tailwind';

@Component({
  selector: 'ui-skeleton, div[ui-skeleton]',
  standalone: true,
  template: ``,
})
export class SkeletonComponent {
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn("animate-pulse rounded-md bg-primary/10", this.class);
  }
}
