import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'pf-toasts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pf-toasts" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="pf-toast" [class]="'pf-toast pf-toast--' + toast.kind" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'">
          <span>{{ toast.message }}</span>
          <button type="button" aria-label="Dismiss notification" (click)="toasts.dismiss(toast.id)">&times;</button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .pf-toasts {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 1000;
        display: grid;
        gap: 8px;
        max-width: 380px;
      }

      .pf-toast {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 14px;
        border-radius: var(--pf-radius);
        box-shadow: var(--pf-shadow);
        background: var(--pf-color-surface);
        border-left: 4px solid var(--pf-color-primary);
        font-size: 14px;

        button {
          border: 0;
          background: none;
          font-size: 18px;
          line-height: 1;
          cursor: pointer;
          color: inherit;
        }
      }

      .pf-toast--error {
        border-left-color: #b3261e;
      }

      .pf-toast--success {
        border-left-color: #1b7f3b;
      }
    `,
  ],
})
export class ToastComponent {
  readonly toasts = inject(ToastService);
}
