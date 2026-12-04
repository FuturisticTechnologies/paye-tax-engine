import { FormControl, FormGroup } from '@angular/forms';

import {
  niCategoryValidator,
  niNumberValidator,
  normalizeNiNumber,
  normalizeTaxCode,
  taxCodeBasisValidator,
  taxCodeValidator,
} from './employee.validators';

describe('employee validators', () => {
  describe('niNumberValidator', () => {
    it('accepts a well formed NI number, ignoring case and spaces', () => {
      expect(niNumberValidator(new FormControl('AB123456C'))).toBeNull();
      expect(niNumberValidator(new FormControl('ab 12 34 56 c'))).toBeNull();
      expect(niNumberValidator(new FormControl(''))).toBeNull();
    });

    it('rejects malformed numbers and excluded prefixes', () => {
      expect(niNumberValidator(new FormControl('AB12345C'))).toEqual({ niNumber: true });
      expect(niNumberValidator(new FormControl('AB123456E'))).toEqual({ niNumber: true });
      expect(niNumberValidator(new FormControl('DA123456C'))).toEqual({ niNumber: true });
    });
  });

  describe('taxCodeValidator', () => {
    it('accepts common HMRC tax codes', () => {
      for (const code of ['1257L', '1257L M1', 'BR', 'D0', 'K475', '0T', 'NT', '1257lw1']) {
        expect(taxCodeValidator(new FormControl(code))).withContext(code).toBeNull();
      }
    });

    it('rejects unknown codes', () => {
      expect(taxCodeValidator(new FormControl('XYZ'))).toEqual({ taxCode: true });
      expect(taxCodeValidator(new FormControl('12345L'))).toEqual({ taxCode: true });
    });
  });

  describe('niCategoryValidator', () => {
    it('requires exactly one letter', () => {
      expect(niCategoryValidator(new FormControl('A'))).toBeNull();
      expect(niCategoryValidator(new FormControl('AB'))).toEqual({ niCategory: true });
      expect(niCategoryValidator(new FormControl('1'))).toEqual({ niCategory: true });
    });
  });

  describe('normalisers', () => {
    it('match the backend normalisation', () => {
      expect(normalizeNiNumber(' ab 12 34 56 c ')).toBe('AB123456C');
      expect(normalizeTaxCode(' 1257l / m1 ')).toBe('1257LM1');
    });
  });
});

describe('taxCodeBasisValidator', () => {
  const group = (tax_code: string, tax_basis: string) =>
    new FormGroup({ tax_code: new FormControl(tax_code), tax_basis: new FormControl(tax_basis) });

  it('rejects W1/M1 codes on a cumulative basis', () => {
    expect(taxCodeBasisValidator(group('1257L M1', 'cumulative'))).toEqual({ basisMismatch: true });
    expect(taxCodeBasisValidator(group('BRW1', 'cumulative'))).toEqual({ basisMismatch: true });
  });

  it('accepts matching combinations', () => {
    expect(taxCodeBasisValidator(group('1257L M1', 'non_cumulative'))).toBeNull();
    expect(taxCodeBasisValidator(group('1257L', 'cumulative'))).toBeNull();
  });
});
