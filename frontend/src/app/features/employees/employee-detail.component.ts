import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';

import { ApiService, Employee } from '../../core/services/api.service';

export type DetailState = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  selector: 'pf-employee-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class EmployeeDetailComponent {
  private readonly api = inject(ApiService);

  /** Bound from the `:id` route parameter via component input binding. */
  readonly id = input.required<string>();

  readonly employee = signal<Employee | null>(null);
  readonly state = signal<DetailState>('loading');
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => this.load(this.id()));
  }

  private load(id: string): void {
    this.state.set('loading');
    this.employee.set(null);
    this.api.getEmployee(id).subscribe({
      next: (employee) => {
        this.employee.set(employee);
        this.state.set('ready');
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.state.set('not-found');
          return;
        }
        this.error.set(err?.error?.detail ?? err?.message ?? 'Unknown error');
        this.state.set('error');
      },
    });
  }
}
