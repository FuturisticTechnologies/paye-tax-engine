import { Directive, EmbeddedViewRef, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';

import { AuthService } from '../../core/services/auth.service';

/**
 * Structural directive that renders its template only when the user holds the
 * permission, e.g. `<button *pfCan="'payroll:run'">`. This is a UX convenience;
 * the API still enforces permissions server side.
 */
@Directive({ selector: '[pfCan]', standalone: true })
export class CanDirective {
  private readonly auth = inject(AuthService);
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);
  private view: EmbeddedViewRef<unknown> | null = null;

  readonly pfCan = input.required<string>();

  constructor() {
    effect(() => {
      const allowed = this.auth.hasPermission(this.pfCan());
      if (allowed && !this.view) {
        this.view = this.container.createEmbeddedView(this.templateRef);
      } else if (!allowed && this.view) {
        this.container.clear();
        this.view = null;
      }
    });
  }
}
