import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';

import { ApiService, Employee } from '../../core/services/api.service';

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
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="pf-page">
      <header>
        <h1>Employees</h1>
        <p class="pf-muted">
          Employee records with tenant scope, NI category and PAYE tax-code state.
        </p>
      </header>

      @if (loading()) {
        <p class="pf-muted">Loading...</p>
      } @else if (error()) {
        <p class="pf-error">Could not load employees: {{ error() }}</p>
      } @else if (employees().length === 0) {
        <div class="pf-empty">
          <p>No employees yet.</p>
          <p class="pf-muted">
            Use <code>POST /api/v1/employees</code> to create one. See OpenAPI docs at
            <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noopener">/docs</a>.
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

        <div class="pf-table-wrap">
          <table class="pf-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Email</th>
                <th>Employee no.</th>
                <th>NI</th>
                <th>Tax</th>
                <th>Status</th>
                <th>Start date</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              @for (e of employees(); track e.id) {
                <tr>
                  <td>{{ e.first_name }} {{ e.last_name }}</td>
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
    </section>
  `,
  styles: [
    `
      .pf-error {
        margin: 1em 0;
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
    return [...matches].sort((a, b) => factor * sortValue(a, key).localeCompare(sortValue(b, key)));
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

  toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  ngOnInit(): void {
    this.api.listEmployees().subscribe({
      next: (list) => {
        this.employees.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.message ?? 'Unknown error');
        this.loading.set(false);
      },
    });
  }
}
