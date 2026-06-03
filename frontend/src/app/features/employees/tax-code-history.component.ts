import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';

import { ApiService, TaxCodeHistory } from '../../core/services/api.service';
import { BasisLabelPipe } from '../../shared/pipes/basis-label.pipe';

@Component({
  selector: 'pf-tax-code-history',
  standalone: true,
  imports: [BasisLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="pf-panel pf-tax-history">
      <h2>Tax code history</h2>

      @if (error()) {
        <p class="pf-error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="pf-muted">Loading...</p>
      } @else if (history().length === 0) {
        <p class="pf-muted">No tax code history recorded for this employee.</p>
      } @else {
        <div class="pf-table-wrap">
          <table class="pf-table">
            <thead>
              <tr>
                <th>Tax code</th>
                <th>Basis</th>
                <th>Source</th>
                <th>Notice reference</th>
                <th>Effective</th>
              </tr>
            </thead>
            <tbody>
              @for (h of history(); track h.id) {
                <tr>
                  <td><code>{{ h.tax_code }}</code></td>
                  <td>{{ h.tax_basis | basisLabel }}</td>
                  <td>{{ h.source }}</td>
                  <td>{{ h.notice_reference ?? '-' }}</td>
                  <td>{{ h.effective_from }} to {{ h.effective_to ?? 'present' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </article>
  `,
})
export class TaxCodeHistoryComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly employeeId = input.required<string>();

  readonly history = signal<TaxCodeHistory[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading.set(true);
    this.api.listTaxCodeHistory(this.employeeId()).subscribe({
      next: (history) => {
        this.history.set(history);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.detail ?? err?.message ?? 'Could not load tax code history');
        this.loading.set(false);
      },
    });
  }
}
