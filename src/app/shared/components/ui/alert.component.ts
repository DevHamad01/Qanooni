import { Component, Input, HostBinding } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/tailwind';

const alertVariants = cva(
  "relative w-full rounded-lg border px-4 py-3 text-sm [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground [&>svg~*]:pl-7",
  {
    variants: {
      variant: {
        default: "bg-background text-foreground",
        destructive:
          "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export type AlertVariant = VariantProps<typeof alertVariants>['variant'];

@Component({
  selector: 'ui-alert, div[ui-alert]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class AlertComponent {
  @Input() variant: AlertVariant = 'default';
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn(alertVariants({ variant: this.variant }), this.class);
  }
  
  @HostBinding('attr.role') role = 'alert';
}

@Component({
  selector: 'ui-alert-title, h5[ui-alert-title]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class AlertTitleComponent {
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn("mb-1 font-medium leading-none tracking-tight", this.class);
  }
}

@Component({
  selector: 'ui-alert-description, div[ui-alert-description]',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class AlertDescriptionComponent {
  @Input() class: string = '';

  @HostBinding('class') get hostClass() {
    return cn("text-sm [&_p]:leading-relaxed", this.class);
  }
}

export { alertVariants };
