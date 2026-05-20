import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService, Employee } from '../../core/services/api.service';

export type DetailState = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  selector: 'pf-employee-detail',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="pf-page">
      <a class="pf-back" routerLink="/employees">&larr; All employees</a>

      @switch (state()) {
        @case ('loading') {
          <p class="pf-muted">Loading...</p>
        }
        @case ('not-found') {
          <div class="pf-empty">
            <h1>Employee not found</h1>
            <p class="pf-muted">This employee does not exist or belongs to another tenant.</p>
          </div>
        }
        @case ('error') {
          <p class="pf-error" role="alert">Could not load employee: {{ error() }}</p>
        }
      }
    </section>
  `,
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
