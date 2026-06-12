import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  function run(authenticated: boolean, url: string): boolean | UrlTree {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { isAuthenticated: () => authenticated } }],
    });
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as boolean | UrlTree;
  }

  it('allows authenticated users', () => {
    expect(run(true, '/employees')).toBeTrue();
  });

  it('redirects to login with the requested url as returnUrl', () => {
    const tree = run(false, '/employees/42') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(tree)).toBe('/login?returnUrl=%2Femployees%2F42');
  });

  it('omits returnUrl for the root path', () => {
    const tree = run(false, '/') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(tree)).toBe('/login');
  });
});
