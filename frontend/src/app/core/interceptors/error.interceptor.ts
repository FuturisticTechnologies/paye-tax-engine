import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { errorMessage } from '../errors/error-message';
import { ToastService } from '../services/toast.service';

/**
 * Raises a toast for failures a form cannot explain by itself: lost
 * connection, 403 and 5xx. 404 and 422 are shown inline by the component that
 * made the request (via errorMessage); 401 is handled by authTokenInterceptor.
 * The original error is always re-thrown.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const { status } = error;
        if (status === 0 || status === 403 || status >= 500) {
          toast.error(errorMessage(error));
        }
      }
      return throwError(() => error);
    }),
  );
};
