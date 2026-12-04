import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Client-side mirrors of the backend EmployeeCreate rules
 * (backend/app/schemas/employee.py, backend/app/core/paye.py).
 */

// Same pattern as _NI_RE in the backend schema, e.g. AB123456C.
const NI_PATTERN = /^[A-CEGHJ-PR-TW-Z]{2}\d{6}[A-D]$/;

// Same pattern as _TAX_CODE_RE in backend/app/core/paye.py.
const TAX_CODE_PATTERN = /^(BR|D0|D1|NT|0T|K[0-9]{1,4}|[0-9]{1,4}([LMNT])?)(M1|W1|X)?$/;

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

/** The backend strips spaces and upper-cases the NI number before validating. */
export function normalizeNiNumber(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/** The backend strips spaces and slashes and upper-cases the tax code. */
export function normalizeTaxCode(value: string): string {
  return value.trim().toUpperCase().replace(/[\s/]/g, '');
}

export function niNumberValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (isEmpty(value)) {
    return null;
  }
  return NI_PATTERN.test(normalizeNiNumber(String(value))) ? null : { niNumber: true };
}

export function taxCodeValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (isEmpty(value)) {
    return null;
  }
  return TAX_CODE_PATTERN.test(normalizeTaxCode(String(value))) ? null : { taxCode: true };
}

/** Single letter NI category, as the backend only accepts one character. */
export function niCategoryValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (isEmpty(value)) {
    return null;
  }
  return /^[A-Za-z]$/.test(String(value).trim()) ? null : { niCategory: true };
}

/**
 * Group validator mirroring the backend TaxCodeHistoryCreate rule: a code with a
 * week 1 / month 1 marker (M1, W1, X) cannot be applied on a cumulative basis.
 */
export function taxCodeBasisValidator(group: AbstractControl): ValidationErrors | null {
  const code = normalizeTaxCode(String(group.get('tax_code')?.value ?? ''));
  const basis = group.get('tax_basis')?.value;
  return /(M1|W1|X)$/.test(code) && basis === 'cumulative' ? { basisMismatch: true } : null;
}
