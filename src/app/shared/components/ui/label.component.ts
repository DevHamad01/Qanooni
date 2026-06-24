import { Component, Input, HostBinding } from '@angular/core';
import { cn } from '../../utils/tailwind';

@Component({
  selector: 'ui-label, label[ui-label]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class LabelComponent {
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn(
      "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
      this.class
    );
  }
}
