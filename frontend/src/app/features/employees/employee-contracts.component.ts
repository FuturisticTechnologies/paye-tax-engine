import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  ApiService,
  CatalogItem,
  EmploymentContract,
  PayFrequency,
} from '../../core/services/api.service';
import {
  currencyValidator,
  effectiveRangeValidator,
  weeklyHoursValidator,
} from '../../shared/validators/contract.validators';
import { moneyAmountValidator } from '../../shared/validators/payroll.validators';

@Component({
  selector: 'pf-employee-contracts',
  standalone: true,
  imports: [ReactiveFormsModule],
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
  readonly saving = signal(false);
  readonly showForm = signal(false);

  readonly form = new FormGroup(
    {
      contract_type: new FormControl('permanent', { nonNullable: true, validators: [Validators.required] }),
      pay_frequency: new FormControl('monthly', { nonNullable: true, validators: [Validators.required] }),
      annual_salary: new FormControl('', { nonNullable: true, validators: [moneyAmountValidator] }),
      weekly_hours: new FormControl('', { nonNullable: true, validators: [weeklyHoursValidator] }),
      effective_from: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      effective_to: new FormControl('', { nonNullable: true }),
      currency: new FormControl('GBP', {
        nonNullable: true,
        validators: [Validators.required, currencyValidator],
      }),
      is_primary: new FormControl(true, { nonNullable: true }),
    },
    { validators: effectiveRangeValidator() },
  );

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

  showErrors(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.api
      .createContract(
        {
          employee_id: this.employeeId(),
          contract_type: value.contract_type,
          pay_frequency: value.pay_frequency,
          annual_salary: value.annual_salary.trim() || null,
          weekly_hours: value.weekly_hours.trim() || null,
          effective_from: value.effective_from,
          effective_to: value.effective_to || null,
          currency: value.currency.trim().toUpperCase(),
          is_primary: value.is_primary,
        },
        `ui-contract-${crypto.randomUUID()}`,
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showForm.set(false);
          this.form.reset({ contract_type: 'permanent', pay_frequency: 'monthly', currency: 'GBP', is_primary: true });
          this.loadContracts();
        },
        error: (err) => {
          this.error.set(err?.error?.detail ?? err?.message ?? 'Could not create contract');
          this.saving.set(false);
        },
      });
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
