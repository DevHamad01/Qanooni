import { Component, Input, HostBinding } from '@angular/core';
import { cn } from '../../utils/tailwind';

@Component({
  selector: 'ui-card, div[ui-card]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("rounded-xl border bg-card text-card-foreground shadow", this.class);
  }
}

@Component({
  selector: 'ui-card-header, div[ui-card-header]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardHeaderComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("flex flex-col space-y-1.5 p-6", this.class);
  }
}

@Component({
  selector: 'ui-card-title, h3[ui-card-title], div[ui-card-title]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardTitleComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("font-semibold leading-none tracking-tight", this.class);
  }
}

@Component({
  selector: 'ui-card-description, p[ui-card-description], div[ui-card-description]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardDescriptionComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("text-sm text-muted-foreground", this.class);
  }
}

@Component({
  selector: 'ui-card-content, div[ui-card-content]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardContentComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("p-6 pt-0", this.class);
  }
}

@Component({
  selector: 'ui-card-footer, div[ui-card-footer]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class CardFooterComponent {
  @Input() class: string = '';
  @HostBinding('class') get hostClass() {
    return cn("flex items-center p-6 pt-0", this.class);
  }
}
