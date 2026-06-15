import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps in-app paths including query strings', () => {
    expect(safeReturnUrl('/employees/42')).toBe('/employees/42');
    expect(safeReturnUrl('/pay-runs?page=2')).toBe('/pay-runs?page=2');
  });

  it('falls back for missing or non-string values', () => {
    expect(safeReturnUrl(undefined)).toBe('/framework');
    expect(safeReturnUrl(['/a'])).toBe('/framework');
  });

  it('rejects external and protocol-relative urls', () => {
    expect(safeReturnUrl('https://evil.example')).toBe('/framework');
    expect(safeReturnUrl('//evil.example')).toBe('/framework');
    expect(safeReturnUrl('/\evil.example')).toBe('/framework');
    expect(safeReturnUrl('javascript:alert(1)')).toBe('/framework');
  });

  it('does not redirect back to login', () => {
    expect(safeReturnUrl('/login?returnUrl=%2Fx')).toBe('/framework');
  });
});
