import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ApiService, Employee, PayrollFramework } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeDetailComponent } from './employee-detail.component';

const EMPLOYEE: Employee = {
  id: 'e1',
  tenant_id: 't1',
  employee_number: 'EMP-0001',
  first_name: 'Grace',
  last_name: 'Hopper',
  email: 'grace@example.com',
  national_insurance_number: 'QQ123456C',
  tax_code: '1257L',
  ni_category: 'A',
  employment_start_date: '2025-01-06',
  employment_status: 'active',
  job_title: 'Engineer',
  created_at: '2025-01-06T00:00:00Z',
  updated_at: '2025-01-06T00:00:00Z',
};

describe('EmployeeDetailComponent', () => {
  let fixture: ComponentFixture<EmployeeDetailComponent>;
  let api: jasmine.SpyObj<ApiService>;

  async function create(result: ReturnType<ApiService['getEmployee']>): Promise<void> {
    api.getEmployee.and.returnValue(result);
    fixture = TestBed.createComponent(EmployeeDetailComponent);
    fixture.componentRef.setInput('id', 'e1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getEmployee', 'listContracts', 'framework', 'listTaxCodeHistory']);
    api.listTaxCodeHistory.and.returnValue(of([]));
    api.listContracts.and.returnValue(of([]));
    api.framework.and.returnValue(of({ contract_types: [], pay_frequencies: [] } as unknown as PayrollFramework));
    await TestBed.configureTestingModule({
      imports: [EmployeeDetailComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: { hasPermission: () => true } },
        provideRouter([]),
      ],
    }).compileComponents();
  });

  it('loads the employee by route id and shows its data', async () => {
    await create(of(EMPLOYEE));

    expect(api.getEmployee).toHaveBeenCalledWith('e1');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Grace Hopper');
    expect(text).toContain('QQ123456C');
    expect(text).toContain('1257L');
  });

  it('shows a not-found state on 404', async () => {
    await create(throwError(() => new HttpErrorResponse({ status: 404 })));

    expect(fixture.componentInstance.state()).toBe('not-found');
    expect(fixture.nativeElement.textContent).toContain('Employee not found');
  });

  it('shows the error message on other failures', async () => {
    await create(throwError(() => new HttpErrorResponse({ status: 500, error: { detail: 'Boom' } })));

    expect(fixture.componentInstance.state()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain('Boom');
  });
});
