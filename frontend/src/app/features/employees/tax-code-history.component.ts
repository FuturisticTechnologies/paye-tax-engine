import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';

import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService, TaxCodeHistory, TaxCodeHistoryCreate } from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';
import { CanDirective } from '../../shared/directives/can.directive';
import { BasisLabelPipe } from '../../shared/pipes/basis-label.pipe';
import {
  normalizeTaxCode,
  taxCodeBasisValidator,
  taxCodeValidator,
} from '../../shared/validators/employee.validators';

export const TAX_CODE_SOURCES = [
  { value: 'manual', label: 'Manual' },
  { value: 'hmrc_notice', label: 'HMRC notice' },
  { value: 'p45', label: 'P45' },
  { value: 'p46', label: 'P46' },
];

@Component({
  selector: 'pf-tax-code-history',
  standalone: true,
  imports: [ReactiveFormsModule, BasisLabelPipe, CanDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="pf-panel pf-tax-history">
      <div class="pf-tax-history__header">
        <h2>Tax code history</h2>
        <button *pfCan="'employees:write'" type="button" class="pf-secondary-button" (click)="toggleForm()">
          {{ showForm() ? 'Cancel' : 'Add tax code' }}
        </button>
      </div>

      @if (error()) {
        <p class="pf-error" role="alert">{{ error() }}</p>
      }

      @if (showForm()) {
        <form class="pf-tax-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Tax code
            <input type="text" formControlName="tax_code" placeholder="1257L" />
            @if (showErrors(form.controls.tax_code)) {
              <span class="pf-field-error">Enter a valid tax code such as 1257L, BR or K475.</span>
            }
          </label>
          <label>
            Basis
            <select formControlName="tax_basis">
              <option value="cumulative">Cumulative</option>
              <option value="non_cumulative">W1/M1</option>
            </select>
            @if (form.errors?.['basisMismatch']) {
              <span class="pf-field-error">W1/M1 codes cannot use a cumulative basis.</span>
            }
          </label>
          <label>
            Source
            <select formControlName="source">
              @for (s of sources; track s.value) {
                <option [value]="s.value">{{ s.label }}</option>
              }
            </select>
          </label>
          <label>
            Notice reference (optional)
            <input type="text" formControlName="notice_reference" />
            @if (showErrors(form.controls.notice_reference)) {
              <span class="pf-field-error">Reference can be at most 80 characters.</span>
            }
          </label>
          <label>
            Effective from
            <input type="date" formControlName="effective_from" />
            @if (showErrors(form.controls.effective_from)) {
              <span class="pf-field-error">Effective from is required.</span>
            }
          </label>
          <div class="pf-tax-form__actions">
            <button type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Save tax code' }}</button>
          </div>
        </form>
      }

      @if (loading()) {
        <p class="pf-muted">Loading...</p>
      } @else if (history().length === 0) {
        <p class="pf-muted">No tax code history recorded for this employee.</p>
      } @else {
        <div class="pf-table-wrap">
          <table class="pf-table">
            <thead>
              <tr>
                <th>Tax code</th>
                <th>Basis</th>
                <th>Source</th>
                <th>Notice reference</th>
                <th>Effective</th>
              </tr>
            </thead>
            <tbody>
              @for (h of history(); track h.id) {
                <tr>
                  <td><code>{{ h.tax_code }}</code></td>
                  <td>{{ h.tax_basis | basisLabel }}</td>
                  <td>{{ h.source }}</td>
                  <td>{{ h.notice_reference ?? '-' }}</td>
                  <td>{{ h.effective_from }} to {{ h.effective_to ?? 'present' }}</td>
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
      .pf-tax-history {
        margin-top: 24px;
      }

      .pf-tax-history__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .pf-tax-form {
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

      .pf-tax-form__actions {
        grid-column: 1 / -1;
      }

      .pf-field-error {
        color: var(--pf-color-danger, #b3261e);
        font-size: 12px;
      }

      @media (max-width: 720px) {
        .pf-tax-form {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class TaxCodeHistoryComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly employeeId = input.required<string>();

  readonly history = signal<TaxCodeHistory[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly sources = TAX_CODE_SOURCES;

  readonly form = new FormGroup(
    {
      tax_code: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(10), taxCodeValidator],
      }),
      tax_basis: new FormControl<'cumulative' | 'non_cumulative'>('cumulative', { nonNullable: true }),
      source: new FormControl('manual', { nonNullable: true }),
      notice_reference: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(80)] }),
      effective_from: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: taxCodeBasisValidator },
  );

  ngOnInit(): void {
    this.loadHistory();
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
      .createTaxCodeHistory(
        {
          employee_id: this.employeeId(),
          tax_code: normalizeTaxCode(value.tax_code),
          tax_basis: value.tax_basis,
          source: value.source as TaxCodeHistoryCreate['source'],
          notice_reference: value.notice_reference.trim() || null,
          effective_from: value.effective_from,
        },
        'ui-tax-code-' + crypto.randomUUID(),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showForm.set(false);
          this.form.reset({ tax_basis: 'cumulative', source: 'manual' });
          this.loadHistory();
        },
        error: (err) => {
          this.error.set(errorMessage(err, 'Could not record tax code'));
          this.saving.set(false);
        },
      });
  }

  loadHistory(): void {
    this.loading.set(true);
    this.api.listTaxCodeHistory(this.employeeId()).subscribe({
      next: (history) => {
        this.history.set(history);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not load tax code history'));
        this.loading.set(false);
      },
    });
  }
}
