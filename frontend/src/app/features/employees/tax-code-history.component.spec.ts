import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ApiService, TaxCodeHistory } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { TaxCodeHistoryComponent } from './tax-code-history.component';

const ENTRY: TaxCodeHistory = {
  id: 'h1',
  tenant_id: 't1',
  employee_id: 'e1',
  tax_code: '1257L',
  tax_basis: 'non_cumulative',
  status: 'active',
  source: 'hmrc_notice',
  notice_reference: 'P6-123',
  effective_from: '2026-04-06',
  effective_to: null,
  created_by_user_id: null,
  created_at: '2026-04-06T00:00:00Z',
  updated_at: '2026-04-06T00:00:00Z',
};

describe('TaxCodeHistoryComponent', () => {
  let fixture: ComponentFixture<TaxCodeHistoryComponent>;
  let component: TaxCodeHistoryComponent;
  let api: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['listTaxCodeHistory', 'createTaxCodeHistory']);
    api.listTaxCodeHistory.and.returnValue(of([ENTRY]));
    api.createTaxCodeHistory.and.returnValue(of(ENTRY));

    await TestBed.configureTestingModule({
      imports: [TaxCodeHistoryComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: { hasPermission: () => true } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaxCodeHistoryComponent);
    fixture.componentRef.setInput('employeeId', 'e1');
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows code, basis label, source and notice reference', () => {
    expect(api.listTaxCodeHistory).toHaveBeenCalledWith('e1');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('1257L');
    expect(text).toContain('W1/M1');
    expect(text).toContain('hmrc_notice');
    expect(text).toContain('P6-123');
  });

  it('blocks a W1/M1 code on a cumulative basis', () => {
    component.form.patchValue({ tax_code: '1257L M1', effective_from: '2026-06-01', tax_basis: 'cumulative' });
    component.submit();

    expect(component.form.hasError('basisMismatch')).toBeTrue();
    expect(api.createTaxCodeHistory).not.toHaveBeenCalled();
  });

  it('records a normalised code with an idempotency key and reloads', () => {
    component.form.patchValue({ tax_code: '1257l', effective_from: '2026-06-01' });
    component.submit();

    const [payload, key] = api.createTaxCodeHistory.calls.mostRecent().args;
    expect(payload.employee_id).toBe('e1');
    expect(payload.tax_code).toBe('1257L');
    expect(payload.notice_reference).toBeNull();
    expect(key).toMatch(/^ui-tax-code-/);
    expect(api.listTaxCodeHistory).toHaveBeenCalledTimes(2);
  });
});
