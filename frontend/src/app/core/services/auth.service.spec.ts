import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth.service';

function jwt(expSecondsFromNow: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }));
  return `x.${payload}.y`;
}

describe('AuthService permissions', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  function create(): { auth: AuthService; http: HttpTestingController } {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  }

  it('stores permissions from the login response and exposes hasPermission', () => {
    const { auth, http } = create();
    auth.login({ email: 'a@example.com', password: 'password1' }).subscribe();

    http.expectOne((r) => r.url.endsWith('/auth/csrf')).flush({ csrf_token: 'c' });
    http.expectOne((r) => r.url.endsWith('/auth/login')).flush({
      access_token: jwt(3600),
      refresh_token: 'r',
      token_type: 'bearer',
      tenant_id: 't1',
      permissions: ['employees:read', 'payroll:run'],
    });

    expect(auth.hasPermission('payroll:run')).toBeTrue();
    expect(auth.hasPermission('contracts:manage')).toBeFalse();
    expect(JSON.parse(localStorage.getItem('pf.permissions') ?? '[]')).toEqual(['employees:read', 'payroll:run']);
  });

  it('restores permissions for a current stored session', () => {
    localStorage.setItem('pf.accessToken', jwt(3600));
    localStorage.setItem('pf.permissions', JSON.stringify(['employees:write']));

    const { auth } = create();

    expect(auth.hasPermission('employees:write')).toBeTrue();
  });

  it('removes every pf.* key but leaves unrelated keys on logout', () => {
    localStorage.setItem('pf.accessToken', jwt(3600));
    localStorage.setItem('pf.tenantId', 't1');
    localStorage.setItem('pf.somethingElse', 'x');
    localStorage.setItem('other.key', 'keep');
    const { auth } = create();

    auth.logout();

    expect(Object.keys(localStorage).filter((k) => k.startsWith('pf.'))).toEqual([]);
    expect(localStorage.getItem('other.key')).toBe('keep');
    expect(auth.expiresAt()).toBeNull();
  });

  it('clears permissions on logout', () => {
    localStorage.setItem('pf.accessToken', jwt(3600));
    localStorage.setItem('pf.permissions', JSON.stringify(['employees:write']));
    const { auth } = create();

    auth.logout();

    expect(auth.permissions()).toEqual([]);
    expect(localStorage.getItem('pf.permissions')).toBeNull();
  });
});
