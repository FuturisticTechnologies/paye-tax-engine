import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent returnUrl', () => {
  function setup(returnUrl: string | null) {
    const auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
    auth.login.and.returnValue(of({} as never));
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => returnUrl } } },
        },
      ],
    });
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.form.patchValue({ password: 'password1' });
    return { fixture, navigate };
  }

  it('returns the user to the page they requested', () => {
    const { fixture, navigate } = setup('/employees/42');
    fixture.componentInstance.submit();
    expect(navigate).toHaveBeenCalledWith('/employees/42');
  });

  it('falls back to the framework page for an unsafe returnUrl', () => {
    const { fixture, navigate } = setup('https://evil.example');
    fixture.componentInstance.submit();
    expect(navigate).toHaveBeenCalledWith('/framework');
  });
});
