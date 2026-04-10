import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { ApiService, EmployeeCreate } from '../../core/services/api.service';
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
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<form [formGroup]="form" (ngSubmit)="submit()"></form>`,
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
        this.error.set(err?.error?.detail ?? err?.message ?? 'Could not create employee');
        this.saving.set(false);
      },
    });
  }
}
