import { Component, Input, HostBinding } from '@angular/core';
import { cn } from '../../utils/tailwind';

@Component({
  selector: 'ui-progress, div[ui-progress]',
  standalone: true,
  template: `
    <div
      class="h-full w-full flex-1 bg-primary transition-all"
      [style.transform]="'translateX(-' + (100 - (value || 0)) + '%)'"
    ></div>
  `,
})
export class ProgressComponent {
  @Input() value: number = 0;
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn(
      "relative h-2 w-full overflow-hidden rounded-full bg-primary/20 block",
      this.class
    );
  }
}
