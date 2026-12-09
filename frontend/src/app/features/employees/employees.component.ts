import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';

import { ApiService, Employee } from '../../core/services/api.service';
import { errorMessage } from '../../core/errors/error-message';
import { CanDirective } from '../../shared/directives/can.directive';
import { PaginatorComponent } from '../../shared/components/paginator/paginator.component';

export type SortKey =
  | 'name'
  | 'email'
  | 'employee_number'
  | 'national_insurance_number'
  | 'tax_code'
  | 'employment_status'
  | 'employment_start_date'
  | 'job_title';

export type SortDirection = 'asc' | 'desc';

function sortValue(e: Employee, key: SortKey): string {
  if (key === 'name') {
    return `${e.last_name} ${e.first_name}`.toLowerCase();
  }
  return (e[key] ?? '').toString().toLowerCase();
}

@Component({
  selector: 'pf-employees',
  standalone: true,
  imports: [CommonModule, RouterLink, PaginatorComponent, CanDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="pf-page">
      <header class="pf-employees-header">
        <div>
          <h1>Employees</h1>
          <p class="pf-muted">
            Employee records with tenant scope, NI category and PAYE tax-code state.
          </p>
        </div>
        <a *pfCan="'employees:write'" class="pf-add-employee" routerLink="/employees/new">Add employee</a>
      </header>

      @if (loading()) {
        <p class="pf-muted">Loading...</p>
      } @else if (error()) {
        <p class="pf-error">Could not load employees: {{ error() }}</p>
      } @else if (employees().length === 0 && pageIndex() === 0) {
        <div class="pf-empty">
          <p>No employees yet.</p>
          <p *pfCan="'employees:write'" class="pf-muted">
            <a routerLink="/employees/new">Add your first employee</a> to get started.
          </p>
        </div>
      } @else {
        <div class="pf-toolbar">
          <input
            type="search"
            class="pf-search"
            placeholder="Search name, email, employee no. or NI"
            aria-label="Search employees"
            (input)="onSearch($any($event.target).value)"
          />
          <select
            class="pf-status-filter"
            aria-label="Filter by employment status"
            (change)="setStatus($any($event.target).value)"
          >
            <option value="all">All statuses</option>
            @for (status of statuses(); track status) {
              <option [value]="status">{{ status }}</option>
            }
          </select>
        </div>

        @if (visibleEmployees().length === 0) {
          <div class="pf-empty">
            <p>No employees match your search.</p>
            <p class="pf-muted">Try a different search term or clear the status filter.</p>
          </div>
        } @else {
          <div class="pf-table-wrap">
            <table class="pf-table">
              <thead>
                <tr>
                  @for (col of columns; track col.key) {
                    <th [attr.aria-sort]="ariaSort(col.key)">
                      <button type="button" class="pf-sort" (click)="toggleSort(col.key)">
                        {{ col.label }}
                        <span aria-hidden="true">{{ sortIndicator(col.key) }}</span>
                      </button>
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (e of visibleEmployees(); track e.id) {
                  <tr class="pf-row-link" [routerLink]="['/employees', e.id]">
                    <td>
                      <a [routerLink]="['/employees', e.id]" (click)="$event.stopPropagation()">
                        {{ e.first_name }} {{ e.last_name }}
                      </a>
                    </td>
                    <td>{{ e.email }}</td>
                    <td><code>{{ e.employee_number }}</code></td>
                    <td><code>{{ e.national_insurance_number }} / {{ e.ni_category }}</code></td>
                    <td><code>{{ e.tax_code }}</code></td>
                    <td>{{ e.employment_status }}</td>
                    <td>{{ e.employment_start_date }}</td>
                    <td>{{ e.job_title ?? '-' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <pf-paginator
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize"
          [itemCount]="employees().length"
          (pageChange)="goToPage($event)"
        />
      }
    </section>
  `,
  styles: [
    `
      .pf-error {
        margin: 1em 0;
      }

      .pf-employees-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }

      .pf-add-employee {
        flex: none;
        padding: 9px 16px;
        border-radius: var(--pf-radius);
        background: var(--pf-color-primary);
        color: #fff;
        text-decoration: none;
      }

      .pf-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 24px;
      }

      .pf-search {
        flex: 1 1 280px;
        max-width: 420px;
      }

      .pf-search,
      .pf-status-filter {
        border: 1px solid var(--pf-color-border);
        border-radius: var(--pf-radius);
        padding: 9px 10px;
        font: inherit;
        color: var(--pf-color-ink);
        background: var(--pf-color-surface);
      }

      .pf-sort {
        border: 0;
        padding: 0;
        background: none;
        font: inherit;
        color: inherit;
        text-transform: inherit;
        letter-spacing: inherit;
        cursor: pointer;

        &:hover {
          color: var(--pf-color-primary);
        }
      }

      .pf-row-link {
        cursor: pointer;

        &:hover {
          background: var(--pf-color-surface-alt, rgba(0, 0, 0, 0.03));
        }
      }

      .pf-empty {
        margin-top: 24px;
        padding: 24px;
        background: var(--pf-color-surface);
        border: 1px dashed var(--pf-color-border);
        border-radius: var(--pf-radius);
      }

      .pf-table-wrap {
        margin-top: 24px;
        background: var(--pf-color-surface);
        box-shadow: var(--pf-shadow);
        border-radius: var(--pf-radius);
      }

      .pf-table {
        min-width: 920px;

        th,
        td {
          padding: 12px 14px;
          font-size: 14px;
          white-space: nowrap;
        }

        th {
          font-size: 12px;
        }
      }
    `,
  ],
})
export class EmployeesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly searchInput$ = new Subject<string>();

  readonly employees = signal<Employee[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly pageSize = 50;
  readonly pageIndex = signal(0);

  readonly searchTerm = signal('');
  readonly statusFilter = signal('all');
  readonly sortKey = signal<SortKey>('name');
  readonly sortDirection = signal<SortDirection>('asc');

  readonly statuses = computed(() =>
    Array.from(new Set(this.employees().map((e) => e.employment_status))).sort(),
  );

  readonly visibleEmployees = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const matches = this.employees().filter((e) => {
      if (status !== 'all' && e.employment_status !== status) {
        return false;
      }
      if (!term) {
        return true;
      }
      return [`${e.first_name} ${e.last_name}`, e.email, e.employee_number, e.national_insurance_number]
        .some((value) => value.toLowerCase().includes(term));
    });

    const key = this.sortKey();
    const factor = this.sortDirection() === 'asc' ? 1 : -1;
    return [...matches].sort(
      (a, b) =>
        factor * sortValue(a, key).localeCompare(sortValue(b, key), undefined, { numeric: true }),
    );
  });

  constructor() {
    this.searchInput$
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((term) => this.searchTerm.set(term));
  }

  onSearch(term: string): void {
    this.searchInput$.next(term);
  }

  setStatus(status: string): void {
    this.statusFilter.set(status);
  }

  readonly columns: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Employee' },
    { key: 'email', label: 'Email' },
    { key: 'employee_number', label: 'Employee no.' },
    { key: 'national_insurance_number', label: 'NI' },
    { key: 'tax_code', label: 'Tax' },
    { key: 'employment_status', label: 'Status' },
    { key: 'employment_start_date', label: 'Start date' },
    { key: 'job_title', label: 'Role' },
  ];

  ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) {
      return 'none';
    }
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  sortIndicator(key: SortKey): string {
    if (this.sortKey() !== key) {
      return '';
    }
    return this.sortDirection() === 'asc' ? '▲' : '▼';
  }

  toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  ngOnInit(): void {
    this.loadPage(0);
  }

  goToPage(index: number): void {
    this.loadPage(index);
  }

  private loadPage(index: number): void {
    this.loading.set(true);
    this.api.listEmployees({ limit: this.pageSize, offset: index * this.pageSize }).subscribe({
      next: (list) => {
        this.employees.set(list);
        this.pageIndex.set(index);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Unknown error'));
        this.loading.set(false);
      },
    });
  }
}
