import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';

import {
  ApiService,
  CatalogItem,
  EmploymentContract,
  PayFrequency,
} from '../../core/services/api.service';

@Component({
  selector: 'pf-employee-contracts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="pf-panel pf-contracts">
      <h2>Employment contracts</h2>

      @if (error()) {
        <p class="pf-error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="pf-muted">Loading...</p>
      } @else if (contracts().length === 0) {
        <p class="pf-muted">No contracts recorded for this employee.</p>
      } @else {
        <div class="pf-table-wrap">
          <table class="pf-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Frequency</th>
                <th>Annual salary</th>
                <th>Weekly hours</th>
                <th>Effective</th>
                <th>Primary</th>
              </tr>
            </thead>
            <tbody>
              @for (c of contracts(); track c.id) {
                <tr>
                  <td>{{ contractTypeLabel(c.contract_type) }}</td>
                  <td>{{ frequencyLabel(c.pay_frequency) }}</td>
                  <td>{{ c.annual_salary ? c.currency + ' ' + c.annual_salary : '-' }}</td>
                  <td>{{ c.weekly_hours ?? '-' }}</td>
                  <td>{{ c.effective_from }} to {{ c.effective_to ?? 'open' }}</td>
                  <td>{{ c.is_primary ? 'Yes' : 'No' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </article>
  `,
})
export class EmployeeContractsComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly employeeId = input.required<string>();

  readonly contracts = signal<EmploymentContract[]>([]);
  readonly contractTypes = signal<CatalogItem[]>([]);
  readonly payFrequencies = signal<PayFrequency[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.api.framework().subscribe({
      next: (framework) => {
        this.contractTypes.set(framework.contract_types);
        this.payFrequencies.set(framework.pay_frequencies);
      },
      error: (err) => this.error.set(err?.error?.detail ?? err?.message ?? 'Could not load catalogue'),
    });
    this.loadContracts();
  }

  contractTypeLabel(code: string): string {
    return this.contractTypes().find((t) => t.code === code)?.label ?? code;
  }

  frequencyLabel(code: string): string {
    return this.payFrequencies().find((f) => f.code === code)?.label ?? code;
  }

  loadContracts(): void {
    this.loading.set(true);
    this.api.listContracts(this.employeeId()).subscribe({
      next: (contracts) => {
        this.contracts.set(contracts);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.detail ?? err?.message ?? 'Could not load contracts');
        this.loading.set(false);
      },
    });
  }
}
