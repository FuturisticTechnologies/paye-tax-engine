import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';

import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService, TaxCodeHistory, TaxCodeHistoryCreate } from '../../core/services/api.service';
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
  imports: [ReactiveFormsModule, BasisLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="pf-panel pf-tax-history">
      <h2>Tax code history</h2>

      @if (error()) {
        <p class="pf-error" role="alert">{{ error() }}</p>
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
          this.error.set(err?.error?.detail ?? err?.message ?? 'Could not record tax code');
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
        this.error.set(err?.error?.detail ?? err?.message ?? 'Could not load tax code history');
        this.loading.set(false);
      },
    });
  }
}
