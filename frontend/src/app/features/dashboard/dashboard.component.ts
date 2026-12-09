import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';

import {
  ApiService,
  MilestoneInfo,
  PayRunSummary,
  PayrollFramework,
  Tenant,
} from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';

@Component({
  selector: 'pf-dashboard',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="pf-page">
      <header class="pf-page__header">
        <div>
          <h1>Payroll control room</h1>
          <p class="pf-muted">
            UK-compliant payroll platform with Milestone 3 payroll calculations enabled.
          </p>
        </div>
      </header>

      <div class="pf-grid">
        <article class="pf-card pf-card--accent">
          <h3>Current milestone</h3>
          @if (milestone(); as m) {
            <p class="pf-card__headline">#{{ m.milestone }} - {{ m.title }}</p>
            <p class="pf-muted">{{ m.period }} - {{ m.status }}</p>
          } @else if (error()) {
            <p class="pf-error">Could not reach backend: {{ error() }}</p>
          } @else {
            <p class="pf-muted">Loading...</p>
          }
        </article>

        <article class="pf-card">
          <h3>Tenants</h3>
          <p class="pf-card__headline">{{ tenants().length }}</p>
          <p class="pf-muted">Employer isolation, PAYE references and default pay frequency.</p>
        </article>

        <article class="pf-card">
          <h3>RBAC</h3>
          <p class="pf-card__headline">{{ framework()?.roles?.length ?? 0 }} roles</p>
          <p class="pf-muted">Tenant owner, payroll admin, viewer and self-service profiles.</p>
        </article>

        <article class="pf-card">
          <h3>Payroll framework</h3>
          <p class="pf-card__headline">{{ framework()?.pay_frequencies?.length ?? 0 }} frequencies</p>
          <p class="pf-muted">Weekly, fortnightly, four-weekly and monthly HMRC-ready setup.</p>
        </article>

        <article class="pf-card">
          <h3>Payroll runs</h3>
          <p class="pf-card__headline">{{ payRuns().length }} calculated</p>
          <p class="pf-muted">Basic earnings, deductions, net pay and ledger evidence.</p>
        </article>

        <article class="pf-card">
          <h3>Security hardening</h3>
          <p class="pf-card__headline">Headers + CSRF</p>
          <p class="pf-muted">CSP, HSTS, frame protection, content sniffing guard and CSRF gate.</p>
        </article>

        <article class="pf-card">
          <h3>Idempotency</h3>
          <p class="pf-card__headline">Create-safe API</p>
          <p class="pf-muted">Employee, contract and payroll run creation support Idempotency-Key.</p>
        </article>
      </div>
    </section>
  `,
  styles: [
    `
      .pf-page {
        max-width: 1100px;
      }

      .pf-page__header h1 {
        font-size: 26px;
      }

      .pf-error {
        margin: 8px 0 0;
      }

      .pf-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 16px;
        margin-top: 24px;
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly milestone = signal<MilestoneInfo | null>(null);
  readonly tenants = signal<Tenant[]>([]);
  readonly framework = signal<PayrollFramework | null>(null);
  readonly payRuns = signal<PayRunSummary[]>([]);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.api.milestone().subscribe({
      next: (m) => this.milestone.set(m),
      error: (err) => this.error.set(errorMessage(err, 'Unknown milestone error')),
    });

    this.api.listTenants().subscribe({
      next: (tenants) => this.tenants.set(tenants),
      error: (err) => this.error.set(errorMessage(err, 'Unknown tenant error')),
    });

    this.api.framework().subscribe({
      next: (framework) => this.framework.set(framework),
      error: (err) => this.error.set(errorMessage(err, 'Unknown framework error')),
    });

    this.api.listPayRuns().subscribe({
      next: (runs) => this.payRuns.set(runs),
      error: (err) => this.error.set(errorMessage(err, 'Unknown payroll error')),
    });
  }
}
