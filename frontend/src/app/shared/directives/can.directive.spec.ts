import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/services/auth.service';
import { CanDirective } from './can.directive';

@Component({
  standalone: true,
  imports: [CanDirective],
  template: `<button *pfCan="'payroll:run'">Calculate</button>`,
})
class HostComponent {}

describe('CanDirective', () => {
  const permissions = signal<string[]>([]);

  beforeEach(() => {
    permissions.set([]);
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        {
          provide: AuthService,
          useValue: { permissions, hasPermission: (code: string) => permissions().includes(code) },
        },
      ],
    });
  });

  function hasButton(fixture: ReturnType<typeof TestBed.createComponent<HostComponent>>): boolean {
    return fixture.nativeElement.querySelector('button') !== null;
  }

  it('hides the element without the permission', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    expect(hasButton(fixture)).toBeFalse();
  });

  it('shows and hides as permissions change', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    permissions.set(['payroll:run']);
    fixture.detectChanges();
    expect(hasButton(fixture)).toBeTrue();

    permissions.set([]);
    fixture.detectChanges();
    expect(hasButton(fixture)).toBeFalse();
  });
});
