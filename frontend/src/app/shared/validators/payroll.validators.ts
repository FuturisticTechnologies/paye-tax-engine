import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Client-side mirrors of the backend PayRunCreate / PayrollAdjustmentCreate
 * rules (backend/app/schemas/payroll.py). They give inline feedback before a
 * request is sent; the API remains the source of truth.
 */

// Mirrors PAY_FREQUENCIES in backend/app/core/payroll_framework.py.
export const PERIODS_PER_TAX_YEAR: Readonly<Record<string, number>> = {
  weekly: 52,
  fortnightly: 26,
  four_weekly: 13,
  monthly: 12,
};

// Decimal(max_digits=14, decimal_places=2) leaves 12 digits before the point.
export const MAX_MONEY_AMOUNT = 999_999_999_999.99;

const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

/** Rejects non-integer numbers (e.g. 6.5 for a period number). */
export function integerValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (isEmpty(value)) {
    return null;
  }
  return Number.isInteger(Number(value)) ? null : { integer: true };
}

/** Rejects values that are only whitespace; the backend trims before checking length. */
export function notBlankValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  return value.trim().length > 0 ? null : { blank: true };
}

/** Positive money amount with at most two decimal places and within Decimal(14, 2). */
export function moneyAmountValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (isEmpty(value)) {
    return null;
  }
  const text = String(value).trim();
  if (!MONEY_PATTERN.test(text)) {
    return { moneyFormat: true };
  }
  const amount = Number(text);
  if (amount <= 0) {
    return { moneyMin: { min: 0.01 } };
  }
  if (amount > MAX_MONEY_AMOUNT) {
    return { moneyMax: { max: MAX_MONEY_AMOUNT } };
  }
  return null;
}

/**
 * Group validator: period_end must not be before period_start, and
 * period_number must fit the selected pay frequency.
 */
export function payPeriodValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const errors: ValidationErrors = {};

    const start = group.get('period_start')?.value as string | undefined;
    const end = group.get('period_end')?.value as string | undefined;
    // ISO yyyy-mm-dd strings compare correctly as plain strings.
    if (start && end && end < start) {
      errors['periodEndBeforeStart'] = true;
    }

    const frequency = group.get('pay_frequency')?.value as string | undefined;
    const period = Number(group.get('period_number')?.value);
    const max = frequency ? PERIODS_PER_TAX_YEAR[frequency] : undefined;
    if (max !== undefined && Number.isFinite(period) && period > max) {
      errors['periodExceedsFrequency'] = { max, frequency };
    }

    return Object.keys(errors).length > 0 ? errors : null;
  };
}
