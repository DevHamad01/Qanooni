import { Component, Input, HostBinding, InjectionToken, inject, signal, WritableSignal, AfterContentInit, HostListener } from '@angular/core';
import { cn } from '../../utils/tailwind';

export const TABS_STATE = new InjectionToken<WritableSignal<string>>('TabsState');

@Component({
  selector: 'ui-tabs, div[ui-tabs]',
  standalone: true,
  template: `<ng-content></ng-content>`,
  providers: [
    {
      provide: TABS_STATE,
      useFactory: () => signal<string>(''),
    }
  ]
})
export class TabsComponent implements AfterContentInit {
  @Input() defaultValue: string = '';
  @Input() class: string = '';
  
  private state = inject(TABS_STATE);

  @HostBinding('class') get hostClass() {
    return cn(this.class);
  }

  ngAfterContentInit() {
    if (this.defaultValue) {
      this.state.set(this.defaultValue);
    }
  }
}

@Component({
  selector: 'ui-tabs-list, div[ui-tabs-list]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class TabsListComponent {
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn(
      "inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
      this.class
    );
  }
}

@Component({
  selector: 'ui-tabs-trigger, button[ui-tabs-trigger]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class TabsTriggerComponent {
  @Input() value: string = '';
  @Input() class: string = '';
  
  private state = inject(TABS_STATE);

  @HostBinding('class') get hostClass() {
    return cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
      this.isActive ? "bg-background text-foreground shadow" : "",
      this.class
    );
  }

  @HostBinding('attr.data-state') get dataState() {
    return this.isActive ? 'active' : 'inactive';
  }

  get isActive() {
    return this.state() === this.value;
  }

  @HostListener('click')
  onClick() {
    this.state.set(this.value);
  }
}

@Component({
  selector: 'ui-tabs-content, div[ui-tabs-content]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class TabsContentComponent {
  @Input() value: string = '';
  @Input() class: string = '';
  
  private state = inject(TABS_STATE);

  @HostBinding('class') get hostClass() {
    return cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      this.class,
      this.isActive ? "" : "hidden"
    );
  }

  @HostBinding('attr.data-state') get dataState() {
    return this.isActive ? 'active' : 'inactive';
  }

  get isActive() {
    return this.state() === this.value;
  }
}
