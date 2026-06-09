import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { permissionGuard } from './permission.guard';

describe('permissionGuard', () => {
  function run(authenticated: boolean, held: string[], required: string[]): boolean | UrlTree {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => authenticated,
            hasPermission: (code: string) => held.includes(code),
          },
        },
      ],
    });
    const route = { data: { permissions: required } } as unknown as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() =>
      permissionGuard(route, {} as RouterStateSnapshot),
    ) as boolean | UrlTree;
  }

  it('allows users holding every required permission', () => {
    expect(run(true, ['employees:write', 'employees:read'], ['employees:write'])).toBeTrue();
  });

  it('redirects authenticated users lacking a permission to the dashboard', () => {
    const result = run(true, ['employees:read'], ['employees:write']) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/');
  });

  it('redirects anonymous users to login', () => {
    const result = run(false, [], ['employees:write']) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login');
  });
});
