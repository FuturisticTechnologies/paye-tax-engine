import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ApiService, Employee } from '../../core/services/api.service';
import { EmployeeFormComponent } from './employee-form.component';

describe('EmployeeFormComponent', () => {
  let fixture: ComponentFixture<EmployeeFormComponent>;
  let component: EmployeeFormComponent;
  let api: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['createEmployee']);

    await TestBed.configureTestingModule({
      imports: [EmployeeFormComponent],
      providers: [{ provide: ApiService, useValue: api }, provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function fillValid(): void {
    component.form.patchValue({
      first_name: 'Ada',
      last_name: 'Lovelace',
      email: 'ada@example.com',
      national_insurance_number: 'ab 12 34 56 c',
      tax_code: '1257l',
      ni_category: 'a',
      employment_start_date: '2026-04-01',
    });
  }

  it('does not call the API while the form is invalid', () => {
    component.form.patchValue({ national_insurance_number: 'NOPE' });
    component.submit();

    expect(api.createEmployee).not.toHaveBeenCalled();
    expect(component.form.controls.national_insurance_number.hasError('niNumber')).toBeTrue();
  });

  it('sends a normalised payload with an idempotency key and navigates away', () => {
    api.createEmployee.and.returnValue(of({} as Employee));
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fillValid();

    component.submit();

    const [payload, key] = api.createEmployee.calls.mostRecent().args;
    expect(payload.national_insurance_number).toBe('AB123456C');
    expect(payload.tax_code).toBe('1257L');
    expect(payload.ni_category).toBe('A');
    expect(payload.job_title).toBeNull();
    expect(key).toMatch(/^ui-employee-/);
    expect(navigate).toHaveBeenCalledWith(['/employees']);
  });

  it('flattens FastAPI validation errors into readable text', () => {
    api.createEmployee.and.returnValue(
      throwError(() => ({
        status: 422,
        error: { detail: [{ loc: ['body', 'email'], msg: 'value is not a valid email address' }] },
      })),
    );
    fillValid();

    component.submit();

    expect(component.error()).toBe('email: value is not a valid email address');
  });

  it('shows the API error and stays on the form when creation fails', () => {
    api.createEmployee.and.returnValue(throwError(() => ({ error: { detail: 'Duplicate NI number' } })));
    fillValid();

    component.submit();

    expect(component.error()).toBe('Duplicate NI number');
    expect(component.saving()).toBeFalse();
  });
});
