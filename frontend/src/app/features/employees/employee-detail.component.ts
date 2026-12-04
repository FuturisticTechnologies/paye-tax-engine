import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { ApiService, Employee } from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';
import { CanDirective } from '../../shared/directives/can.directive';
import { EmployeeContractsComponent } from './employee-contracts.component';
import { TaxCodeHistoryComponent } from './tax-code-history.component';

export type DetailState = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  selector: 'pf-employee-detail',
  standalone: true,
  imports: [RouterLink, EmployeeContractsComponent, TaxCodeHistoryComponent, CanDirective],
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
        @case ('ready') {
          @if (employee(); as e) {
            <header>
              <h1>{{ e.first_name }} {{ e.last_name }}</h1>
              <p class="pf-muted">
                <code>{{ e.employee_number }}</code> &middot; {{ e.job_title ?? 'No job title' }}
              </p>
            </header>

            <div class="pf-detail-grid">
              <article class="pf-panel">
                <h2>Personal</h2>
                <dl>
                  <dt>First name</dt>
                  <dd>{{ e.first_name }}</dd>
                  <dt>Last name</dt>
                  <dd>{{ e.last_name }}</dd>
                  <dt>Email</dt>
                  <dd>{{ e.email }}</dd>
                </dl>
              </article>

              <article class="pf-panel">
                <h2>Employment</h2>
                <dl>
                  <dt>Status</dt>
                  <dd>{{ e.employment_status }}</dd>
                  <dt>Start date</dt>
                  <dd>{{ e.employment_start_date }}</dd>
                  <dt>Job title</dt>
                  <dd>{{ e.job_title ?? '-' }}</dd>
                </dl>
              </article>

              <article class="pf-panel">
                <h2>Tax and NI</h2>
                <dl>
                  <dt>Tax code</dt>
                  <dd><code>{{ e.tax_code }}</code></dd>
                  <dt>NI number</dt>
                  <dd><code>{{ e.national_insurance_number }}</code></dd>
                  <dt>NI category</dt>
                  <dd><code>{{ e.ni_category }}</code></dd>
                </dl>
              </article>
            </div>

            <pf-employee-contracts *pfCan="'contracts:manage'" [employeeId]="e.id" />
            <pf-tax-code-history [employeeId]="e.id" />
          }
        }
      }
    </section>
  `,
  styles: [
    `
      .pf-back {
        display: inline-block;
        margin-bottom: 12px;
        font-size: 14px;
      }

      .pf-detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
        margin-top: 24px;
      }

      dl {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 8px 16px;
        margin: 0;
      }

      dt {
        color: var(--pf-color-ink-muted);
        font-size: 13px;
      }

      dd {
        margin: 0;
        word-break: break-word;
      }

      .pf-empty {
        padding: 24px;
        background: var(--pf-color-surface);
        border: 1px dashed var(--pf-color-border);
        border-radius: var(--pf-radius);
      }
    `,
  ],
})
export class EmployeeDetailComponent {
  private readonly api = inject(ApiService);

  /** Bound from the `:id` route parameter via component input binding. */
  readonly id = input.required<string>();

  readonly employee = signal<Employee | null>(null);
  readonly state = signal<DetailState>('loading');
  readonly error = signal<string | null>(null);

  private inFlight?: Subscription;

  constructor() {
    effect(() => this.load(this.id()));
  }

  private load(id: string): void {
    this.state.set('loading');
    this.employee.set(null);
    this.inFlight?.unsubscribe();
    this.inFlight = this.api.getEmployee(id).subscribe({
      next: (employee) => {
        this.employee.set(employee);
        this.state.set('ready');
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.state.set('not-found');
          return;
        }
        this.error.set(errorMessage(err, 'Unknown error'));
        this.state.set('error');
      },
    });
  }
}
