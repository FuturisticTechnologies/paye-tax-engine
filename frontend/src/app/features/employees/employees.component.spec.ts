import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ApiService, Employee } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { EmployeesComponent } from './employees.component';

function employee(overrides: Partial<Employee>): Employee {
  return {
    id: crypto.randomUUID(),
    tenant_id: 't1',
    employee_number: 'E001',
    first_name: 'Ada',
    last_name: 'Lovelace',
    email: 'ada@example.com',
    national_insurance_number: 'QQ123456C',
    tax_code: '1257L',
    ni_category: 'A',
    employment_start_date: '2024-01-01',
    employment_status: 'active',
    job_title: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('EmployeesComponent list controls', () => {
  let fixture: ComponentFixture<EmployeesComponent>;
  let component: EmployeesComponent;
  let api: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['listEmployees']);
    api.listEmployees.and.returnValue(
      of([
        employee({ first_name: 'Grace', last_name: 'Hopper', employee_number: 'E002', email: 'grace@example.com' }),
        employee({ first_name: 'Ada', last_name: 'Lovelace', employee_number: 'E001' }),
        employee({
          first_name: 'Alan',
          last_name: 'Turing',
          employee_number: 'E003',
          email: 'alan@example.com',
          employment_status: 'terminated',
        }),
      ]),
    );

    await TestBed.configureTestingModule({
      imports: [EmployeesComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: { hasPermission: () => true } },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function names(): string[] {
    return component.visibleEmployees().map((e) => e.last_name);
  }

  it('sorts by name ascending by default', () => {
    expect(names()).toEqual(['Hopper', 'Lovelace', 'Turing']);
  });

  it('toggles sort direction when the same column is clicked twice', () => {
    component.toggleSort('name');
    expect(names()).toEqual(['Turing', 'Lovelace', 'Hopper']);
  });

  it('filters by search term after the debounce delay', fakeAsync(() => {
    component.onSearch('e002');
    tick(250);
    expect(names()).toEqual(['Hopper']);
  }));

  it('filters by employment status', () => {
    component.setStatus('terminated');
    expect(names()).toEqual(['Turing']);
  });

  it('requests the first page with limit and zero offset', () => {
    expect(api.listEmployees).toHaveBeenCalledWith({ limit: 50, offset: 0 });
  });

  it('requests the next page offset when navigating', () => {
    component.goToPage(2);
    expect(api.listEmployees).toHaveBeenCalledWith({ limit: 50, offset: 100 });
    expect(component.pageIndex()).toBe(2);
  });

  it('shows the no-matches state when nothing matches', fakeAsync(() => {
    component.onSearch('zzz');
    tick(250);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No employees match your search.');
  }));
});
