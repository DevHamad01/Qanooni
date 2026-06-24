import { Component, Input, HostBinding } from '@angular/core';
import { cn } from '../../utils/tailwind';

@Component({
  selector: 'ui-separator, div[ui-separator]',
  standalone: true,
  template: ``,
})
export class SeparatorComponent {
  @Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn(
      "shrink-0 bg-border",
      this.orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
      this.class
    );
  }
}
