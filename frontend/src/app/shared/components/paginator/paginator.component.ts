import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Offset based paginator. The backend does not return a total count, so the
 * "next" button is enabled while the last page came back full.
 */
@Component({
  selector: 'pf-paginator',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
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
