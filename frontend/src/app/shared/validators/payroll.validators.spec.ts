import { FormControl, FormGroup } from '@angular/forms';

import {
  MAX_MONEY_AMOUNT,
  integerValidator,
  moneyAmountValidator,
  notBlankValidator,
  payPeriodValidator,
} from './payroll.validators';

describe('payroll validators', () => {
  describe('integerValidator', () => {
    it('accepts whole numbers and empty values', () => {
      expect(integerValidator(new FormControl(6))).toBeNull();
      expect(integerValidator(new FormControl(null))).toBeNull();
      expect(integerValidator(new FormControl(''))).toBeNull();
    });

    it('rejects fractional numbers', () => {
      expect(integerValidator(new FormControl(6.5))).toEqual({ integer: true });
    });
  });

  describe('notBlankValidator', () => {
    it('rejects whitespace-only text', () => {
      expect(notBlankValidator(new FormControl('   '))).toEqual({ blank: true });
    });

    it('accepts text and leaves empty values to Validators.required', () => {
      expect(notBlankValidator(new FormControl(' BONUS '))).toBeNull();
      expect(notBlankValidator(new FormControl(''))).toBeNull();
    });
  });

  describe('moneyAmountValidator', () => {
    it('accepts positive amounts with up to two decimal places', () => {
      expect(moneyAmountValidator(new FormControl('0.01'))).toBeNull();
      expect(moneyAmountValidator(new FormControl(250))).toBeNull();
      expect(moneyAmountValidator(new FormControl(1234.5))).toBeNull();
      expect(moneyAmountValidator(new FormControl(MAX_MONEY_AMOUNT))).toBeNull();
    });

    it('rejects more than two decimal places', () => {
      expect(moneyAmountValidator(new FormControl(10.005))).toEqual({ moneyFormat: true });
    });

    it('rejects negative and non-numeric input', () => {
      expect(moneyAmountValidator(new FormControl(-5))).toEqual({ moneyFormat: true });
      expect(moneyAmountValidator(new FormControl('abc'))).toEqual({ moneyFormat: true });
    });

    it('rejects zero', () => {
      expect(moneyAmountValidator(new FormControl('0.00'))).toEqual({ moneyMin: { min: 0.01 } });
    });

    it('rejects amounts beyond Decimal(14, 2)', () => {
      expect(moneyAmountValidator(new FormControl('1000000000000'))).toEqual({
        moneyMax: { max: MAX_MONEY_AMOUNT },
      });
    });
  });

  describe('payPeriodValidator', () => {
    function periodGroup(overrides: Partial<Record<string, string | number>> = {}): FormGroup {
      const values = {
        period_number: 6,
        pay_frequency: 'monthly',
        period_start: '2026-09-01',
        period_end: '2026-09-30',
        ...overrides,
      };
      return new FormGroup(
        {
          period_number: new FormControl(values.period_number),
          pay_frequency: new FormControl(values.pay_frequency),
          period_start: new FormControl(values.period_start),
          period_end: new FormControl(values.period_end),
        },
        { validators: payPeriodValidator() },
      );
    }

    it('accepts a valid monthly period', () => {
      expect(periodGroup().errors).toBeNull();
    });

    it('accepts a single-day period', () => {
      expect(periodGroup({ period_end: '2026-09-01' }).errors).toBeNull();
    });

    it('flags a period end before the period start', () => {
      expect(periodGroup({ period_end: '2026-08-31' }).errors).toEqual({
        periodEndBeforeStart: true,
      });
    });

    it('flags a period number beyond the frequency limit', () => {
      expect(periodGroup({ period_number: 13 }).errors).toEqual({
        periodExceedsFrequency: { max: 12, frequency: 'monthly' },
      });
      expect(periodGroup({ pay_frequency: 'four_weekly', period_number: 14 }).errors).toEqual({
        periodExceedsFrequency: { max: 13, frequency: 'four_weekly' },
      });
    });

    it('allows the last period of each frequency', () => {
      expect(periodGroup({ pay_frequency: 'weekly', period_number: 52 }).errors).toBeNull();
      expect(periodGroup({ pay_frequency: 'fortnightly', period_number: 26 }).errors).toBeNull();
    });

    it('re-validates when the frequency changes', () => {
      const group = periodGroup({ pay_frequency: 'weekly', period_number: 20 });
      expect(group.errors).toBeNull();
      group.controls['pay_frequency'].setValue('monthly');
      expect(group.hasError('periodExceedsFrequency')).toBeTrue();
    });
  });
});
