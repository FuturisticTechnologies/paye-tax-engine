import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService, EmployeeCreate } from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';
import {
  niCategoryValidator,
  niNumberValidator,
  normalizeNiNumber,
  normalizeTaxCode,
  taxCodeValidator,
} from '../../shared/validators/employee.validators';
import { notBlankValidator } from '../../shared/validators/payroll.validators';

@Component({
  selector: 'pf-employee-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="pf-page">
      <header>
        <h1>Add employee</h1>
        <p class="pf-muted">Create an employee record. The employee number is generated for you.</p>
      </header>

      <form class="pf-panel pf-employee-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="pf-form-grid">
          <label>
            First name
            <input type="text" formControlName="first_name" autocomplete="given-name" />
            @if (showErrors(form.controls.first_name)) {
              <span class="pf-field-error">Enter a first name (up to 100 characters).</span>
            }
          </label>
          <label>
            Last name
            <input type="text" formControlName="last_name" autocomplete="family-name" />
            @if (showErrors(form.controls.last_name)) {
              <span class="pf-field-error">Enter a last name (up to 100 characters).</span>
            }
          </label>
          <label class="pf-form-wide">
            Email
            <input type="email" formControlName="email" autocomplete="email" />
            @if (showErrors(form.controls.email)) {
              <span class="pf-field-error">Enter a valid email address.</span>
            }
          </label>
          <label>
            National Insurance number
            <input type="text" formControlName="national_insurance_number" placeholder="AB123456C" />
            @if (showErrors(form.controls.national_insurance_number)) {
              <span class="pf-field-error">Use the format AB123456C.</span>
            }
          </label>
          <label>
            NI category
            <input type="text" formControlName="ni_category" maxlength="1" />
            @if (showErrors(form.controls.ni_category)) {
              <span class="pf-field-error">Enter a single letter.</span>
            }
          </label>
          <label>
            Tax code
            <input type="text" formControlName="tax_code" placeholder="1257L" />
            @if (showErrors(form.controls.tax_code)) {
              <span class="pf-field-error">Enter a valid tax code such as 1257L, BR or K475.</span>
            }
          </label>
          <label>
            Start date
            <input type="date" formControlName="employment_start_date" />
            @if (showErrors(form.controls.employment_start_date)) {
              <span class="pf-field-error">Start date is required.</span>
            }
          </label>
          <label class="pf-form-wide">
            Job title (optional)
            <input type="text" formControlName="job_title" />
            @if (showErrors(form.controls.job_title)) {
              <span class="pf-field-error">Job title can be at most 150 characters.</span>
            }
          </label>
        </div>

        @if (error()) {
          <p class="pf-error" role="alert">{{ error() }}</p>
        }

        <div class="pf-form-actions">
          <button type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Create employee' }}</button>
          <a routerLink="/employees">Cancel</a>
        </div>
      </form>
    </section>
  `,
  styles: [
    `
      .pf-employee-form {
        margin-top: 24px;
        max-width: 760px;
      }

      .pf-form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;

        label {
          display: grid;
          gap: 6px;
          font-size: 14px;
        }
      }

      .pf-form-wide {
        grid-column: 1 / -1;
      }

      .pf-field-error {
        color: var(--pf-color-danger, #b3261e);
        font-size: 12px;
      }

      .pf-form-actions {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-top: 24px;
      }

      @media (max-width: 720px) {
        .pf-form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class EmployeeFormComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = new FormGroup({
    first_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), notBlankValidator],
    }),
    last_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), notBlankValidator],
    }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    national_insurance_number: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, niNumberValidator],
    }),
    tax_code: new FormControl('1257L', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(10), taxCodeValidator],
    }),
    ni_category: new FormControl('A', {
      nonNullable: true,
      validators: [Validators.required, niCategoryValidator],
    }),
    employment_start_date: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    job_title: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(150)] }),
  });

  showErrors(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: EmployeeCreate = {
      first_name: value.first_name.trim(),
      last_name: value.last_name.trim(),
      email: value.email.trim(),
      national_insurance_number: normalizeNiNumber(value.national_insurance_number),
      tax_code: normalizeTaxCode(value.tax_code),
      ni_category: value.ni_category.trim().toUpperCase(),
      employment_start_date: value.employment_start_date,
      job_title: value.job_title.trim() || null,
    };

    this.saving.set(true);
    this.error.set(null);
    this.api.createEmployee(payload, `ui-employee-${crypto.randomUUID()}`).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/employees']);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not create employee'));
        this.saving.set(false);
      },
    });
  }
}
