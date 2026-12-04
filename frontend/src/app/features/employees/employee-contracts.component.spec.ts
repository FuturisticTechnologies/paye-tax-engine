import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ApiService, EmploymentContract, PayrollFramework } from '../../core/services/api.service';
import { EmployeeContractsComponent } from './employee-contracts.component';

const CONTRACT: EmploymentContract = {
  id: 'c1',
  tenant_id: 't1',
  employee_id: 'e1',
  contract_type: 'permanent',
  pay_frequency: 'monthly',
  annual_salary: '30000.00',
  weekly_hours: '37.50',
  effective_from: '2026-04-01',
  effective_to: null,
  currency: 'GBP',
  is_primary: true,
  created_at: '2026-04-01T00:00:00Z',
  updated_at: '2026-04-01T00:00:00Z',
};

describe('EmployeeContractsComponent', () => {
  let fixture: ComponentFixture<EmployeeContractsComponent>;
  let component: EmployeeContractsComponent;
  let api: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['listContracts', 'createContract', 'framework']);
    api.listContracts.and.returnValue(of([CONTRACT]));
    api.createContract.and.returnValue(of(CONTRACT));
    api.framework.and.returnValue(
      of({
        contract_types: [{ code: 'permanent', label: 'Permanent' }],
        pay_frequencies: [{ code: 'monthly', label: 'Monthly', periods_per_tax_year: 12, hmrc_payment_frequency: 'M1' }],
      } as unknown as PayrollFramework),
    );

    await TestBed.configureTestingModule({
      imports: [EmployeeContractsComponent],
      providers: [{ provide: ApiService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeContractsComponent);
    fixture.componentRef.setInput('employeeId', 'e1');
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists contracts using catalogue labels', () => {
    expect(api.listContracts).toHaveBeenCalledWith('e1');
    expect(fixture.nativeElement.textContent).toContain('Permanent');
    expect(fixture.nativeElement.textContent).toContain('GBP 30000.00');
  });

  it('rejects weekly hours above 168 and does not submit', () => {
    component.form.patchValue({ effective_from: '2026-06-01', weekly_hours: '170' });
    component.submit();

    expect(component.form.controls.weekly_hours.hasError('hoursMax')).toBeTrue();
    expect(api.createContract).not.toHaveBeenCalled();
  });

  it('creates a contract for the employee and reloads the list', () => {
    component.form.patchValue({ effective_from: '2026-06-01', annual_salary: '42000', weekly_hours: '40' });
    component.submit();

    const [payload, key] = api.createContract.calls.mostRecent().args;
    expect(payload.employee_id).toBe('e1');
    expect(payload.annual_salary).toBe('42000');
    expect(payload.effective_to).toBeNull();
    expect(key).toMatch(/^ui-contract-/);
    expect(api.listContracts).toHaveBeenCalledTimes(2);
  });
});
