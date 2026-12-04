import { DestroyRef, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';

/** Show the warning when this little time is left on the access token. */
export const WARNING_WINDOW_MS = 5 * 60 * 1000;
const TICK_MS = 15_000;

@Component({
  selector: 'pf-session-notice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (minutesLeft(); as minutes) {
      <div class="pf-session-notice" role="status">
        <span>
          Your session expires in about {{ minutes }} {{ minutes === 1 ? 'minute' : 'minutes' }}.
          Finish what you are doing, then sign in again.
        </span>
        <button type="button" (click)="signInAgain()">Sign in again</button>
      </div>
    }
  `,
  styles: [
    `
      .pf-session-notice {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 16px;
        padding: 10px 14px;
        border: 1px solid #f0b429;
        border-radius: var(--pf-radius);
        background: #fff8e1;
        color: #5c4400;
        font-size: 14px;
      }
    `,
  ],
})
export class SessionNoticeComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly now = signal(Date.now());

  /** Whole minutes left (rounded up) while inside the warning window, otherwise null. */
  readonly minutesLeft = computed(() => {
    const expiresAt = this.auth.expiresAt();
    if (expiresAt === null) {
      return null;
    }
    const remaining = expiresAt - this.now();
    if (remaining <= 0 || remaining > WARNING_WINDOW_MS) {
      return null;
    }
    return Math.ceil(remaining / 60_000);
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  signInAgain(): void {
    const returnUrl = this.router.url;
    this.auth.logout();
    void this.router.navigate(['/login'], { queryParams: { returnUrl } });
  }
}
