import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { SessionNoticeComponent } from './session-notice.component';

describe('SessionNoticeComponent', () => {
  const expiresAt = signal<number | null>(null);
  const logout = jasmine.createSpy('logout');

  function render() {
    const fixture = TestBed.createComponent(SessionNoticeComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    expiresAt.set(null);
    logout.calls.reset();
    TestBed.configureTestingModule({
      imports: [SessionNoticeComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { expiresAt, logout } }],
    });
  });

  it('stays hidden when the session has plenty of time left', () => {
    expiresAt.set(Date.now() + 30 * 60_000);
    expect(render().nativeElement.textContent.trim()).toBe('');
  });

  it('warns when less than five minutes remain', () => {
    expiresAt.set(Date.now() + 2 * 60_000);
    expect(render().nativeElement.textContent).toContain('expires in about 2 minutes');
  });

  it('signs out and returns to login with the current url', () => {
    expiresAt.set(Date.now() + 60_000);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = render();

    fixture.nativeElement.querySelector('button').click();

    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: jasmine.any(String) } });
  });
});
