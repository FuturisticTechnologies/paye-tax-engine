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
  template: ``,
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
