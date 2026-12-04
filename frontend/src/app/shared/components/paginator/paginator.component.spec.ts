import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaginatorComponent } from './paginator.component';

describe('PaginatorComponent', () => {
  let fixture: ComponentFixture<PaginatorComponent>;
  let component: PaginatorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PaginatorComponent] }).compileComponents();
    fixture = TestBed.createComponent(PaginatorComponent);
    component = fixture.componentInstance;
  });

  function setInputs(pageIndex: number, pageSize: number, itemCount: number): void {
    fixture.componentRef.setInput('pageIndex', pageIndex);
    fixture.componentRef.setInput('pageSize', pageSize);
    fixture.componentRef.setInput('itemCount', itemCount);
    fixture.detectChanges();
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  it('disables previous on the first page and next on a short page', () => {
    setInputs(0, 25, 10);
    expect(buttons()[0].disabled).toBeTrue();
    expect(buttons()[1].disabled).toBeTrue();
  });

  it('enables next when the page is full', () => {
    setInputs(0, 25, 25);
    expect(buttons()[1].disabled).toBeFalse();
  });

  it('emits the neighbouring page index', () => {
    const emitted: number[] = [];
    component.pageChange.subscribe((p) => emitted.push(p));
    setInputs(2, 25, 25);

    buttons()[1].click();
    buttons()[0].click();

    expect(emitted).toEqual([3, 1]);
  });

  it('shows the row range for the current page', () => {
    setInputs(1, 25, 25);
    expect(fixture.nativeElement.textContent).toContain('Rows 26-50');
  });
});
