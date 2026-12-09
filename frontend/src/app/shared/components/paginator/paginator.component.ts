import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Offset based paginator. The backend does not return a total count, so the
 * "next" button is enabled while the last page came back full.
 */
@Component({
  selector: 'pf-paginator',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="pf-paginator" aria-label="Pagination">
      <span class="pf-muted pf-paginator__range">
        @if (itemCount() === 0) {
          No rows
        } @else {
          Rows {{ firstRow() }}-{{ lastRow() }}
        }
      </span>
      <button type="button" class="pf-paginator__button" [disabled]="!hasPrevious()" (click)="previous()">
        Previous
      </button>
      <span class="pf-paginator__page" aria-live="polite">Page {{ pageIndex() + 1 }}</span>
      <button type="button" class="pf-paginator__button" [disabled]="!hasNext()" (click)="next()">
        Next
      </button>
    </nav>
  `,
  styles: [
    `
      .pf-paginator {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
        margin-top: 12px;
        font-size: 14px;
      }

      .pf-paginator__range {
        margin-right: auto;
      }

      .pf-paginator__button {
        border: 1px solid var(--pf-color-border);
        border-radius: var(--pf-radius);
        padding: 6px 12px;
        font: inherit;
        color: var(--pf-color-ink);
        background: var(--pf-color-surface);
        cursor: pointer;

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }
    `,
  ],
})
export class PaginatorComponent {
  readonly pageIndex = input(0);
  readonly pageSize = input(25);
  readonly itemCount = input(0);

  readonly pageChange = output<number>();

  readonly hasPrevious = computed(() => this.pageIndex() > 0);
  readonly hasNext = computed(() => this.itemCount() >= this.pageSize());
  readonly firstRow = computed(() => (this.itemCount() === 0 ? 0 : this.pageIndex() * this.pageSize() + 1));
  readonly lastRow = computed(() => this.pageIndex() * this.pageSize() + this.itemCount());

  previous(): void {
    if (this.hasPrevious()) {
      this.pageChange.emit(this.pageIndex() - 1);
    }
  }

  next(): void {
    if (this.hasNext()) {
      this.pageChange.emit(this.pageIndex() + 1);
    }
  }
}
