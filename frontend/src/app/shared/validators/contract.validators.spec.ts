import { FormControl, FormGroup } from '@angular/forms';

import { currencyValidator, effectiveRangeValidator, weeklyHoursValidator } from './contract.validators';

describe('contract validators', () => {
  describe('weeklyHoursValidator', () => {
    it('accepts blank, boundary and decimal values', () => {
      for (const v of [null, '', 0, '0', '37.5', 168, '168.00']) {
        expect(weeklyHoursValidator(new FormControl(v))).withContext(String(v)).toBeNull();
      }
    });

    it('rejects values above 168 and malformed numbers', () => {
      expect(weeklyHoursValidator(new FormControl('168.5'))).toEqual({ hoursMax: { max: 168 } });
      expect(weeklyHoursValidator(new FormControl('200'))).toEqual({ hoursMax: { max: 168 } });
      expect(weeklyHoursValidator(new FormControl('-1'))).toEqual({ hoursFormat: true });
      expect(weeklyHoursValidator(new FormControl('37.555'))).toEqual({ hoursFormat: true });
    });
  });

  describe('effectiveRangeValidator', () => {
    const group = (from: string, to: string) =>
      new FormGroup(
        { effective_from: new FormControl(from), effective_to: new FormControl(to) },
        { validators: effectiveRangeValidator() },
      );

    it('flags an end date before the start date', () => {
      expect(group('2026-06-01', '2026-05-31').errors).toEqual({ effectiveToBeforeFrom: true });
    });

    it('allows an open ended or same-day range', () => {
      expect(group('2026-06-01', '').errors).toBeNull();
      expect(group('2026-06-01', '2026-06-01').errors).toBeNull();
    });
  });

  describe('currencyValidator', () => {
    it('requires a three letter code', () => {
      expect(currencyValidator(new FormControl('GBP'))).toBeNull();
      expect(currencyValidator(new FormControl('gb'))).toEqual({ currency: true });
    });
  });
});
