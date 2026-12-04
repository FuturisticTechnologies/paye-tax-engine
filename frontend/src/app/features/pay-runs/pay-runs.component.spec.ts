import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { PayRunsComponent } from './pay-runs.component';

describe('PayRunsComponent validation', () => {
  let fixture: ComponentFixture<PayRunsComponent>;
  let component: PayRunsComponent;
  let api: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', [
      'listPayRuns',
      'listEmployees',
      'createPayRun',
      'getPayRun',
    ]);
    api.listPayRuns.and.returnValue(of([]));
    api.listEmployees.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [PayRunsComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: { hasPermission: (code: string) => code === 'payroll:run' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PayRunsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('pages the run history with limit and offset', () => {
    expect(api.listPayRuns).toHaveBeenCalledWith({ limit: 20, offset: 0 });

    component.goToRunPage(1);

    expect(api.listPayRuns).toHaveBeenCalledWith({ limit: 20, offset: 20 });
    expect(component.runPageIndex()).toBe(1);
  });

  function submitButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[type="submit"]');
  }

  function fieldErrors(): string[] {
    const nodes: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.pf-field-error');
    return Array.from(nodes).map((node) => node.textContent?.trim() ?? '');
  }

  it('enables submit for the default form', () => {
    expect(component.form.valid).toBeTrue();
    expect(submitButton().disabled).toBeFalse();
    expect(fieldErrors()).toEqual([]);
  });

  it('shows an inline error and disables submit when period end is before start', () => {
    component.form.controls.period_end.setValue('2026-05-31');
    component.form.controls.period_end.markAsTouched();
    fixture.detectChanges();

    expect(submitButton().disabled).toBeTrue();
    expect(fieldErrors()).toContain('Period end cannot be before period start.');
  });

  it('shows an inline error when the period number exceeds the frequency', () => {
    component.form.controls.period_number.setValue(13);
    fixture.detectChanges();

    expect(submitButton().disabled).toBeTrue();
    expect(fieldErrors()).toContain('Monthly runs have at most 12 periods.');

    component.form.controls.pay_frequency.setValue('weekly');
    fixture.detectChanges();

    expect(submitButton().disabled).toBeFalse();
    expect(fieldErrors()).toEqual([]);
  });

  it('validates adjustment amounts inline', () => {
    component.addAdjustment();
    const adjustment = component.adjustments.at(0);
    adjustment.patchValue({
      employee_id: '00000000-0000-0000-0000-000000000001',
      code: 'BONUS',
      description: 'Monthly bonus',
      amount: '10.005',
    });
    adjustment.controls.amount.markAsTouched();
    fixture.detectChanges();

    expect(submitButton().disabled).toBeTrue();
    expect(fieldErrors()).toContain('Use a number with at most 2 decimal places.');

    adjustment.controls.amount.setValue('10.50');
    fixture.detectChanges();

    expect(submitButton().disabled).toBeFalse();
    expect(fieldErrors()).toEqual([]);
  });

  it('rejects whitespace-only adjustment codes', () => {
    component.addAdjustment();
    const code = component.adjustments.at(0).controls.code;
    code.setValue('   ');
    code.markAsTouched();
    fixture.detectChanges();

    expect(code.hasError('blank')).toBeTrue();
    expect(fieldErrors()).toContain('Code is required.');
  });

  it('does not call the API when the form is invalid', () => {
    component.form.controls.tax_year.setValue(1999);
    component.createRun();
    fixture.detectChanges();

    expect(api.createPayRun).not.toHaveBeenCalled();
    expect(component.form.controls.tax_year.touched).toBeTrue();
    expect(fieldErrors()).toContain('Enter a whole year between 2000 and 2100.');
  });
});
