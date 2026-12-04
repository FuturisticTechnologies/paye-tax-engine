import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  ApiService,
  CatalogItem,
  EmploymentContract,
  PayFrequency,
} from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';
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
      <div class="pf-contracts__header">
        <h2>Employment contracts</h2>
        <button type="button" class="pf-secondary-button" (click)="toggleForm()">
          {{ showForm() ? 'Cancel' : 'Add contract' }}
        </button>
      </div>

      @if (error()) {
        <p class="pf-error" role="alert">{{ error() }}</p>
      }

      @if (showForm()) {
        <form class="pf-contract-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Contract type
            <select formControlName="contract_type">
              @for (type of contractTypes(); track type.code) {
                <option [value]="type.code">{{ type.label }}</option>
              }
            </select>
          </label>
          <label>
            Pay frequency
            <select formControlName="pay_frequency">
              @for (freq of payFrequencies(); track freq.code) {
                <option [value]="freq.code">{{ freq.label }}</option>
              }
            </select>
          </label>
          <label>
            Annual salary
            <input type="text" inputmode="decimal" formControlName="annual_salary" placeholder="30000.00" />
            @if (showErrors(form.controls.annual_salary)) {
              <span class="pf-field-error">Enter a positive amount with at most two decimal places.</span>
            }
          </label>
          <label>
            Weekly hours
            <input type="text" inputmode="decimal" formControlName="weekly_hours" placeholder="37.5" />
            @if (showErrors(form.controls.weekly_hours)) {
              <span class="pf-field-error">Enter hours from 0 to 168 (up to two decimals).</span>
            }
          </label>
          <label>
            Effective from
            <input type="date" formControlName="effective_from" />
            @if (showErrors(form.controls.effective_from)) {
              <span class="pf-field-error">Effective from is required.</span>
            }
          </label>
          <label>
            Effective to (optional)
            <input type="date" formControlName="effective_to" />
            @if (form.errors?.['effectiveToBeforeFrom']) {
              <span class="pf-field-error">End date cannot be before the start date.</span>
            }
          </label>
          <label>
            Currency
            <input type="text" formControlName="currency" maxlength="3" />
            @if (showErrors(form.controls.currency)) {
              <span class="pf-field-error">Use a three letter currency code.</span>
            }
          </label>
          <label class="pf-checkbox">
            <input type="checkbox" formControlName="is_primary" />
            Primary contract
          </label>
          <div class="pf-contract-form__actions">
            <button type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Save contract' }}</button>
          </div>
        </form>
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
  styles: [
    `
      .pf-contracts {
        margin-top: 24px;
      }

      .pf-contracts__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .pf-contract-form {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
        margin: 16px 0 24px;

        label {
          display: grid;
          gap: 6px;
          font-size: 14px;
        }
      }

      .pf-checkbox {
        display: flex !important;
        align-items: center;
        grid-template-columns: none;
      }

      .pf-contract-form__actions {
        grid-column: 1 / -1;
      }

      .pf-field-error {
        color: var(--pf-color-danger, #b3261e);
        font-size: 12px;
      }

      @media (max-width: 720px) {
        .pf-contract-form {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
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
      error: (err) => this.error.set(errorMessage(err, 'Could not load catalogue')),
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
          this.error.set(errorMessage(err, 'Could not create contract'));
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
        this.error.set(errorMessage(err, 'Could not load contracts'));
        this.loading.set(false);
      },
    });
  }
}
