import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Client-side mirrors of the backend EmploymentContractCreate rules
 * (backend/app/schemas/employment.py).
 */

export const MAX_WEEKLY_HOURS = 168;

// Decimal(max_digits=5, decimal_places=2) allows up to 3 digits before the point.
const HOURS_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

/** Weekly hours between 0 and 168 with at most two decimal places. Blank is allowed. */
export function weeklyHoursValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const text = String(value).trim();
  if (!HOURS_PATTERN.test(text)) {
    return { hoursFormat: true };
  }
  return Number(text) <= MAX_WEEKLY_HOURS ? null : { hoursMax: { max: MAX_WEEKLY_HOURS } };
}

/** effective_to must not be before effective_from. */
export function effectiveRangeValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const from = group.get('effective_from')?.value as string | undefined;
    const to = group.get('effective_to')?.value as string | undefined;
    // ISO yyyy-mm-dd strings compare correctly as plain strings.
    return from && to && to < from ? { effectiveToBeforeFrom: true } : null;
  };
}

export function currencyValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return /^[A-Za-z]{3}$/.test(String(value).trim()) ? null : { currency: true };
}
